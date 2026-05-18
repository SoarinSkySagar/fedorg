// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";

import {StakingPool} from "../src/StakingPool.sol";
import {FLT} from "../src/tokens/FLT.sol";

contract StakingPoolTest is Test {
    FLT private flt;
    StakingPool private pool;

    address private admin = address(this);
    address private oracle = address(0x0A11CE);
    address private rewardDistributor = address(0x0D157);
    address private client = address(0xCAFE);
    address private otherClient = address(0xBEEF);
    uint256 private constant MODEL_ID = 1;

    function setUp() public {
        flt = new FLT(admin);
        flt.grantRole(flt.MINTER_ROLE(), admin);
        pool = new StakingPool(flt);
        pool.grantRole(pool.ORACLE_ROLE(), oracle);
        pool.grantRole(pool.SLASH_DRAIN_ROLE(), rewardDistributor);
    }

    function test_stake_belowMinStake_reverts() public {
        uint256 amount = pool.minStake() - 1;
        _mintAndApprove(client, amount);

        vm.expectRevert(abi.encodeWithSelector(StakingPool.BelowMinimumStake.selector, amount, pool.minStake()));
        vm.prank(client);
        pool.stake(amount);
    }

    function test_constructor_withZeroToken_reverts() public {
        vm.expectRevert(StakingPool.ZeroAddress.selector);
        new StakingPool(FLT(address(0)));
    }

    function test_setMinStake_byAdmin_succeeds() public {
        uint256 newMinStake = 250 ether;

        pool.setMinStake(newMinStake);

        assertEq(pool.minStake(), newMinStake);
    }

    function test_setMinStake_byNonAdmin_reverts() public {
        vm.expectRevert(abi.encodeWithSelector(StakingPool.Unauthorized.selector, client));
        vm.prank(client);
        pool.setMinStake(250 ether);
    }

    function test_stake_atExactlyMinStake_succeeds() public {
        uint256 amount = pool.minStake();
        _mintAndApprove(client, amount);

        vm.prank(client);
        pool.stake(amount);

        assertEq(pool.stakes(client), amount);
        assertEq(flt.balanceOf(address(pool)), amount);
    }

    function test_stake_multipleStakes_accumulate() public {
        uint256 amount = pool.minStake();
        _mintAndApprove(client, amount * 2);

        vm.startPrank(client);
        pool.stake(amount);
        pool.stake(amount);
        vm.stopPrank();

        assertEq(pool.stakes(client), amount * 2);
    }

    function test_withdraw_whenUnlocked_succeeds() public {
        uint256 amount = pool.minStake();
        _stake(client, amount);

        vm.prank(client);
        pool.withdraw(amount);

        assertEq(pool.stakes(client), 0);
        assertEq(flt.balanceOf(client), amount);
    }

    function test_withdraw_whenLocked_reverts() public {
        uint256 amount = pool.minStake();
        _stake(client, amount);

        vm.prank(oracle);
        pool.lockUntil(client, block.number + 10);

        vm.expectRevert(abi.encodeWithSelector(StakingPool.StakeLocked.selector, client, block.number + 10));
        vm.prank(client);
        pool.withdraw(amount);
    }

    function test_withdraw_withInsufficientStake_reverts() public {
        uint256 amount = pool.minStake();
        _stake(client, amount);

        vm.expectRevert(abi.encodeWithSelector(StakingPool.InsufficientStake.selector, client, amount, amount + 1));
        vm.prank(client);
        pool.withdraw(amount + 1);
    }

    function test_slash_byOracle_decreasesStakeAndIncreasesSlashPool() public {
        uint256 amount = pool.minStake();
        _stake(client, amount);

        vm.prank(oracle);
        pool.slash(client, amount, MODEL_ID, 1);

        assertEq(pool.stakes(client), 0);
        assertEq(pool.slashPool(), amount);
        assertEq(pool.slashPoolByRound(MODEL_ID, 1), amount);
        assertEq(flt.balanceOf(address(pool)), amount);
    }

    function test_slash_byNonOracle_reverts() public {
        uint256 amount = pool.minStake();
        _stake(client, amount);

        vm.expectRevert(abi.encodeWithSelector(StakingPool.Unauthorized.selector, client));
        vm.prank(client);
        pool.slash(client, amount, MODEL_ID, 1);
    }

    function test_slash_beyondStake_reverts() public {
        uint256 amount = pool.minStake();
        _stake(client, amount);

        vm.expectRevert(abi.encodeWithSelector(StakingPool.InsufficientStake.selector, client, amount, amount + 1));
        vm.prank(oracle);
        pool.slash(client, amount + 1, MODEL_ID, 1);
    }

    function test_drainSlashPool_transfersAndZeroesPool() public {
        uint256 amount = pool.minStake();
        _stake(client, amount);

        vm.prank(oracle);
        pool.slash(client, amount, MODEL_ID, 1);

        vm.prank(rewardDistributor);
        pool.drainSlashPool(rewardDistributor, amount);

        assertEq(pool.slashPool(), 0);
        assertEq(flt.balanceOf(rewardDistributor), amount);
    }

    function test_drainSlashPool_toZeroAddress_reverts() public {
        vm.expectRevert(StakingPool.ZeroAddress.selector);
        vm.prank(rewardDistributor);
        pool.drainSlashPool(address(0), 1);
    }

    function test_drainSlashPool_withInsufficientPool_reverts() public {
        vm.expectRevert(abi.encodeWithSelector(StakingPool.InsufficientStake.selector, address(pool), 0, 1));
        vm.prank(rewardDistributor);
        pool.drainSlashPool(rewardDistributor, 1);
    }

    function test_drainSlashPoolForRound_transfersAndZeroesRoundPool() public {
        uint256 amount = pool.minStake();
        _stake(client, amount);

        vm.prank(oracle);
        pool.slash(client, amount, MODEL_ID, 99);

        vm.prank(rewardDistributor);
        uint256 drained = pool.drainSlashPoolForRound(MODEL_ID, 99, rewardDistributor);

        assertEq(drained, amount);
        assertEq(pool.slashPool(), 0);
        assertEq(pool.slashPoolByRound(MODEL_ID, 99), 0);
        assertEq(flt.balanceOf(rewardDistributor), amount);
    }

    function test_drainSlashPoolForRound_toZeroAddress_reverts() public {
        vm.expectRevert(StakingPool.ZeroAddress.selector);
        vm.prank(rewardDistributor);
        pool.drainSlashPoolForRound(MODEL_ID, 1, address(0));
    }

    /// forge-config: default.fuzz.runs = 1000
    function testFuzz_stakeWithdrawSlash_accountingInvariant(uint96 rawStake, uint96 rawSlash, uint96 rawWithdraw)
        public
    {
        uint256 stakeAmount = bound(uint256(rawStake), pool.minStake(), 1_000_000 ether);
        uint256 slashAmount = bound(uint256(rawSlash), 0, stakeAmount);
        uint256 withdrawAmount = bound(uint256(rawWithdraw), 0, stakeAmount - slashAmount);

        _stake(client, stakeAmount);

        vm.prank(oracle);
        pool.slash(client, slashAmount, MODEL_ID, 7);

        vm.prank(client);
        pool.withdraw(withdrawAmount);

        assertEq(pool.stakes(client) + slashAmount + withdrawAmount, stakeAmount);
    }

    /// forge-config: default.fuzz.runs = 1000
    function testFuzz_lockUntil_neverDecreases(uint64 firstBlock, uint64 secondBlock) public {
        vm.prank(oracle);
        pool.lockUntil(client, firstBlock);
        vm.prank(oracle);
        pool.lockUntil(client, secondBlock);

        uint256 expected = firstBlock > secondBlock ? firstBlock : secondBlock;
        assertEq(pool.lockedUntilBlock(client), expected);
    }

    /// forge-config: default.fuzz.runs = 1000
    function testFuzz_multipleClients_stakesStayIndependent(uint96 rawClientStake, uint96 rawOtherStake) public {
        uint256 clientStake = bound(uint256(rawClientStake), pool.minStake(), 1_000_000 ether);
        uint256 otherStake = bound(uint256(rawOtherStake), pool.minStake(), 1_000_000 ether);

        _stake(client, clientStake);
        _stake(otherClient, otherStake);

        assertEq(pool.stakes(client), clientStake);
        assertEq(pool.stakes(otherClient), otherStake);
    }

    function _mintAndApprove(address account, uint256 amount) private {
        flt.mint(account, amount);
        vm.prank(account);
        flt.approve(address(pool), amount);
    }

    function _stake(address account, uint256 amount) private {
        _mintAndApprove(account, amount);
        vm.prank(account);
        pool.stake(amount);
    }
}
