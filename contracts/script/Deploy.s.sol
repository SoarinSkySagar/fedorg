// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script} from "forge-std/Script.sol";

import {ModelRegistry} from "../src/ModelRegistry.sol";
import {RewardDistributor} from "../src/RewardDistributor.sol";
import {StakingPool} from "../src/StakingPool.sol";
import {VerificationOracle} from "../src/VerificationOracle.sol";
import {FLT} from "../src/tokens/FLT.sol";
import {GVT} from "../src/tokens/GVT.sol";

/// @title Phase 2 Deployment Script
/// @notice Deploys the core protocol stack and writes `deployments/<chainId>.json`.
/// @dev Reads DEPLOYER_PRIVATE_KEY and AGGREGATOR_ADDRESS from the environment. Optional
/// BOOTSTRAP_RECIPIENTS and BOOTSTRAP_AMOUNT mint initial FLT for local/testnet participation.
contract Deploy is Script {
    /// @notice Deploys FLT, GVT, ModelRegistry, StakingPool, VerificationOracle, and RewardDistributor.
    function run() external {
        uint256 deployerPrivateKey = vm.envOr("DEPLOYER_PRIVATE_KEY", uint256(0));
        address deployer =
            deployerPrivateKey == 0 ? vm.envOr("DEPLOYER_ADDRESS", msg.sender) : vm.addr(deployerPrivateKey);
        address aggregator = vm.envOr("AGGREGATOR_ADDRESS", msg.sender);
        require(aggregator != address(0), "AGGREGATOR_ADDRESS is zero");
        address[] memory bootstrapRecipients = vm.envOr("BOOTSTRAP_RECIPIENTS", ",", new address[](0));
        uint256 bootstrapAmount = vm.envOr("BOOTSTRAP_AMOUNT", uint256(0));
        uint256 deploymentBlock = block.number + 1;

        if (deployerPrivateKey == 0) {
            vm.startBroadcast();
        } else {
            vm.startBroadcast(deployerPrivateKey);
        }

        FLT flt = new FLT(deployer);
        GVT gvt = new GVT(deployer);
        ModelRegistry modelRegistry = new ModelRegistry(deployer);
        StakingPool stakingPool = new StakingPool();
        VerificationOracle verificationOracle = new VerificationOracle(stakingPool);
        RewardDistributor rewardDistributor = new RewardDistributor(modelRegistry, verificationOracle, stakingPool);

        flt.grantRole(flt.MINTER_ROLE(), address(rewardDistributor));
        if (bootstrapRecipients.length > 0) {
            require(bootstrapAmount > 0, "BOOTSTRAP_AMOUNT is zero");
            flt.grantRole(flt.MINTER_ROLE(), deployer);
            for (uint256 i = 0; i < bootstrapRecipients.length; i++) {
                require(bootstrapRecipients[i] != address(0), "bootstrap recipient is zero");
                flt.mint(bootstrapRecipients[i], bootstrapAmount);
            }
            flt.revokeRole(flt.MINTER_ROLE(), deployer);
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
        json = vm.serializeUint(object, "bootstrapAmount", bootstrapAmount);
        json = vm.serializeAddress(object, "FLT", address(flt));
        json = vm.serializeAddress(object, "GVT", address(gvt));
        json = vm.serializeAddress(object, "ModelRegistry", address(modelRegistry));
        json = vm.serializeAddress(object, "StakingPool", address(stakingPool));
        json = vm.serializeAddress(object, "VerificationOracle", address(verificationOracle));
        json = vm.serializeAddress(object, "RewardDistributor", address(rewardDistributor));

        vm.writeJson(json, string.concat("deployments/", vm.toString(block.chainid), ".json"));
    }
}
