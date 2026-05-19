// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";

import {Deploy} from "../../script/Deploy.s.sol";
import {ModelRegistry} from "../../src/ModelRegistry.sol";
import {RewardDistributor} from "../../src/RewardDistributor.sol";
import {StakingPool} from "../../src/StakingPool.sol";
import {VerificationOracle} from "../../src/VerificationOracle.sol";
import {FLT} from "../../src/tokens/FLT.sol";
import {GVT} from "../../src/tokens/GVT.sol";

contract DeployScriptHappyPathTest is Test {
    uint256 private constant DEPLOYER_KEY = 0xD3D10E;
    uint256 private constant AGGREGATOR_KEY = 0xA66E6A70;
    uint256 private constant DEPLOY_CHAIN_ID = 4_242_424_242;
    uint256 private constant BOOTSTRAP_AMOUNT = 1000 ether;

    address private deployer;
    address private aggregator;
    address private alice = address(0xA11CE);
    address private bob = address(0xB0B);
    address private carol = address(0xCA201);
    address private dave = address(0xDA7E);

    function testDeployScriptHappyPathStakeThroughDistribute() public {
        deployer = vm.addr(DEPLOYER_KEY);
        aggregator = vm.addr(AGGREGATOR_KEY);

        string memory deploymentPath = string.concat("deployments/", vm.toString(DEPLOY_CHAIN_ID), ".json");
        if (vm.exists(deploymentPath)) {
            vm.removeFile(deploymentPath);
        }

        vm.chainId(DEPLOY_CHAIN_ID);
        vm.setEnv("DEPLOYER_PRIVATE_KEY", vm.toString(DEPLOYER_KEY));
        vm.setEnv("AGGREGATOR_ADDRESS", vm.toString(aggregator));
        vm.setEnv(
            "BOOTSTRAP_RECIPIENTS",
            string.concat(vm.toString(alice), ",", vm.toString(bob), ",", vm.toString(carol), ",", vm.toString(dave))
        );
        vm.setEnv("BOOTSTRAP_AMOUNT", vm.toString(BOOTSTRAP_AMOUNT));

        new Deploy().run();

        string memory deployment = vm.readFile(deploymentPath);
        FLT flt = FLT(vm.parseJsonAddress(deployment, ".FLT"));
        GVT gvt = GVT(vm.parseJsonAddress(deployment, ".GVT"));
        ModelRegistry modelRegistry = ModelRegistry(vm.parseJsonAddress(deployment, ".ModelRegistry"));
        StakingPool stakingPool = StakingPool(vm.parseJsonAddress(deployment, ".StakingPool"));
        VerificationOracle verificationOracle =
            VerificationOracle(vm.parseJsonAddress(deployment, ".VerificationOracle"));
        RewardDistributor rewardDistributor =
            RewardDistributor(payable(vm.parseJsonAddress(deployment, ".RewardDistributor")));
        vm.deal(address(rewardDistributor), 1_000 ether);

        assertTrue(flt.hasRole(flt.MINTER_ROLE(), address(rewardDistributor)));
        assertFalse(flt.hasRole(flt.MINTER_ROLE(), deployer));
        assertTrue(verificationOracle.hasRole(verificationOracle.AGGREGATOR_ROLE(), aggregator));
        assertTrue(stakingPool.hasRole(stakingPool.ORACLE_ROLE(), address(verificationOracle)));
        assertTrue(stakingPool.hasRole(stakingPool.SLASH_DRAIN_ROLE(), address(rewardDistributor)));
        assertEq(gvt.totalSupply(), 0);
        assertEq(modelRegistry.nextModelId(), 0);

        address[] memory participants = _participants();
        uint256[] memory sizes = _sizes();
        for (uint256 i = 0; i < participants.length; i++) {
            assertEq(flt.balanceOf(participants[i]), BOOTSTRAP_AMOUNT);
            vm.deal(participants[i], 100 ether);
            vm.prank(participants[i]);
            stakingPool.stake{value: 100 ether}();
        }

        string memory architecture = "ResNet18";
        uint256 modelId = modelRegistry.registerModel(architecture, "accuracy");
        assertEq(modelId, 0);
        modelRegistry.setAggregator(modelId, aggregator);

        for (uint256 i = 0; i < participants.length; i++) {
            vm.prank(participants[i]);
            verificationOracle.commitPoT(modelId, 1, keccak256(abi.encode("client_log_", participants[i])));
            vm.prank(aggregator);
            verificationOracle.confirmValid(modelId, 1, participants[i]);
        }

        bytes memory signature = _signRound(modelId, 1, "QmDeployScriptCID", participants, sizes);
        vm.prank(aggregator);
        modelRegistry.commitRound(modelId, "QmDeployScriptCID", participants, sizes, signature);

        rewardDistributor.distribute(modelId, 1);

        assertEq(alice.balance, 20 ether);
        assertEq(bob.balance, 40 ether);
        assertEq(carol.balance, 30 ether);
        assertEq(dave.balance, 10 ether);
        assertEq(rewardDistributor.distributed(modelId, 1), true);
        assertEq(stakingPool.slashPoolByRound(modelId, 1), 0);

        vm.removeFile(deploymentPath);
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
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(AGGREGATOR_KEY, digest);
        signature = abi.encodePacked(r, s, v);
    }
}
