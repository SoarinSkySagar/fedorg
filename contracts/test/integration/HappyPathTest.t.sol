// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";

import {ModelRegistry} from "../../src/ModelRegistry.sol";
import {RewardDistributor} from "../../src/RewardDistributor.sol";
import {StakingPool} from "../../src/StakingPool.sol";
import {VerificationOracle} from "../../src/VerificationOracle.sol";
import {FLT} from "../../src/tokens/FLT.sol";
import {GVT} from "../../src/tokens/GVT.sol";

contract HappyPathTest is Test {
    FLT private flt;
    GVT private gvt;
    ModelRegistry private modelRegistry;
    StakingPool private stakingPool;
    VerificationOracle private verificationOracle;
    RewardDistributor private rewardDistributor;

    uint256 private aggregatorKey = 0xA66E6A70;
    address private aggregatorAddress;
    address private alice = address(0xA11CE);
    address private bob = address(0xB0B);
    address private carol = address(0xCA201);
    address private dave = address(0xDA7E);

    event RewardDistributed(uint256 indexed modelId, uint256 indexed roundId, address[] recipients, uint256[] amounts);

    function setUp() public {
        aggregatorAddress = vm.addr(aggregatorKey);
        _deployStack();
        _fundAndStake(alice);
        _fundAndStake(bob);
        _fundAndStake(carol);
        _fundAndStake(dave);
        vm.warp(1);
    }

    function testHappyPathSingleRound() public {
        uint256 modelId = _registerModel();
        address[] memory participants = _participants();
        uint256[] memory sizes = _sizes();

        _commitPoTForAll(modelId, participants);
        for (uint256 i = 0; i < participants.length; i++) {
            vm.prank(aggregatorAddress);
            verificationOracle.confirmValid(modelId, 1, participants[i]);
        }

        bytes memory signature = _signRound(modelId, 1, "QmTestCID", participants, sizes);
        vm.prank(aggregatorAddress);
        modelRegistry.commitRound(modelId, "QmTestCID", participants, sizes, signature);

        uint256[] memory expectedAmounts = new uint256[](4);
        expectedAmounts[0] = 20 ether;
        expectedAmounts[1] = 40 ether;
        expectedAmounts[2] = 30 ether;
        expectedAmounts[3] = 10 ether;

        vm.expectEmit(true, true, false, true, address(rewardDistributor));
        emit RewardDistributed(modelId, 1, participants, expectedAmounts);

        rewardDistributor.distribute(modelId, 1);

        assertEq(flt.balanceOf(alice), 920 ether);
        assertEq(flt.balanceOf(bob), 940 ether);
        assertEq(flt.balanceOf(carol), 930 ether);
        assertEq(flt.balanceOf(dave), 910 ether);
    }

    function testRoundWithSlashing() public {
        uint256 modelId = _registerModel();
        address[] memory participants = _participants();
        uint256[] memory sizes = _sizes();

        _commitPoTForAll(modelId, participants);

        vm.prank(aggregatorAddress);
        verificationOracle.confirmValid(modelId, 1, alice);
        vm.prank(aggregatorAddress);
        verificationOracle.confirmValid(modelId, 1, bob);
        vm.prank(aggregatorAddress);
        verificationOracle.reportInvalid(modelId, 1, carol, "invalid");
        vm.prank(aggregatorAddress);
        verificationOracle.confirmValid(modelId, 1, dave);

        bytes memory signature = _signRound(modelId, 1, "QmTestCID", participants, sizes);
        vm.prank(aggregatorAddress);
        modelRegistry.commitRound(modelId, "QmTestCID", participants, sizes, signature);

        uint256 totalReward = 200 ether;
        uint256 aliceReward = (totalReward * 100) / 350;
        uint256 bobReward = (totalReward * 200) / 350;
        uint256 daveReward = 200 ether - aliceReward - bobReward;

        address[] memory recipients = new address[](3);
        recipients[0] = alice;
        recipients[1] = bob;
        recipients[2] = dave;
        uint256[] memory expectedAmounts = new uint256[](3);
        expectedAmounts[0] = aliceReward;
        expectedAmounts[1] = bobReward;
        expectedAmounts[2] = daveReward;

        vm.expectEmit(true, true, false, true, address(rewardDistributor));
        emit RewardDistributed(modelId, 1, recipients, expectedAmounts);

        rewardDistributor.distribute(modelId, 1);

        assertEq(flt.balanceOf(alice), 900 ether + aliceReward);
        assertEq(flt.balanceOf(bob), 900 ether + bobReward);
        assertEq(flt.balanceOf(carol), 900 ether);
        assertEq(flt.balanceOf(dave), 900 ether + daveReward);
    }

    function _deployStack() private {
        flt = new FLT(address(this));
        gvt = new GVT(address(this));
        modelRegistry = new ModelRegistry(address(this));
        stakingPool = new StakingPool(flt);
        verificationOracle = new VerificationOracle(stakingPool);
        rewardDistributor = new RewardDistributor(flt, modelRegistry, verificationOracle, stakingPool);

        flt.grantRole(flt.MINTER_ROLE(), address(this));
        flt.grantRole(flt.MINTER_ROLE(), address(rewardDistributor));
        stakingPool.grantRole(stakingPool.ORACLE_ROLE(), address(verificationOracle));
        stakingPool.grantRole(stakingPool.SLASH_DRAIN_ROLE(), address(rewardDistributor));
        verificationOracle.grantRole(verificationOracle.AGGREGATOR_ROLE(), aggregatorAddress);

        assertEq(gvt.totalSupply(), 0);
    }

    function _fundAndStake(address client) private {
        flt.mint(client, 1000 ether);
        vm.prank(client);
        flt.approve(address(stakingPool), 100 ether);
        vm.prank(client);
        stakingPool.stake(100 ether);
    }

    function _registerModel() private returns (uint256 modelId) {
        string memory architecture = "ResNet18";
        modelId = modelRegistry.registerModel(architecture, "accuracy");
        assertEq(modelId, 1);
        modelRegistry.setAggregator(modelId, aggregatorAddress);
    }

    function _commitPoTForAll(uint256 modelId, address[] memory participants) private {
        for (uint256 i = 0; i < participants.length; i++) {
            vm.prank(participants[i]);
            verificationOracle.commitPoT(modelId, 1, keccak256(abi.encode("client_log_", participants[i])));
        }
    }

    function _participants() private view returns (address[] memory participants) {
        participants = new address[](4);
        participants[0] = alice;
        participants[1] = bob;
        participants[2] = carol;
        participants[3] = dave;
    }

    function _sizes() private pure returns (uint256[] memory sizes) {
        sizes = new uint256[](4);
        sizes[0] = 100;
        sizes[1] = 200;
        sizes[2] = 150;
        sizes[3] = 50;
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
}
