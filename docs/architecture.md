# Architecture

This document defines the target architecture for the on-chain federated learning system. It is written as the integration contract between smart contracts, the Flower aggregation server, hospital clients, the indexer, and the frontend.

## 1. System Boundary

The system has five runtime layers:

1. Hospital client daemon: trains locally, stakes FLT, commits PoT hashes, and submits model updates.
2. Aggregation server: runs Flower, verifies PoT submissions, aggregates updates, uploads artifacts to IPFS, and writes round summaries on-chain.
3. Smart contracts: hold the protocol source of truth for models, rounds, stakes, PoT status, slashing, and rewards.
4. Indexer: consumes contract events and materializes query-friendly state for dashboards and audits.
5. Frontend: presents account, model, round, participation, and reward state to users.

Base Sepolia is the only public chain target. Local Anvil is for deterministic development and CI.

## 2. Smart Contract Responsibilities

### 2.1 `FLT`

`FLT` is the ERC-20 used for staking and rewards.

State owned:

- ERC-20 balances, allowances, and total supply.
- `MINTER_ROLE` assignments.

Writers:

- Participants transfer and approve FLT through standard ERC-20 functions.
- `RewardDistributor` mints reward FLT.
- Bootstrap tooling may mint or distribute initial FLT only during the controlled testnet bootstrap process.

Invariants:

- After bootstrap handoff, `RewardDistributor` is the only production minter.
- No test-only mint helper is used by integration tests that claim deployability.
- Contract deployment starts with zero supply unless the bootstrap process is explicitly encoded and documented.

### 2.2 `GVT`

`GVT` is reserved for future governance.

State owned:

- ERC-20 balances, allowances, and total supply.
- `MINTER_ROLE` assignments.

Current invariant:

- No Phase 2 runtime flow depends on `GVT`.

### 2.3 `ModelRegistry`

`ModelRegistry` is the canonical registry for models and committed aggregation rounds.

State owned:

- `models[modelId]`: owner, architecture hash, metric kind, current round, active flag, aggregator address.
- `rounds[modelId][roundId]`: CID, participants, dataset sizes, commit timestamp, aggregator signature.

Writers:

- Any account registers a model.
- Only the model owner sets the model aggregator.
- Only the model aggregator commits a round.
- Only the model owner deactivates a model.

Readers:

- `RewardDistributor` reads round participants and dataset sizes.
- Server reads model metadata and current round before signing commits.
- Indexer consumes model and round events.
- Frontend reads indexed model and round state.

Invariants:

- `roundId` is per-model and equals previous `currentRound + 1`.
- `participants.length == datasetSizes.length`.
- `commitRound` verifies a direct signature over the exact payload defined in `docs/pot-protocol.md`.
- The recovered signer equals the model's configured aggregator.
- `block.chainid` is included in the signed payload.

### 2.4 `StakingPool`

`StakingPool` holds FLT stake and slash accounting.

State owned:

- `stakes[client]`: client stake balance.
- `lockedUntilBlock[client]`: client-level withdrawal lock.
- `slashPoolByRound[modelId][roundId]`: slashed FLT attributable to one model-round.
- Protocol parameters such as `minStake`.

Writers:

- Clients call `stake` and `withdraw`.
- `VerificationOracle` calls `slash` and `lockUntil`.
- `RewardDistributor` drains slash pools for distribution.
- Admin updates staking parameters.

Readers:

- `VerificationOracle` checks stake before accepting a commitment.
- `RewardDistributor` drains per-round slash pools.
- Client daemon checks current stake.
- Indexer and frontend display stake and slashing history.

Invariants:

- A client cannot withdraw while `block.number <= lockedUntilBlock[client]`.
- Locks can extend but never shorten.
- Slashing decreases `stakes[client]` and increases only the matching `(modelId, roundId)` slash pool.
- Slash pool drains are one-time per `(modelId, roundId)`.

### 2.5 `VerificationOracle`

`VerificationOracle` stores PoT commitments and verification decisions.

State owned:

- `potHash[modelId][roundId][client]`.
- `participationStatus[modelId][roundId][client]`.
- Rejection reason, if retained on-chain.
- Protocol parameters such as `slashAmount` and lock durations.
- `AGGREGATOR_ROLE` assignments.

Writers:

- Clients commit PoT hashes.
- Aggregator confirms valid commitments.
- Aggregator reports invalid commitments.
- Admin updates oracle parameters and aggregator role assignments.

