// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

import {StakingPool} from "./StakingPool.sol";

/// @title Verification Oracle
/// @notice Stores Proof-of-Training commitments and aggregator verification decisions.
contract VerificationOracle is AccessControl, ReentrancyGuard {
    bytes32 public constant AGGREGATOR_ROLE = keccak256("AGGREGATOR_ROLE");

    StakingPool public immutable stakingPool;
    uint256 public slashAmount = 100 ether;

    mapping(uint256 round => mapping(address client => bytes32 hash)) public potHashes;
    mapping(uint256 round => mapping(address client => bool status)) public verified;
    mapping(uint256 round => mapping(address client => bool status)) public rejected;

    event PoTCommitted(uint256 indexed round, address indexed client, bytes32 hash);
    event PoTConfirmed(uint256 indexed round, address indexed client);
    event PoTRejected(uint256 indexed round, address indexed client, string reason);
    event SlashAmountUpdated(uint256 previousSlashAmount, uint256 newSlashAmount);

    error AlreadyCommitted(uint256 round, address client);
    error InsufficientStake(address client, uint256 have, uint256 want);
    error EmptyCommitment();
    error NoCommitment(uint256 round, address client);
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

    /// @notice Commits a Proof-of-Training hash for a round.
    /// @param round Round id.
    /// @param hash Commitment hash for the client's training log.
    function commitPoT(uint256 round, bytes32 hash) external {
        if (potHashes[round][msg.sender] != bytes32(0)) revert AlreadyCommitted(round, msg.sender);

        uint256 stake = stakingPool.stakes(msg.sender);
        uint256 requiredStake = stakingPool.minStake();
        if (stake < requiredStake) revert InsufficientStake(msg.sender, stake, requiredStake);
        if (hash == bytes32(0)) revert EmptyCommitment();

        potHashes[round][msg.sender] = hash;
        emit PoTCommitted(round, msg.sender, hash);
    }

    /// @notice Confirms a client's Proof-of-Training commitment as valid.
    /// @param round Round id.
    /// @param client Client whose commitment is valid.
    function confirmValid(uint256 round, address client) external onlyRole(AGGREGATOR_ROLE) {
        _requireCommitment(round, client);
        verified[round][client] = true;
        rejected[round][client] = false;
        emit PoTConfirmed(round, client);
    }

    /// @notice Rejects a client's Proof-of-Training commitment, slashes stake, and locks participation.
    /// @param round Round id.
    /// @param client Client whose commitment is invalid.
    /// @param reason Human-readable rejection reason for off-chain audit views.
    function reportInvalid(uint256 round, address client, string calldata reason)
        external
        nonReentrant
        onlyRole(AGGREGATOR_ROLE)
    {
        _requireCommitment(round, client);

        verified[round][client] = false;
        rejected[round][client] = true;

        stakingPool.slash(client, slashAmount, round);
        stakingPool.lockUntil(client, block.number + 100);

        emit PoTRejected(round, client, reason);
    }

    function _requireCommitment(uint256 round, address client) private view {
        if (potHashes[round][client] == bytes32(0)) revert NoCommitment(round, client);
    }
}
