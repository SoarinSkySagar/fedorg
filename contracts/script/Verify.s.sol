// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script} from "forge-std/Script.sol";
import {stdJson} from "forge-std/StdJson.sol";

/// @title Phase 2 Verification Helper
/// @notice Runs `forge verify-contract` for each deployed Phase 2 contract using a deployment JSON file.
/// @dev Run with `forge script script/Verify.s.sol --ffi`. The JSON defaults to `deployments/<chainId>.json`;
/// set DEPLOYMENT_JSON to override it. BASESCAN_API_KEY must be set for Base Sepolia verification.
contract Verify is Script {
    using stdJson for string;

    /// @notice Verifies all Phase 2 contracts from the deployment JSON.
    function run() external {
        string memory path =
            vm.envOr("DEPLOYMENT_JSON", string.concat("deployments/", vm.toString(block.chainid), ".json"));
        string memory json = vm.readFile(path);
        string memory apiKey = vm.envString("BASESCAN_API_KEY");

        address deployer = json.readAddress(".deployer");
        address flt = json.readAddress(".FLT");
        address gvt = json.readAddress(".GVT");
        address modelRegistry = json.readAddress(".ModelRegistry");
        address stakingPool = json.readAddress(".StakingPool");
        address verificationOracle = json.readAddress(".VerificationOracle");
        address rewardDistributor = json.readAddress(".RewardDistributor");

        _verify(flt, "src/tokens/FLT.sol:FLT", abi.encode(deployer), apiKey);
        _verify(gvt, "src/tokens/GVT.sol:GVT", abi.encode(deployer), apiKey);
        _verify(modelRegistry, "src/ModelRegistry.sol:ModelRegistry", abi.encode(deployer), apiKey);
        _verify(stakingPool, "src/StakingPool.sol:StakingPool", abi.encode(flt), apiKey);
        _verify(verificationOracle, "src/VerificationOracle.sol:VerificationOracle", abi.encode(stakingPool), apiKey);
        _verify(
            rewardDistributor,
            "src/RewardDistributor.sol:RewardDistributor",
            abi.encode(flt, modelRegistry, verificationOracle, stakingPool),
            apiKey
        );
    }

    function _verify(address target, string memory contractName, bytes memory constructorArgs, string memory apiKey)
        private
    {
        string[] memory command = new string[](10);
        command[0] = "forge";
        command[1] = "verify-contract";
        command[2] = vm.toString(target);
        command[3] = contractName;
        command[4] = "--chain-id";
        command[5] = vm.toString(block.chainid);
        command[6] = "--etherscan-api-key";
        command[7] = apiKey;
        command[8] = "--constructor-args";
        command[9] = vm.toString(constructorArgs);

        vm.ffi(command);
    }
}