Readers:

- `RewardDistributor` reads participation status.
- Server reads commitments before verifying.
- Indexer consumes PoT events.
- Frontend displays participation status.

Invariants:

- Status is keyed by `(modelId, roundId, client)`.
- `None -> Committed -> Confirmed` and `None -> Committed -> Rejected` are the only valid paths.
- `Confirmed` and `Rejected` are terminal.
- `commitPoT` locks stake immediately.
- `reportInvalid` cannot slash the same participation twice.

### 2.6 `RewardDistributor`

`RewardDistributor` computes and mints rewards for committed rounds.

State owned:

- `distributed[modelId][roundId]`.
- `roundReward`.

Writers:

- Anyone may call `distribute(modelId, roundId)` after the round is committed and at least one participant is confirmed.
- Admin updates reward parameters.

Readers:

- Reads `ModelRegistry.rounds(modelId, roundId)`.
- Reads `VerificationOracle.participationStatus(modelId, roundId, client)`.
- Drains `StakingPool.slashPoolByRound(modelId, roundId)`.

Invariants:

- A round can be distributed once.
- Only confirmed participants receive rewards.
- Base reward plus matching slash pool is distributed among confirmed participants pro rata by dataset size.
- Unverified, rejected, or zero-dataset-size participants do not receive rewards.
- Reward events match the recipients and amounts actually minted.

## 3. Off-Chain Component Responsibilities

### 3.1 Hospital Client

The client daemon is responsible for:

- Checking that the account has at least `minStake` before participating.
- Running local training without exporting raw patient data.
- Recording the training log with `TrainingLogger`.
- Computing `potHash = SHA-256(canonical_json(log) || nonce)`.
- Calling `VerificationOracle.commitPoT(modelId, roundId, potHash)`.
- Waiting for commit transaction confirmation before returning model parameters.
- Returning model parameters, dataset size, account address, canonical log, nonce, PoT hash, and PoT transaction hash to the aggregation server.

The client never signs round commits and never confirms its own PoT status.

### 3.2 Aggregation Server

The server is responsible for:

- Starting and tracking Flower rounds.
- Reading contract addresses from the deployment JSON.
- Reading current model round state before signing any round commit.
- Verifying that each client has a matching on-chain PoT commitment.
- Recomputing the PoT hash from the submitted log and nonce.
- Running the statistical PoT checks.
- Calling `confirmValid` or `reportInvalid` for each committed participant.
- Aggregating only accepted updates.
- Uploading the global model artifact to IPFS.
- Signing the exact `commitRound` payload defined in `docs/pot-protocol.md`.
- Calling `ModelRegistry.commitRound`.
- Optionally triggering `RewardDistributor.distribute`.

The server must treat on-chain writes as idempotent. Retrying after a confirmed transaction must be a no-op or a safe revert that is handled explicitly.

### 3.3 IPFS and Pinata

IPFS stores large model artifacts off-chain.

State owned:

- Model snapshot bytes.
- CIDs returned by Pinata/IPFS.

Contract state stores only the CID, never model parameters.

Invariant:

- The CID committed in `ModelRegistry` must identify the exact global artifact produced by aggregation for that `(modelId, roundId)`.

### 3.4 Ponder Indexer

The indexer consumes contract events and builds query state.

State owned:

- SQL tables and views derived from contract events.
- REST or GraphQL query surfaces for frontend and audit workflows.

Writers:

- Ponder handlers only.

Readers:

- Frontend.
- Audit exports.
- Client reward-history queries.

Invariants:

- Event handlers are idempotent.
- Composite keys include `modelId` wherever the contract state is model-scoped.
- Re-indexing from block zero produces the same indexed state.
- Indexer code does not invent protocol truth that is absent from events or contract reads.

### 3.5 Frontend

The frontend presents protocol state and initiates user actions through the configured account.

Responsibilities:

- Read dashboard state from the indexer and server APIs.
- Submit account actions through typed contract clients.
- Hide raw hashes and addresses from primary user flows while retaining advanced audit views.
- Display friendly transaction confirmations with optional Basescan links.

The frontend is not a source of protocol truth.

## 4. Round Lifecycle

One successful model round follows this sequence:

