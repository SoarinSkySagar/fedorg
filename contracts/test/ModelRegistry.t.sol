// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";

import {ModelRegistry} from "../src/ModelRegistry.sol";

contract ModelRegistryTest is Test {
    ModelRegistry private registry;

    address private admin = address(0xA11CE);
    address private owner = address(0xB0B);
    address private nonOwner = address(0xCAFE);
    uint256 private aggregatorKey = 0xA66E6A70;
    uint256 private wrongKey = 0xBAD51A6;
    address private aggregator;

    bytes32 private constant ARCHITECTURE_HASH = 0x552760e5d5595c93eeef94a25c2ead0daa2e5062686409d37e8f5046be0208d7;
    string private constant METRIC_KIND = "accuracy";
    string private constant CID = "QmRoundCID";

    function setUp() public {
        registry = new ModelRegistry(admin);
        aggregator = vm.addr(aggregatorKey);
        vm.warp(1);
    }

    function test_registerModel_success_incrementsNextModelId() public {
        vm.expectEmit(true, true, false, true, address(registry));
        emit ModelRegistry.NewModelRegistered(0, owner, ARCHITECTURE_HASH, METRIC_KIND);

        vm.prank(owner);
        uint256 modelId = registry.registerModel(ARCHITECTURE_HASH, METRIC_KIND);

        assertEq(modelId, 0);
        assertEq(registry.nextModelId(), 1);

        (
            address storedOwner,
            bytes32 storedArchitectureHash,
            string memory metricKind,
            uint256 currentRound,
            bool active,
        ) = registry.models(modelId);
        assertEq(storedOwner, owner);
        assertEq(storedArchitectureHash, ARCHITECTURE_HASH);
        assertEq(metricKind, METRIC_KIND);
        assertEq(currentRound, 0);
        assertTrue(active);
    }

    function test_setAggregator_byOwner_succeeds() public {
        uint256 modelId = _registerModel();

        vm.expectEmit(true, true, true, true, address(registry));
        emit ModelRegistry.AggregatorSet(modelId, address(0), aggregator);

        vm.prank(owner);
        registry.setAggregator(modelId, aggregator);

        (,,,,, address storedAggregator) = registry.models(modelId);
        assertEq(storedAggregator, aggregator);
    }

    function test_setAggregator_byNonOwner_reverts() public {
        uint256 modelId = _registerModel();

        vm.expectRevert(abi.encodeWithSelector(ModelRegistry.Unauthorized.selector, nonOwner));
        vm.prank(nonOwner);
        registry.setAggregator(modelId, aggregator);
    }

    function test_commitRound_withWrongSigner_reverts() public {
        uint256 modelId = _registerModelWithAggregator();
        address[] memory participants = _participants();
        uint256[] memory datasetSizes = _datasetSizes();
        bytes memory signature = _signRound(wrongKey, modelId, 1, CID, participants, datasetSizes);

        vm.expectRevert();
        vm.prank(aggregator);
        registry.commitRound(modelId, CID, participants, datasetSizes, signature);
    }

    function test_commitRound_byNonAggregator_reverts() public {
        uint256 modelId = _registerModelWithAggregator();
        address[] memory participants = _participants();
        uint256[] memory datasetSizes = _datasetSizes();
        bytes memory signature = _signRound(aggregatorKey, modelId, 1, CID, participants, datasetSizes);

        vm.expectRevert(abi.encodeWithSelector(ModelRegistry.Unauthorized.selector, nonOwner));
        vm.prank(nonOwner);
        registry.commitRound(modelId, CID, participants, datasetSizes, signature);
    }

    function test_commitRound_withMismatchedArrayLengths_revertsWithCustomError() public {
        uint256 modelId = _registerModelWithAggregator();
        address[] memory participants = _participants();
        uint256[] memory datasetSizes = new uint256[](1);
        datasetSizes[0] = 100;
        bytes memory signature = _signRound(aggregatorKey, modelId, 1, CID, participants, datasetSizes);

        vm.expectRevert(abi.encodeWithSelector(ModelRegistry.LengthMismatch.selector, 2, 1));
        vm.prank(aggregator);
        registry.commitRound(modelId, CID, participants, datasetSizes, signature);
    }

    function test_commitRound_whenModelDeactivated_reverts() public {
        uint256 modelId = _registerModelWithAggregator();
        address[] memory participants = _participants();
        uint256[] memory datasetSizes = _datasetSizes();
        bytes memory signature = _signRound(aggregatorKey, modelId, 1, CID, participants, datasetSizes);

        vm.prank(owner);
        registry.deactivateModel(modelId);

        vm.expectRevert(abi.encodeWithSelector(ModelRegistry.ModelInactive.selector, modelId));
        vm.prank(aggregator);
        registry.commitRound(modelId, CID, participants, datasetSizes, signature);
    }

    function test_deactivateModel_byOwner_succeeds() public {
        uint256 modelId = _registerModel();

        vm.expectEmit(true, false, false, true, address(registry));
        emit ModelRegistry.ModelDeactivated(modelId);

        vm.prank(owner);
        registry.deactivateModel(modelId);

        (,,,, bool active,) = registry.models(modelId);
        assertFalse(active);
    }

    function test_deactivateModel_byNonOwner_reverts() public {
        uint256 modelId = _registerModel();

        vm.expectRevert(abi.encodeWithSelector(ModelRegistry.Unauthorized.selector, nonOwner));
        vm.prank(nonOwner);
        registry.deactivateModel(modelId);
    }

    /// forge-config: default.fuzz.runs = 1000
    function testFuzz_registerModel_withArbitraryHashAndMetric_storesFields(
        bytes32 architectureHash,
        string calldata metricKind,
        address registrant
    ) public {
        vm.assume(registrant != address(0));

        vm.prank(registrant);
        uint256 modelId = registry.registerModel(architectureHash, metricKind);

        (address storedOwner, bytes32 storedArchitectureHash, string memory storedMetricKind,, bool active,) =
            registry.models(modelId);
        assertEq(storedOwner, registrant);
        assertEq(storedArchitectureHash, architectureHash);
        assertEq(storedMetricKind, metricKind);
        assertTrue(active);
    }

    /// forge-config: default.fuzz.runs = 1000
    function testFuzz_commitRound_withMatchingArrays_storesRound(
        string calldata cid,
        address participantA,
        address participantB,
        uint96 sizeA,
        uint96 sizeB
    ) public {
        string memory roundCid = bytes(cid).length == 0 ? "QmRoundCID" : cid;
        address[] memory participants = new address[](2);
        participants[0] = participantA;
        participants[1] = participantB;
        uint256[] memory datasetSizes = new uint256[](2);
        datasetSizes[0] = sizeA;
        datasetSizes[1] = sizeB;

        uint256 modelId = _registerModelWithAggregator();
        bytes memory signature = _signRound(aggregatorKey, modelId, 1, roundCid, participants, datasetSizes);

        vm.prank(aggregator);
        registry.commitRound(modelId, roundCid, participants, datasetSizes, signature);

        (,,, uint256 timestamp,) = registry.rounds(modelId, 1);
        (,,, uint256 currentRound,,) = registry.models(modelId);
        assertEq(currentRound, 1);
        assertGt(timestamp, 0);
    }

    /// forge-config: default.fuzz.runs = 1000
    function testFuzz_roundTimestampInvariant_holdsForCommittedRounds(uint8 commits) public {
        uint256 modelId = _registerModelWithAggregator();
        uint256 commitCount = bound(commits, 1, 12);
        address[] memory participants = _participants();
        uint256[] memory datasetSizes = _datasetSizes();

        for (uint256 roundId = 1; roundId <= commitCount; roundId++) {
            string memory cid = string.concat("QmRound", vm.toString(roundId));
            bytes memory signature = _signRound(aggregatorKey, modelId, roundId, cid, participants, datasetSizes);

            vm.prank(aggregator);
            registry.commitRound(modelId, cid, participants, datasetSizes, signature);
        }

        (,,, uint256 currentRound,,) = registry.models(modelId);
        for (uint256 roundId = 0; roundId <= commitCount + 1; roundId++) {
            (,,, uint256 timestamp,) = registry.rounds(modelId, roundId);
            bool expectedCommitted = roundId > 0 && roundId <= currentRound;
            assertEq(timestamp != 0, expectedCommitted);
        }
    }

    function _registerModel() private returns (uint256 modelId) {
        vm.prank(owner);
        modelId = registry.registerModel(ARCHITECTURE_HASH, METRIC_KIND);
    }

    function _registerModelWithAggregator() private returns (uint256 modelId) {
        modelId = _registerModel();
        vm.prank(owner);
        registry.setAggregator(modelId, aggregator);
    }

    function _participants() private pure returns (address[] memory participants) {
        participants = new address[](2);
        participants[0] = address(0x1);
        participants[1] = address(0x2);
    }

    function _datasetSizes() private pure returns (uint256[] memory datasetSizes) {
        datasetSizes = new uint256[](2);
        datasetSizes[0] = 100;
        datasetSizes[1] = 300;
    }

    function _signRound(
        uint256 privateKey,
        uint256 modelId,
        uint256 roundId,
        string memory cid,
        address[] memory participants,
        uint256[] memory datasetSizes
    ) private view returns (bytes memory signature) {
        bytes32 digest = keccak256(abi.encode(modelId, roundId, cid, participants, datasetSizes, block.chainid));
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(privateKey, digest);
        signature = abi.encodePacked(r, s, v);
    }
}
