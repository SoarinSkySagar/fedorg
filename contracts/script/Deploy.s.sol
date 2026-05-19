// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script} from "forge-std/Script.sol";

import {ModelRegistry} from "../src/ModelRegistry.sol";
import {RewardDistributor} from "../src/RewardDistributor.sol";
import {StakingPool} from "../src/StakingPool.sol";
import {VerificationOracle} from "../src/VerificationOracle.sol";

/// @title Phase 2 Deployment Script
/// @notice Deploys the core protocol stack and writes `deployments/<chainId>.json`.
/// @dev Reads DEPLOYER_PRIVATE_KEY and AGGREGATOR_ADDRESS from the environment.
contract Deploy is Script {
    /// @notice Deploys ModelRegistry, StakingPool, VerificationOracle, and RewardDistributor.
    function run() external {
        uint256 deployerPrivateKey = vm.envOr("DEPLOYER_PRIVATE_KEY", uint256(0));
        address deployer =
            deployerPrivateKey == 0 ? vm.envOr("DEPLOYER_ADDRESS", msg.sender) : vm.addr(deployerPrivateKey);
        address aggregator = vm.envAddress("AGGREGATOR_ADDRESS");
        require(aggregator != address(0), "AGGREGATOR_ADDRESS is zero");
        uint256 rewardSeedAmount = vm.envOr("REWARD_SEED_AMOUNT", uint256(100 ether));
        uint256 deploymentBlock = block.number + 1;

        if (deployerPrivateKey == 0) {
            vm.startBroadcast();
        } else {
            vm.startBroadcast(deployerPrivateKey);
        }

        ModelRegistry modelRegistry = new ModelRegistry(deployer);
        StakingPool stakingPool = new StakingPool();
        VerificationOracle verificationOracle = new VerificationOracle(stakingPool);
        RewardDistributor rewardDistributor = new RewardDistributor(modelRegistry, verificationOracle, stakingPool);

        if (rewardSeedAmount > 0) {
            (bool funded,) = address(rewardDistributor).call{value: rewardSeedAmount}("");
            require(funded, "reward seed failed");
        }
        stakingPool.grantRole(stakingPool.ORACLE_ROLE(), address(verificationOracle));
        stakingPool.grantRole(stakingPool.SLASH_DRAIN_ROLE(), address(rewardDistributor));
        verificationOracle.grantRole(verificationOracle.AGGREGATOR_ROLE(), aggregator);

        vm.stopBroadcast();

        string memory object = "deployment";
        string memory json = vm.serializeUint(object, "chainId", block.chainid);
        json = vm.serializeString(object, "network", block.chainid == 84532 ? "baseSepolia" : "local");
        json = vm.serializeUint(object, "deploymentBlock", deploymentBlock);
        json = vm.serializeAddress(object, "deployer", deployer);
        json = vm.serializeAddress(object, "aggregator", aggregator);
        json = vm.serializeUint(object, "rewardSeedAmount", rewardSeedAmount);
        json = vm.serializeAddress(object, "ModelRegistry", address(modelRegistry));
        json = vm.serializeAddress(object, "StakingPool", address(stakingPool));
        json = vm.serializeAddress(object, "VerificationOracle", address(verificationOracle));
        json = vm.serializeAddress(object, "RewardDistributor", address(rewardDistributor));

        vm.writeJson(json, string.concat("deployments/", vm.toString(block.chainid), ".json"));
    }
}
