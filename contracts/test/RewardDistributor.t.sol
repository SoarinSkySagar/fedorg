// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";

import {ModelRegistry} from "../src/ModelRegistry.sol";
import {RewardDistributor} from "../src/RewardDistributor.sol";
import {StakingPool} from "../src/StakingPool.sol";
import {VerificationOracle} from "../src/VerificationOracle.sol";
import {FLT} from "../src/tokens/FLT.sol";

contract RewardDistributorTest is Test {
    FLT private flt;
    ModelRegistry private modelRegistry;
    StakingPool private stakingPool;
    VerificationOracle private verificationOracle;
    RewardDistributor private rewardDistributor;

    address private admin = address(this);
    address private owner = address(0xB0B);
    uint256 private aggregatorKey = 0xA66E6A70;
    address private aggregator;
    address private alice = address(0xA11CE);
    address private bob = address(0xB0B0);
    address private carol = address(0xCA201);

    function setUp() public {
        aggregator = vm.addr(aggregatorKey);

        flt = new FLT(admin);
        flt.grantRole(flt.MINTER_ROLE(), admin);
        modelRegistry = new ModelRegistry(admin);
        stakingPool = new StakingPool(flt);
        verificationOracle = new VerificationOracle(stakingPool);
        rewardDistributor = new RewardDistributor(flt, modelRegistry, verificationOracle, stakingPool);

        flt.grantRole(flt.MINTER_ROLE(), address(rewardDistributor));
        stakingPool.grantRole(stakingPool.ORACLE_ROLE(), address(verificationOracle));
        stakingPool.grantRole(stakingPool.SLASH_DRAIN_ROLE(), address(rewardDistributor));
        verificationOracle.grantRole(verificationOracle.AGGREGATOR_ROLE(), aggregator);
        vm.warp(1);
    }

    function test_distribute_afterHappyPathRound_paysProRataRewards() public {
        address[] memory participants = _threeParticipants();
        uint256[] memory sizes = _sizes(100, 300, 0);
        bool[] memory verified = _verified(true, true, false);

        uint256 modelId = _readyRound(participants, sizes, verified, _verified(false, false, false));

        rewardDistributor.distribute(modelId, 1);

        assertEq(flt.balanceOf(alice), 25 ether);
        assertEq(flt.balanceOf(bob), 75 ether);
        assertEq(flt.balanceOf(carol), 0);
        assertTrue(rewardDistributor.distributed(modelId, 1));
    }

    function test_constructor_withZeroAddress_reverts() public {
        vm.expectRevert(RewardDistributor.ZeroAddress.selector);
        new RewardDistributor(FLT(address(0)), modelRegistry, verificationOracle, stakingPool);
    }

    function test_setRoundReward_byAdmin_succeeds() public {
        uint256 newRoundReward = 250 ether;

        rewardDistributor.setRoundReward(newRoundReward);

        assertEq(rewardDistributor.roundReward(), newRoundReward);
    }

    function test_setRoundReward_byNonAdmin_reverts() public {
        vm.expectRevert();
        vm.prank(alice);
        rewardDistributor.setRoundReward(250 ether);
    }

    function test_distribute_twice_reverts() public {
        address[] memory participants = _threeParticipants();
        uint256[] memory sizes = _sizes(100, 300, 0);
        bool[] memory verified = _verified(true, true, false);
        uint256 modelId = _readyRound(participants, sizes, verified, _verified(false, false, false));

        rewardDistributor.distribute(modelId, 1);

        vm.expectRevert(abi.encodeWithSelector(RewardDistributor.AlreadyDistributed.selector, modelId, 1));
        rewardDistributor.distribute(modelId, 1);
    }

    function test_distribute_whenNoClientsVerified_reverts() public {
        address[] memory participants = _threeParticipants();
        uint256[] memory sizes = _sizes(100, 300, 50);
        uint256 modelId =
            _readyRound(participants, sizes, _verified(false, false, false), _verified(false, false, false));

        vm.expectRevert(abi.encodeWithSelector(RewardDistributor.NoVerifiedParticipants.selector, modelId, 1));
        rewardDistributor.distribute(modelId, 1);
    }

    function test_distribute_whenVerifiedDatasetSizesAreZero_reverts() public {
        address[] memory participants = _threeParticipants();
        uint256[] memory sizes = _sizes(0, 0, 0);
        uint256 modelId = _readyRound(participants, sizes, _verified(true, true, false), _verified(false, false, false));

        vm.expectRevert(abi.encodeWithSelector(RewardDistributor.NoVerifiedParticipants.selector, modelId, 1));
        rewardDistributor.distribute(modelId, 1);
    }

    function test_distribute_excludesVerifiedZeroSizeParticipantFromRemainder() public {
        address[] memory participants = _threeParticipants();
        uint256[] memory sizes = _sizes(1, 2, 0);
        uint256 modelId = _readyRound(participants, sizes, _verified(true, true, true), _verified(false, false, false));

        rewardDistributor.distribute(modelId, 1);

        assertEq(flt.balanceOf(alice), 33.333333333333333333 ether);
        assertEq(flt.balanceOf(bob), 66.666666666666666667 ether);
        assertEq(flt.balanceOf(carol), 0);
    }

    function test_distribute_beforeRoundCommit_reverts() public {
        bytes32 architectureHash = sha256("arch");
        vm.prank(owner);
        uint256 modelId = modelRegistry.registerModel(architectureHash, "accuracy");

        vm.expectRevert(abi.encodeWithSelector(RewardDistributor.RoundNotCommitted.selector, modelId, 1));
        rewardDistributor.distribute(modelId, 1);
    }

    function test_distribute_withSlashedClient_includesSlashPoolForVerifiedRecipients() public {
        address[] memory participants = _threeParticipants();
        uint256[] memory sizes = _sizes(100, 0, 0);
        bool[] memory verified = _verified(true, false, false);
        bool[] memory slashed = _verified(false, true, false);

        uint256 modelId = _readyRound(participants, sizes, verified, slashed);
        uint256 beforeAlice = flt.balanceOf(alice);

        rewardDistributor.distribute(modelId, 1);

        assertEq(flt.balanceOf(alice) - beforeAlice, 200 ether);
        assertEq(flt.balanceOf(bob), 0);
        assertEq(stakingPool.slashPool(), 0);
        assertEq(stakingPool.slashPoolByRound(modelId, 1), 0);
        assertEq(flt.balanceOf(address(rewardDistributor)), 0);
    }

    /// forge-config: default.fuzz.runs = 1000
    function testFuzz_distribute_allVerified_conservesRewardAmounts(
        uint96 rawAliceSize,
        uint96 rawBobSize,
        uint96 rawCarolSize
    ) public {
        uint256 aliceSize = bound(uint256(rawAliceSize), 1, 1_000_000);
        uint256 bobSize = bound(uint256(rawBobSize), 1, 1_000_000);
        uint256 carolSize = bound(uint256(rawCarolSize), 1, 1_000_000);
        address[] memory participants = _threeParticipants();
        uint256[] memory sizes = _sizes(aliceSize, bobSize, carolSize);
        uint256 modelId = _readyRound(participants, sizes, _verified(true, true, true), _verified(false, false, false));

        rewardDistributor.distribute(modelId, 1);

        assertEq(flt.balanceOf(alice) + flt.balanceOf(bob) + flt.balanceOf(carol), rewardDistributor.roundReward());
    }

    /// forge-config: default.fuzz.runs = 1000
    function testFuzz_distribute_filtersUnverifiedParticipants(uint96 rawAliceSize, uint96 rawBobSize) public {
        uint256 aliceSize = bound(uint256(rawAliceSize), 1, 1_000_000);
        uint256 bobSize = bound(uint256(rawBobSize), 1, 1_000_000);
        address[] memory participants = _threeParticipants();
        uint256[] memory sizes = _sizes(aliceSize, bobSize, 1);
        uint256 modelId = _readyRound(participants, sizes, _verified(true, true, false), _verified(false, false, false));

        rewardDistributor.distribute(modelId, 1);

        assertEq(flt.balanceOf(carol), 0);
        assertEq(flt.balanceOf(alice) + flt.balanceOf(bob), rewardDistributor.roundReward());
    }

    /// forge-config: default.fuzz.runs = 1000
    function testFuzz_distribute_withSlashingPatterns_conservesDistributedTotal(
        uint96 rawAliceSize,
        uint96 rawBobSize,
        bool slashCarol
    ) public {
        uint256 aliceSize = bound(uint256(rawAliceSize), 1, 1_000_000);
        uint256 bobSize = bound(uint256(rawBobSize), 1, 1_000_000);
        address[] memory participants = _threeParticipants();
        uint256[] memory sizes = _sizes(aliceSize, bobSize, 1);
        bool[] memory slashed = _verified(false, false, slashCarol);
        uint256 modelId = _readyRound(participants, sizes, _verified(true, true, false), slashed);

        rewardDistributor.distribute(modelId, 1);

        uint256 expectedTotal = rewardDistributor.roundReward() + (slashCarol ? verificationOracle.slashAmount() : 0);
        assertEq(flt.balanceOf(alice) + flt.balanceOf(bob), expectedTotal);
        assertEq(flt.balanceOf(carol), 0);
    }

    function _readyRound(
        address[] memory participants,
        uint256[] memory sizes,
        bool[] memory verified,
        bool[] memory slashed
    ) private returns (uint256 modelId) {
        bytes32 architectureHash = sha256("arch");
        vm.prank(owner);
        modelId = modelRegistry.registerModel(architectureHash, "accuracy");
        vm.prank(owner);
        modelRegistry.setAggregator(modelId, aggregator);

        for (uint256 i = 0; i < participants.length; i++) {
            _stake(participants[i], stakingPool.minStake());
            vm.prank(participants[i]);
            verificationOracle.commitPoT(modelId, 1, keccak256(abi.encode("log", participants[i])));

            if (verified[i]) {
                vm.prank(aggregator);
                verificationOracle.confirmValid(modelId, 1, participants[i]);
            } else if (slashed[i]) {
                vm.prank(aggregator);
                verificationOracle.reportInvalid(modelId, 1, participants[i], "invalid");
            }
        }

        bytes memory signature = _signRound(modelId, 1, "QmRoundCID", participants, sizes);
        vm.prank(aggregator);
        modelRegistry.commitRound(modelId, "QmRoundCID", participants, sizes, signature);
    }

    function _stake(address account, uint256 amount) private {
        flt.mint(account, amount);
        vm.prank(account);
        flt.approve(address(stakingPool), amount);
        vm.prank(account);
        stakingPool.stake(amount);
    }

    function _signRound(
        uint256 modelId,
        uint256 roundId,
        string memory cid,
        address[] memory participants,
        uint256[] memory sizes
    ) private view returns (bytes memory signature) {
        bytes32 digest = keccak256(abi.encode(modelId, roundId, cid, participants, sizes, block.chainid));
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(aggregatorKey, digest);
        signature = abi.encodePacked(r, s, v);
    }

    function _threeParticipants() private view returns (address[] memory participants) {
        participants = new address[](3);
        participants[0] = alice;
        participants[1] = bob;
        participants[2] = carol;
    }

    function _sizes(uint256 a, uint256 b, uint256 c) private pure returns (uint256[] memory sizes) {
        sizes = new uint256[](3);
        sizes[0] = a;
        sizes[1] = b;
        sizes[2] = c;
    }

    function _verified(bool a, bool b, bool c) private pure returns (bool[] memory flags) {
        flags = new bool[](3);
        flags[0] = a;
        flags[1] = b;
        flags[2] = c;
    }
}
