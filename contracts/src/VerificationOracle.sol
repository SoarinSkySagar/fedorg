// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

import {StakingPool} from "./StakingPool.sol";

/// @title Verification Oracle
/// @notice Stores Proof-of-Training commitments and aggregator verification decisions.
contract VerificationOracle is AccessControl, ReentrancyGuard {
    bytes32 public constant AGGREGATOR_ROLE = keccak256("AGGREGATOR_ROLE");

    enum ParticipationStatus {
        None,
        Committed,
        Confirmed,
        Rejected
    }

    StakingPool public immutable stakingPool;
    uint256 public slashAmount = 100 ether;
    uint256 public participationLockBlocks = 100;
    uint256 public penaltyLockBlocks = 100;

    mapping(uint256 modelId => mapping(uint256 roundId => mapping(address client => bytes32 hash))) public potHashes;
    mapping(uint256 modelId => mapping(uint256 roundId => mapping(address client => ParticipationStatus status))) public
        participationStatus;

    event PoTCommitted(uint256 indexed modelId, uint256 indexed roundId, address indexed client, bytes32 hash);
    event PoTConfirmed(uint256 indexed modelId, uint256 indexed roundId, address indexed client);
    event PoTRejected(uint256 indexed modelId, uint256 indexed roundId, address indexed client, string reason);
    event SlashAmountUpdated(uint256 previousSlashAmount, uint256 newSlashAmount);
    event ParticipationLockBlocksUpdated(uint256 previousLockBlocks, uint256 newLockBlocks);
    event PenaltyLockBlocksUpdated(uint256 previousLockBlocks, uint256 newLockBlocks);

    error AlreadyCommitted(uint256 modelId, uint256 roundId, address client);
    error InsufficientStake(address client, uint256 have, uint256 want);
    error EmptyCommitment();
    error NoCommitment(uint256 modelId, uint256 roundId, address client);
    error InvalidParticipationStatus(
        uint256 modelId, uint256 roundId, address client, ParticipationStatus current, ParticipationStatus expected
    );
    error StakeLocked(address client, uint256 lockedUntilBlock);
    error ZeroAddress();

    /// @notice Deploys the oracle for a staking pool.
    /// @param stakingPool_ Staking pool used for stake checks, slashing, and locks.
    constructor(StakingPool stakingPool_) {
        if (address(stakingPool_) == address(0)) revert ZeroAddress();
        stakingPool = stakingPool_;
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
    }

    /// @notice Updates the amount slashed for an invalid Proof-of-Training submission.
    /// @param newSlashAmount New slash amount in FLT wei.
    function setSlashAmount(uint256 newSlashAmount) external onlyRole(DEFAULT_ADMIN_ROLE) {
        uint256 previousSlashAmount = slashAmount;
        slashAmount = newSlashAmount;
        emit SlashAmountUpdated(previousSlashAmount, newSlashAmount);
    }

    /// @notice Updates the number of blocks a participant remains locked after committing PoT.
    /// @param newLockBlocks New participation lock duration in blocks.
    function setParticipationLockBlocks(uint256 newLockBlocks) external onlyRole(DEFAULT_ADMIN_ROLE) {
        uint256 previousLockBlocks = participationLockBlocks;
        participationLockBlocks = newLockBlocks;
        emit ParticipationLockBlocksUpdated(previousLockBlocks, newLockBlocks);
    }

    /// @notice Updates the number of blocks a participant remains locked after rejection.
    /// @param newLockBlocks New penalty lock duration in blocks.
    function setPenaltyLockBlocks(uint256 newLockBlocks) external onlyRole(DEFAULT_ADMIN_ROLE) {
        uint256 previousLockBlocks = penaltyLockBlocks;
        penaltyLockBlocks = newLockBlocks;
        emit PenaltyLockBlocksUpdated(previousLockBlocks, newLockBlocks);
    }

    /// @notice Commits a Proof-of-Training hash for a model round.
    /// @param modelId Model id.
    /// @param roundId Per-model round id.
    /// @param hash Commitment hash for the client's training log.
    function commitPoT(uint256 modelId, uint256 roundId, bytes32 hash) external {
        if (participationStatus[modelId][roundId][msg.sender] != ParticipationStatus.None) {
            revert AlreadyCommitted(modelId, roundId, msg.sender);
        }

        uint256 stake = stakingPool.stakes(msg.sender);
        uint256 requiredStake = stakingPool.minStake();
        if (stake < requiredStake) revert InsufficientStake(msg.sender, stake, requiredStake);
        if (hash == bytes32(0)) revert EmptyCommitment();

        uint256 lockedUntil = stakingPool.lockedUntilBlock(msg.sender);
        if (block.number <= lockedUntil) revert StakeLocked(msg.sender, lockedUntil);

        potHashes[modelId][roundId][msg.sender] = hash;
        participationStatus[modelId][roundId][msg.sender] = ParticipationStatus.Committed;
        stakingPool.lockUntil(msg.sender, block.number + participationLockBlocks);

        emit PoTCommitted(modelId, roundId, msg.sender, hash);
    }

    /// @notice Confirms a client's Proof-of-Training commitment as valid.
    /// @param modelId Model id.
    /// @param roundId Per-model round id.
    /// @param client Client whose commitment is valid.
    function confirmValid(uint256 modelId, uint256 roundId, address client) external onlyRole(AGGREGATOR_ROLE) {
        _requireStatus(modelId, roundId, client, ParticipationStatus.Committed);
        participationStatus[modelId][roundId][client] = ParticipationStatus.Confirmed;
        emit PoTConfirmed(modelId, roundId, client);
    }

    /// @notice Rejects a client's Proof-of-Training commitment, slashes stake, and locks participation.
    /// @param modelId Model id.
    /// @param roundId Per-model round id.
    /// @param client Client whose commitment is invalid.
    /// @param reason Human-readable rejection reason for off-chain audit views.
    function reportInvalid(uint256 modelId, uint256 roundId, address client, string calldata reason)
        external
        nonReentrant
        onlyRole(AGGREGATOR_ROLE)
    {
        _requireStatus(modelId, roundId, client, ParticipationStatus.Committed);

        participationStatus[modelId][roundId][client] = ParticipationStatus.Rejected;

        stakingPool.slash(client, slashAmount, modelId, roundId);
        stakingPool.lockUntil(client, block.number + penaltyLockBlocks);

        emit PoTRejected(modelId, roundId, client, reason);
    }

    /// @notice Returns whether a client is confirmed for a model round.
    /// @param modelId Model id.
    /// @param roundId Per-model round id.
    /// @param client Client address.
    /// @return status True if the client is confirmed.
    function verified(uint256 modelId, uint256 roundId, address client) external view returns (bool status) {
        return participationStatus[modelId][roundId][client] == ParticipationStatus.Confirmed;
    }

    /// @notice Returns whether a client is rejected for a model round.
    /// @param modelId Model id.
    /// @param roundId Per-model round id.
    /// @param client Client address.
    /// @return status True if the client is rejected.
    function rejected(uint256 modelId, uint256 roundId, address client) external view returns (bool status) {
        return participationStatus[modelId][roundId][client] == ParticipationStatus.Rejected;
    }

    function _requireStatus(uint256 modelId, uint256 roundId, address client, ParticipationStatus expected)
        private
        view
    {
        ParticipationStatus current = participationStatus[modelId][roundId][client];
        if (current == ParticipationStatus.None) revert NoCommitment(modelId, roundId, client);
        if (current != expected) revert InvalidParticipationStatus(modelId, roundId, client, current, expected);
    }
}
