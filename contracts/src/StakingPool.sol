// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @title Staking Pool
/// @notice Holds native ETH stakes, enforces round locks, and accounts for slashed stake.
contract StakingPool is AccessControl, ReentrancyGuard {
    bytes32 public constant ORACLE_ROLE = keccak256("ORACLE_ROLE");
    bytes32 public constant SLASH_DRAIN_ROLE = keccak256("SLASH_DRAIN_ROLE");

    uint256 public minStake = 0.01 ether;
    uint256 public slashPool;

    mapping(address client => uint256 amount) public stakes;
    mapping(address client => uint256 blockNumber) public lockedUntilBlock;
    mapping(uint256 modelId => mapping(uint256 roundId => uint256 amount)) public slashPoolByRound;

    event Staked(address indexed client, uint256 amount);
    event Withdrawn(address indexed client, uint256 amount);
    event Slashed(uint256 indexed modelId, uint256 indexed roundId, address indexed client, uint256 amount);
    event Locked(address indexed client, uint256 indexed untilBlock);
    event MinStakeUpdated(uint256 previousMinStake, uint256 newMinStake);
    event SlashPoolDrained(address indexed to, uint256 amount);

    error BelowMinimumStake(uint256 amount, uint256 minStake);
    error InsufficientStake(address client, uint256 have, uint256 want);
    error StakeLocked(address client, uint256 lockedUntilBlock);
    error Unauthorized(address caller);
    error ZeroAddress();
    error NativeTransferFailed(address to, uint256 amount);

    /// @notice Deploys the native ETH staking pool.
    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
    }

    /// @notice Updates the minimum stake required for participation.
    /// @param newMinStake New minimum stake in wei.
    function setMinStake(uint256 newMinStake) external {
        _requireRole(DEFAULT_ADMIN_ROLE);
        uint256 previousMinStake = minStake;
        minStake = newMinStake;
        emit MinStakeUpdated(previousMinStake, newMinStake);
    }

    /// @notice Stakes native ETH into the pool.
    function stake() external payable nonReentrant {
        if (msg.value < minStake) revert BelowMinimumStake(msg.value, minStake);
        stakes[msg.sender] += msg.value;
        emit Staked(msg.sender, msg.value);
    }

    /// @notice Withdraws unlocked native ETH stake from the pool.
    /// @param amount Amount of wei to withdraw.
    function withdraw(uint256 amount) external nonReentrant {
        uint256 lockedUntil = lockedUntilBlock[msg.sender];
        if (block.number <= lockedUntil) revert StakeLocked(msg.sender, lockedUntil);

        uint256 currentStake = stakes[msg.sender];
        if (currentStake < amount) revert InsufficientStake(msg.sender, currentStake, amount);

        stakes[msg.sender] = currentStake - amount;
        _sendNative(msg.sender, amount);
        emit Withdrawn(msg.sender, amount);
    }

    /// @notice Slashes a client stake and moves it into the slash pool for a model round.
    /// @param client Client whose stake should be slashed.
    /// @param amount Amount of stake to slash.
    /// @param modelId Model that caused the slash.
    /// @param roundId Round that caused the slash.
    function slash(address client, uint256 amount, uint256 modelId, uint256 roundId) external {
        _requireRole(ORACLE_ROLE);

        uint256 currentStake = stakes[client];
        if (currentStake < amount) revert InsufficientStake(client, currentStake, amount);

        stakes[client] = currentStake - amount;
        slashPool += amount;
        slashPoolByRound[modelId][roundId] += amount;

        emit Slashed(modelId, roundId, client, amount);
    }

    /// @notice Locks a client until at least `blockNumber`.
    /// @param client Client to lock.
    /// @param blockNumber Block through which the client remains locked.
    function lockUntil(address client, uint256 blockNumber) external {
        _requireRole(ORACLE_ROLE);

        uint256 current = lockedUntilBlock[client];
        if (blockNumber > current) {
            lockedUntilBlock[client] = blockNumber;
            emit Locked(client, blockNumber);
        }
    }

    /// @notice Drains slashed ETH from the aggregate slash pool.
    /// @param to Recipient of the drained ETH.
    /// @param amount Amount of slashed wei to transfer.
    function drainSlashPool(address to, uint256 amount) external nonReentrant {
        _requireRole(SLASH_DRAIN_ROLE);
        if (to == address(0)) revert ZeroAddress();
        if (slashPool < amount) revert InsufficientStake(address(this), slashPool, amount);

        slashPool -= amount;
        _sendNative(to, amount);

        emit SlashPoolDrained(to, amount);
    }

    /// @notice Drains all slash-pool ETH attributable to one model round.
    /// @param modelId Model whose slash contribution should be drained.
    /// @param roundId Round whose slash contribution should be drained.
    /// @param to Recipient of the drained ETH.
    /// @return amount Amount drained for the round.
    function drainSlashPoolForRound(uint256 modelId, uint256 roundId, address to)
        external
        nonReentrant
        returns (uint256 amount)
    {
        _requireRole(SLASH_DRAIN_ROLE);
        if (to == address(0)) revert ZeroAddress();

        amount = slashPoolByRound[modelId][roundId];
        if (amount == 0) return 0;
        if (slashPool < amount) revert InsufficientStake(address(this), slashPool, amount);

        slashPoolByRound[modelId][roundId] = 0;
        slashPool -= amount;
        _sendNative(to, amount);

        emit SlashPoolDrained(to, amount);
    }

    function _sendNative(address to, uint256 amount) private {
        (bool success,) = payable(to).call{value: amount}("");
        if (!success) revert NativeTransferFailed(to, amount);
    }

    function _requireRole(bytes32 role) private view {
        if (!hasRole(role, msg.sender)) revert Unauthorized(msg.sender);
    }
}
