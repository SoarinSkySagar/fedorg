// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

import {ModelRegistry} from "./ModelRegistry.sol";
import {StakingPool} from "./StakingPool.sol";
import {VerificationOracle} from "./VerificationOracle.sol";

/// @title Reward Distributor
/// @notice Pays round rewards and redistributes per-round slashed ETH to verified participants.
contract RewardDistributor is AccessControl, ReentrancyGuard {
    ModelRegistry public immutable modelRegistry;
    VerificationOracle public immutable verificationOracle;
    StakingPool public immutable stakingPool;

    uint256 public roundReward = 0.01 ether;
    mapping(uint256 modelId => mapping(uint256 roundId => bool status)) public distributed;

    event RewardDistributed(uint256 indexed modelId, uint256 indexed roundId, address[] recipients, uint256[] amounts);
    event RoundRewardUpdated(uint256 previousRoundReward, uint256 newRoundReward);

    error AlreadyDistributed(uint256 modelId, uint256 roundId);
    error InsufficientRewardBalance(uint256 have, uint256 want);
    error NativeTransferFailed(address to, uint256 amount);
    error NoVerifiedParticipants(uint256 modelId, uint256 roundId);
    error RoundNotCommitted(uint256 modelId, uint256 roundId);
    error ZeroAddress();

    /// @notice Deploys the reward distributor.
    /// @param modelRegistry_ Registry that stores round participants and dataset sizes.
    /// @param verificationOracle_ Oracle containing verified participant status.
    /// @param stakingPool_ Staking pool holding slashed ETH.
    constructor(ModelRegistry modelRegistry_, VerificationOracle verificationOracle_, StakingPool stakingPool_) {
        if (
            address(modelRegistry_) == address(0) || address(verificationOracle_) == address(0)
                || address(stakingPool_) == address(0)
        ) {
            revert ZeroAddress();
        }

        modelRegistry = modelRegistry_;
        verificationOracle = verificationOracle_;
        stakingPool = stakingPool_;
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
    }

    /// @notice Accepts seeded reward ETH and drained slash-pool ETH.
    receive() external payable {}

    /// @notice Updates the base reward minted for each round.
    /// @param newRoundReward New base reward amount in wei.
    function setRoundReward(uint256 newRoundReward) external onlyRole(DEFAULT_ADMIN_ROLE) {
        uint256 previousRoundReward = roundReward;
        roundReward = newRoundReward;
        emit RoundRewardUpdated(previousRoundReward, newRoundReward);
    }

    /// @notice Distributes rewards for a committed round to verified participants.
    /// @param modelId Model id.
    /// @param roundId Round id.
    function distribute(uint256 modelId, uint256 roundId) external nonReentrant {
        if (distributed[modelId][roundId]) revert AlreadyDistributed(modelId, roundId);

        (, address[] memory participants, uint256[] memory datasetSizes, uint256 timestamp,) =
            modelRegistry.rounds(modelId, roundId);
        if (timestamp == 0) revert RoundNotCommitted(modelId, roundId);

        (uint256 count, uint256 totalVerifiedSize) = _verifiedStats(modelId, roundId, participants, datasetSizes);
        if (count == 0 || totalVerifiedSize == 0) revert NoVerifiedParticipants(modelId, roundId);

        distributed[modelId][roundId] = true;

        uint256 slashContribution = stakingPool.drainSlashPoolForRound(modelId, roundId, address(this));
        uint256 totalReward = roundReward + slashContribution;
        if (address(this).balance < totalReward) revert InsufficientRewardBalance(address(this).balance, totalReward);

        (address[] memory recipients, uint256[] memory amounts) =
            _rewardPlan(modelId, roundId, participants, datasetSizes, count, totalVerifiedSize, totalReward);
        _finalizeDistribution(modelId, roundId, recipients, amounts);
    }

    function _verifiedStats(
        uint256 modelId,
        uint256 roundId,
        address[] memory participants,
        uint256[] memory datasetSizes
    ) private view returns (uint256 count, uint256 totalVerifiedSize) {
        for (uint256 i = 0; i < participants.length; i++) {
            if (_isRewardEligible(modelId, roundId, participants[i], datasetSizes[i])) {
                totalVerifiedSize += datasetSizes[i];
                count++;
            }
        }
    }

    function _rewardPlan(
        uint256 modelId,
        uint256 roundId,
        address[] memory participants,
        uint256[] memory datasetSizes,
        uint256 count,
        uint256 totalVerifiedSize,
        uint256 totalReward
    ) private view returns (address[] memory exactRecipients, uint256[] memory amounts) {
        amounts = new uint256[](count);
        exactRecipients = new address[](count);

        uint256 recipientIndex = 0;
        uint256 emittedTotal = 0;
        for (uint256 i = 0; i < participants.length; i++) {
            if (_isRewardEligible(modelId, roundId, participants[i], datasetSizes[i])) {
                exactRecipients[recipientIndex] = participants[i];
                if (recipientIndex == count - 1) {
                    amounts[recipientIndex] = totalReward - emittedTotal;
                } else {
                    amounts[recipientIndex] = (totalReward * datasetSizes[i]) / totalVerifiedSize;
                    emittedTotal += amounts[recipientIndex];
                }
                recipientIndex++;
            }
        }
    }

    function _isRewardEligible(uint256 modelId, uint256 roundId, address participant, uint256 datasetSize)
        private
        view
        returns (bool)
    {
        return datasetSize > 0 && verificationOracle.verified(modelId, roundId, participant);
    }

    function _finalizeDistribution(
        uint256 modelId,
        uint256 roundId,
        address[] memory exactRecipients,
        uint256[] memory amounts
    ) private {
        for (uint256 i = 0; i < exactRecipients.length; i++) {
            (bool success,) = payable(exactRecipients[i]).call{value: amounts[i]}("");
            if (!success) revert NativeTransferFailed(exactRecipients[i], amounts[i]);
        }
        emit RewardDistributed(modelId, roundId, exactRecipients, amounts);
    }
}
