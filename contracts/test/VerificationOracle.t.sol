// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IAccessControl} from "@openzeppelin/contracts/access/IAccessControl.sol";
import {Test} from "forge-std/Test.sol";

import {StakingPool} from "../src/StakingPool.sol";
import {VerificationOracle} from "../src/VerificationOracle.sol";
import {FLT} from "../src/tokens/FLT.sol";

contract VerificationOracleTest is Test {
    FLT private flt;
    StakingPool private stakingPool;
    VerificationOracle private oracle;

    address private admin = address(this);
    address private aggregator = address(0xA66E6A70);
    address private client = address(0xCAFE);
    address private stranger = address(0xBEEF);

    function setUp() public {
        flt = new FLT(admin);
        flt.grantRole(flt.MINTER_ROLE(), admin);

        stakingPool = new StakingPool(flt);
        oracle = new VerificationOracle(stakingPool);

        stakingPool.grantRole(stakingPool.ORACLE_ROLE(), address(oracle));
        oracle.grantRole(oracle.AGGREGATOR_ROLE(), aggregator);
    }

    function test_commitPoT_happyPath() public {
        _stake(client, stakingPool.minStake());
        bytes32 hash = keccak256("training-log");

        vm.prank(client);
        oracle.commitPoT(1, hash);

        assertEq(oracle.potHashes(1, client), hash);
    }

    function test_constructor_withZeroStakingPool_reverts() public {
        vm.expectRevert(VerificationOracle.ZeroAddress.selector);
        new VerificationOracle(StakingPool(address(0)));
    }

    function test_setSlashAmount_byAdmin_succeeds() public {
        uint256 newSlashAmount = 25 ether;

        oracle.setSlashAmount(newSlashAmount);

        assertEq(oracle.slashAmount(), newSlashAmount);
    }

    function test_setSlashAmount_byNonAdmin_reverts() public {
        vm.expectRevert(
            abi.encodeWithSelector(
                IAccessControl.AccessControlUnauthorizedAccount.selector, stranger, oracle.DEFAULT_ADMIN_ROLE()
            )
        );
        vm.prank(stranger);
        oracle.setSlashAmount(25 ether);
    }

    function test_commitPoT_doubleCommit_reverts() public {
        _stake(client, stakingPool.minStake());
        bytes32 hash = keccak256("training-log");

        vm.prank(client);
        oracle.commitPoT(1, hash);

        vm.expectRevert(abi.encodeWithSelector(VerificationOracle.AlreadyCommitted.selector, 1, client));
        vm.prank(client);
        oracle.commitPoT(1, keccak256("second-log"));
    }

    function test_commitPoT_withoutStake_reverts() public {
        vm.expectRevert(
            abi.encodeWithSelector(VerificationOracle.InsufficientStake.selector, client, 0, stakingPool.minStake())
        );
        vm.prank(client);
        oracle.commitPoT(1, keccak256("training-log"));
    }

    function test_commitPoT_withEmptyHash_reverts() public {
        _stake(client, stakingPool.minStake());

        vm.expectRevert(VerificationOracle.EmptyCommitment.selector);
        vm.prank(client);
        oracle.commitPoT(1, bytes32(0));
    }

    function test_confirmValid_byAggregator_succeeds() public {
        _commit(client, 1, keccak256("training-log"));

        vm.prank(aggregator);
        oracle.confirmValid(1, client);

        assertTrue(oracle.verified(1, client));
    }

    function test_confirmValid_byNonAggregator_reverts() public {
        _commit(client, 1, keccak256("training-log"));

        vm.expectRevert(
            abi.encodeWithSelector(
                IAccessControl.AccessControlUnauthorizedAccount.selector, stranger, oracle.AGGREGATOR_ROLE()
            )
        );
        vm.prank(stranger);
        oracle.confirmValid(1, client);
    }

    function test_confirmValid_forClientThatNeverCommitted_reverts() public {
        vm.expectRevert(abi.encodeWithSelector(VerificationOracle.NoCommitment.selector, 1, client));
        vm.prank(aggregator);
        oracle.confirmValid(1, client);
    }

    function test_reportInvalid_slashesStake() public {
        _commit(client, 1, keccak256("training-log"));

        vm.prank(aggregator);
        oracle.reportInvalid(1, client, "loss did not decrease");

        assertEq(stakingPool.stakes(client), 0);
        assertEq(stakingPool.slashPoolByRound(1), oracle.slashAmount());
        assertTrue(oracle.rejected(1, client));
    }

    function test_reportInvalid_locksClient() public {
        _commit(client, 1, keccak256("training-log"));
        uint256 expectedLock = block.number + 100;

        vm.prank(aggregator);
        oracle.reportInvalid(1, client, "loss did not decrease");

        assertEq(stakingPool.lockedUntilBlock(client), expectedLock);
    }

    /// forge-config: default.fuzz.runs = 1000
    function testFuzz_commitPoT_withArbitraryCommitter_storesHash(address committer, uint256 round, bytes32 hash)
        public
    {
        vm.assume(committer != address(0));
        vm.assume(hash != bytes32(0));
        _stake(committer, stakingPool.minStake());

        vm.prank(committer);
        oracle.commitPoT(round, hash);

        assertEq(oracle.potHashes(round, committer), hash);
    }

    /// forge-config: default.fuzz.runs = 1000
    function testFuzz_verifiedImpliesPotHashExists(address committer, uint256 round, bytes32 hash) public {
        vm.assume(committer != address(0));
        vm.assume(hash != bytes32(0));
        _commit(committer, round, hash);

        vm.prank(aggregator);
        oracle.confirmValid(round, committer);

        assertTrue(!oracle.verified(round, committer) || oracle.potHashes(round, committer) != bytes32(0));
    }

    /// forge-config: default.fuzz.runs = 1000
    function testFuzz_reportInvalid_slashAndLockAreConsistent(address committer, uint256 round, bytes32 hash) public {
        vm.assume(committer != address(0));
        vm.assume(hash != bytes32(0));
        _commit(committer, round, hash);

        uint256 expectedLock = block.number + 100;
        vm.prank(aggregator);
        oracle.reportInvalid(round, committer, "invalid");

        assertEq(stakingPool.stakes(committer), 0);
        assertEq(stakingPool.lockedUntilBlock(committer), expectedLock);
    }

    function _commit(address account, uint256 round, bytes32 hash) private {
        _stake(account, stakingPool.minStake());
        vm.prank(account);
        oracle.commitPoT(round, hash);
    }

    function _stake(address account, uint256 amount) private {
        flt.mint(account, amount);
        vm.prank(account);
        flt.approve(address(stakingPool), amount);
        vm.prank(account);
        stakingPool.stake(amount);
    }
}