1. Model owner registers the model.
2. Model owner sets the model aggregator.
3. Participants obtain bootstrap FLT if needed.
4. Participants stake at least `minStake`.
5. Server starts Flower round `roundId = currentRound + 1`.
6. Client trains locally and records the PoT log.
7. Client computes PoT commitment and commits it on-chain.
8. Client waits for confirmation, then submits parameters, dataset size, log, nonce, hash, and transaction hash to the server.
9. Server checks the on-chain commitment and PoT payload.
10. Server calls `confirmValid` for valid submissions and `reportInvalid` for invalid submissions.
11. Server aggregates confirmed updates only.
12. Server uploads the global model artifact to IPFS.
13. Server signs the round-commit payload and calls `ModelRegistry.commitRound`.
14. Anyone calls `RewardDistributor.distribute(modelId, roundId)`.
15. Indexer processes events and updates dashboard/audit state.

No integration test should skip the deploy script, bootstrap funding path, server signing path, on-chain PoT path, round commit, and reward distribution if it is claiming end-to-end deployability.

## 5. State Ownership Matrix

| State | Owner | Writers | Readers |
| --- | --- | --- | --- |
| FLT balances | `FLT` | token holders, minters | clients, staking pool, frontend |
| Model metadata | `ModelRegistry` | model owner | server, indexer, frontend |
| Round CID and participants | `ModelRegistry` | model aggregator | reward distributor, indexer, frontend |
| Stake balance | `StakingPool` | clients, oracle slashing | oracle, clients, frontend |
| Withdrawal lock | `StakingPool` | oracle | staking pool, clients, frontend |
| PoT hash | `VerificationOracle` | client | server, reward distributor, indexer |
| Participation status | `VerificationOracle` | aggregator | reward distributor, indexer, frontend |
| Slash pool | `StakingPool` | oracle, reward distributor | reward distributor, indexer |
| Distribution marker | `RewardDistributor` | reward distributor | indexer, frontend |
| Model artifact bytes | IPFS/Pinata | server | clients, frontend |
| Query projections | Ponder/Postgres | indexer | frontend, audit tools |

## 6. Cross-Component Invariants

These invariants must hold across packages:

- The chain is Base Sepolia for public deployments.
- Contract ABIs in `shared/abis` match the current Foundry artifacts.
- Deployment JSON files contain the addresses consumed by server, client, frontend, and indexer.
- All model-round state is keyed by `(modelId, roundId)`.
- All participation state is keyed by `(modelId, roundId, client)`.
- A client cannot become reward-eligible without a matching on-chain PoT commitment.
- A client cannot withdraw slashable stake between commitment and verification decision.
- Rejected participation is terminal and slashable once.
- Confirmed participation is terminal and reward-eligible once.
- Slash redistribution never crosses model or round boundaries.
- `RewardDistributor.distribute` cannot mint more than `roundReward + slashPoolByRound[modelId][roundId]` for a round.
- The server and contract compute the same round-commit digest.
- The deploy script grants every required role to usable non-zero accounts or contracts.
- Tests never rely on real network services unless explicitly marked as integration and gated by environment variables.

## 7. Deployment Contract

The deploy script must:

- Read `DEPLOYER_PRIVATE_KEY`.
- Read a non-zero `AGGREGATOR_ADDRESS`.
- Deploy `FLT`, `GVT`, `ModelRegistry`, `StakingPool`, `VerificationOracle`, and `RewardDistributor`.
- Grant `FLT.MINTER_ROLE` to `RewardDistributor`.
- Grant `StakingPool.ORACLE_ROLE` to `VerificationOracle`.
- Grant `StakingPool.SLASH_DRAIN_ROLE` to `RewardDistributor`.
- Grant `VerificationOracle.AGGREGATOR_ROLE` to `AGGREGATOR_ADDRESS`.
- Write `contracts/deployments/<chainId>.json`.
- Verify contracts on Basescan for Base Sepolia deployments.

The deploy script must not grant operational roles to `address(0)`.

## 8. End-to-End Test Requirement

The deployability test must exercise the real integration path:

1. Run the actual deployment script against local Anvil.
2. Bootstrap FLT through the documented bootstrap path.
3. Stake real FLT from client accounts.
4. Generate PoT hashes with the client canonical JSON path.
5. Submit PoT commitments on-chain.
6. Verify PoT with the server verifier.
7. Confirm or reject through the server chain operations.
8. Sign the round commit through the server wallet path.
9. Call `ModelRegistry.commitRound`.
10. Call `RewardDistributor.distribute`.
11. Assert balances, slash pools, statuses, and indexed event shapes.

This test replaces test-only mint helpers and hand-rolled signatures for deployability claims.
