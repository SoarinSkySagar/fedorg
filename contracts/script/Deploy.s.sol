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
/// @dev Reads DEPLOYER_PRIVATE_KEY from the environment. AGGREGATOR_ROLE is intentionally granted
/// to address(0); the deployer must later grant the real aggregator address with `cast` once known.
contract Deploy is Script {
    /// @notice Deploys FLT, GVT, ModelRegistry, StakingPool, VerificationOracle, and RewardDistributor.
    function run() external {
        uint256 deployerPrivateKey = vm.envUint("DEPLOYER_PRIVATE_KEY");
        address deployer = vm.addr(deployerPrivateKey);
        uint256 deploymentBlock = block.number + 1;

        vm.startBroadcast(deployerPrivateKey);

        FLT flt = new FLT(deployer);
        GVT gvt = new GVT(deployer);
        ModelRegistry modelRegistry = new ModelRegistry(deployer);
        StakingPool stakingPool = new StakingPool(flt);
        VerificationOracle verificationOracle = new VerificationOracle(stakingPool);
        RewardDistributor rewardDistributor = new RewardDistributor(flt, modelRegistry, verificationOracle, stakingPool);

        flt.grantRole(flt.MINTER_ROLE(), address(rewardDistributor));
        stakingPool.grantRole(stakingPool.ORACLE_ROLE(), address(verificationOracle));
        stakingPool.grantRole(stakingPool.SLASH_DRAIN_ROLE(), address(rewardDistributor));
        verificationOracle.grantRole(verificationOracle.AGGREGATOR_ROLE(), address(0));

        vm.stopBroadcast();

        string memory object = "deployment";
        string memory json = vm.serializeUint(object, "chainId", block.chainid);
        json = vm.serializeUint(object, "deploymentBlock", deploymentBlock);
        json = vm.serializeAddress(object, "deployer", deployer);
        json = vm.serializeAddress(object, "FLT", address(flt));
        json = vm.serializeAddress(object, "GVT", address(gvt));
        json = vm.serializeAddress(object, "ModelRegistry", address(modelRegistry));
        json = vm.serializeAddress(object, "StakingPool", address(stakingPool));
        json = vm.serializeAddress(object, "VerificationOracle", address(verificationOracle));
        json = vm.serializeAddress(object, "RewardDistributor", address(rewardDistributor));

        vm.writeJson(json, string.concat("deployments/", vm.toString(block.chainid), ".json"));
    }
}
