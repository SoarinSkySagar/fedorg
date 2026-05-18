// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @title Model Registry
/// @notice Canonical registry for federated learning models and committed training rounds.
contract ModelRegistry is AccessControl, ReentrancyGuard {
    struct Model {
        address owner;
        bytes32 architectureHash;
        string metricKind;
        uint256 currentRound;
        bool active;
        address aggregator;
    }

    struct Round {
        string cid;
        address[] participants;
        uint256[] datasetSizes;
        uint256 timestamp;
        bytes aggregatorSignature;
    }

    uint256 public nextModelId = 1;
    mapping(uint256 modelId => Model model) public models;
    mapping(uint256 modelId => mapping(uint256 roundId => Round round)) private _rounds;

    event NewModelRegistered(
        uint256 indexed modelId, address indexed owner, bytes32 architectureHash, string metricKind
    );
    event AggregatorSet(uint256 indexed modelId, address indexed previousAggregator, address indexed newAggregator);
    event RoundCommitted(
        uint256 indexed modelId, uint256 indexed roundId, string cid, address[] participants, uint256[] datasetSizes
    );
    event ModelDeactivated(uint256 indexed modelId);

    error Unauthorized(address caller);
    error ModelNotFound(uint256 modelId);
    error ModelInactive(uint256 modelId);
    error LengthMismatch(uint256 participantsLength, uint256 datasetSizesLength);
    error InvalidSignature(address recovered, address expected);
    error AggregatorNotSet(uint256 modelId);
    error ZeroAddress();

    /// @notice Deploys the registry and assigns the default admin role.
    /// @param admin Account that can administer registry roles.
    constructor(address admin) {
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
    }

    /// @notice Registers a new federated learning model.
    /// @dev `metricKind` is documented as "accuracy", "auc", or "f1", but the contract does not validate the enum.
    /// @param architectureHash SHA-256 hash of the model architecture description JSON or IPFS CID payload.
    /// @param metricKind Metric the owner uses to evaluate rounds.
    /// @return modelId The newly assigned model id.
    function registerModel(bytes32 architectureHash, string calldata metricKind) external returns (uint256 modelId) {
        modelId = _registerModel(msg.sender, architectureHash, metricKind);
    }

    /// @notice Registers a model from a plaintext architecture label by hashing it with SHA-256.
    /// @dev Prefer the bytes32 overload for production. `metricKind` is not validated on-chain.
    /// @param architectureDescription Architecture description or label to hash.
    /// @param metricKind Metric the owner uses to evaluate rounds.
    /// @return modelId The newly assigned model id.
    function registerModel(string calldata architectureDescription, string calldata metricKind)
        external
        returns (uint256 modelId)
    {
        return _registerModel(msg.sender, sha256(bytes(architectureDescription)), metricKind);
    }

    /// @notice Sets the aggregator authorized to commit rounds for a model.
    /// @param modelId Model whose aggregator should change.
    /// @param aggregator New aggregator address.
    function setAggregator(uint256 modelId, address aggregator) external {
        if (aggregator == address(0)) revert ZeroAddress();

        Model storage model = _existingModel(modelId);
        _requireOwner(model, msg.sender);

        address previousAggregator = model.aggregator;
        model.aggregator = aggregator;

        emit AggregatorSet(modelId, previousAggregator, aggregator);
    }

    /// @notice Commits the next completed round for a model.
    /// @param modelId Model receiving the new round.
    /// @param newCID IPFS CID for the aggregated model artifact.
    /// @param participants Round participants, parallel with `datasetSizes`.
    /// @param datasetSizes Dataset sizes for each participant, parallel with `participants`.
    /// @param signature Aggregator signature over model id, next round id, CID, participants, dataset sizes, and chain id.
    function commitRound(
        uint256 modelId,
        string calldata newCID,
        address[] calldata participants,
        uint256[] calldata datasetSizes,
        bytes calldata signature
    ) external nonReentrant {
        if (participants.length != datasetSizes.length) {
            revert LengthMismatch(participants.length, datasetSizes.length);
        }

        Model storage model = _existingModel(modelId);
        uint256 roundId = _validatedRoundId(modelId, model, newCID, participants, datasetSizes, signature);
        model.currentRound = roundId;

        _storeRound(modelId, roundId, newCID, participants, datasetSizes, signature);
        emit RoundCommitted(modelId, roundId, newCID, participants, datasetSizes);
    }

    function _validatedRoundId(
        uint256 modelId,
        Model storage model,
        string calldata newCID,
        address[] calldata participants,
        uint256[] calldata datasetSizes,
        bytes calldata signature
    ) private view returns (uint256 roundId) {
        if (!model.active) revert ModelInactive(modelId);
        if (model.aggregator == address(0)) revert AggregatorNotSet(modelId);
        if (msg.sender != model.aggregator) revert Unauthorized(msg.sender);

        roundId = model.currentRound + 1;
        bytes32 digest = keccak256(abi.encode(modelId, roundId, newCID, participants, datasetSizes, block.chainid));
        _requireValidSignature(digest, signature, model.aggregator);
    }

    function _requireValidSignature(bytes32 digest, bytes calldata signature, address expectedSigner) private pure {
        (address recovered, ECDSA.RecoverError recoverError,) = ECDSA.tryRecover(digest, signature);
        if (recoverError != ECDSA.RecoverError.NoError || recovered != expectedSigner) {
            revert InvalidSignature(recovered, expectedSigner);
        }
    }

    function _storeRound(
        uint256 modelId,
        uint256 roundId,
        string calldata newCID,
        address[] calldata participants,
        uint256[] calldata datasetSizes,
        bytes calldata signature
    ) private {
        Round storage round = _rounds[modelId][roundId];
        round.cid = newCID;
        round.participants = participants;
        round.datasetSizes = datasetSizes;
        round.timestamp = block.timestamp;
        round.aggregatorSignature = signature;
    }

    /// @notice Deactivates a model so future rounds cannot be committed.
    /// @param modelId Model to deactivate.
    function deactivateModel(uint256 modelId) external {
        Model storage model = _existingModel(modelId);
        _requireOwner(model, msg.sender);
        model.active = false;
        emit ModelDeactivated(modelId);
    }

    /// @notice Reads a committed round, including dynamic participant arrays.
    /// @param modelId Model id.
    /// @param roundId Round id.
    /// @return cid IPFS CID for the round artifact.
    /// @return participants Round participants.
    /// @return datasetSizes Dataset sizes parallel to participants.
    /// @return timestamp Commit timestamp.
    /// @return aggregatorSignature Aggregator signature stored with the round.
    function rounds(uint256 modelId, uint256 roundId)
        external
        view
        returns (
            string memory cid,
            address[] memory participants,
            uint256[] memory datasetSizes,
            uint256 timestamp,
            bytes memory aggregatorSignature
        )
    {
        Round storage round = _rounds[modelId][roundId];
        return (round.cid, round.participants, round.datasetSizes, round.timestamp, round.aggregatorSignature);
    }

    function _existingModel(uint256 modelId) private view returns (Model storage model) {
        model = models[modelId];
        if (model.owner == address(0)) revert ModelNotFound(modelId);
    }

    function _registerModel(address owner, bytes32 architectureHash, string calldata metricKind)
        private
        returns (uint256 modelId)
    {
        modelId = nextModelId++;

        models[modelId] = Model({
            owner: owner,
            architectureHash: architectureHash,
            metricKind: metricKind,
            currentRound: 0,
            active: true,
            aggregator: address(0)
        });

        emit NewModelRegistered(modelId, owner, architectureHash, metricKind);
    }

    function _requireOwner(Model storage model, address caller) private view {
        if (caller != model.owner) revert Unauthorized(caller);
    }
}
