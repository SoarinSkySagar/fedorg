// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @title Staking Pool
/// @notice Holds FLT stakes, enforces round locks, and accounts for slashed stake.
contract StakingPool is AccessControl, ReentrancyGuard {
    using SafeERC20 for IERC20;

    bytes32 public constant ORACLE_ROLE = keccak256("ORACLE_ROLE");
    bytes32 public constant SLASH_DRAIN_ROLE = keccak256("SLASH_DRAIN_ROLE");

    IERC20 public immutable flt;
    uint256 public minStake = 100 ether;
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

    /// @notice Deploys the staking pool for an FLT token.
    /// @param flt_ FLT token used for staking.
    constructor(IERC20 flt_) {
        if (address(flt_) == address(0)) revert ZeroAddress();
        flt = flt_;
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
    }

    /// @notice Updates the minimum stake required for participation.
    /// @param newMinStake New minimum stake in FLT wei.
    function setMinStake(uint256 newMinStake) external {
        _requireRole(DEFAULT_ADMIN_ROLE);
        uint256 previousMinStake = minStake;
        minStake = newMinStake;
        emit MinStakeUpdated(previousMinStake, newMinStake);
    }

    /// @notice Stakes FLT into the pool.
    /// @param amount Amount of FLT to stake.
    function stake(uint256 amount) external nonReentrant {
        if (amount < minStake) revert BelowMinimumStake(amount, minStake);
        flt.safeTransferFrom(msg.sender, address(this), amount);
        stakes[msg.sender] += amount;
        emit Staked(msg.sender, amount);
    }

    /// @notice Withdraws unlocked FLT stake from the pool.
    /// @param amount Amount of FLT to withdraw.
    function withdraw(uint256 amount) external nonReentrant {
        uint256 lockedUntil = lockedUntilBlock[msg.sender];
        if (block.number <= lockedUntil) revert StakeLocked(msg.sender, lockedUntil);

        uint256 currentStake = stakes[msg.sender];
        if (currentStake < amount) revert InsufficientStake(msg.sender, currentStake, amount);

        stakes[msg.sender] = currentStake - amount;
        flt.safeTransfer(msg.sender, amount);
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

    /// @notice Drains slashed FLT from the aggregate slash pool.
    /// @param to Recipient of the drained FLT.
    /// @param amount Amount of slashed FLT to transfer.
    function drainSlashPool(address to, uint256 amount) external nonReentrant {
        _requireRole(SLASH_DRAIN_ROLE);
        if (to == address(0)) revert ZeroAddress();
        if (slashPool < amount) revert InsufficientStake(address(this), slashPool, amount);

        slashPool -= amount;
        flt.safeTransfer(to, amount);

        emit SlashPoolDrained(to, amount);
    }

    /// @notice Drains all slash-pool FLT attributable to one model round.
    /// @param modelId Model whose slash contribution should be drained.
    /// @param roundId Round whose slash contribution should be drained.
    /// @param to Recipient of the drained FLT.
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
        flt.safeTransfer(to, amount);

        emit SlashPoolDrained(to, amount);
    }

    function _requireRole(bytes32 role) private view {
        if (!hasRole(role, msg.sender)) revert Unauthorized(msg.sender);
    }
}
