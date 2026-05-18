# Build Plan

This is the canonical phased build plan for the Onchain Federated Learning Framework. Read `README.md` first if you haven't already. Read `AGENTS.md` for operating rules.

The plan is organized into **8 phases**, each broken into **3-6 numbered tasks**. Each task has explicit acceptance criteria. Tasks within a phase generally depend on earlier tasks within the same phase; phases generally depend on the preceding phase being complete.

**Task ID convention**: `P{phase}.{task}` — e.g., `P3.2` is the second task of Phase 3. Use task IDs in commit messages, PR titles, and branch names (`feat/P3.2-verification-oracle-commit-pot`).

**Status legend**: `[ ]` not started · `[/]` in progress · `[x]` complete · `[!]` blocked

---

## Phase 1 — Foundation & repo scaffolding

Bootstrap the monorepo, set up the toolchains, and establish the conventions every later phase relies on. No business logic in this phase — just plumbing.

### P1.1 — Initialize monorepo

- [ ] Create root `package.json` with `"private": true`, `"packageManager": "pnpm@9.x"`
- [ ] Add `pnpm-workspace.yaml` listing `frontend`, `indexer`, `shared` as workspaces
- [ ] Create top-level `Makefile` with targets: `setup`, `setup-python`, `test`, `lint`, `format`, `deploy-local`, `demo-round`
- [ ] Add root `.gitignore` covering `node_modules/`, `__pycache__/`, `.venv/`, `.env*`, `out/`, `cache/`, `dist/`, `.next/`
- [ ] Add root `.editorconfig` (4-space indent for Python, 2-space for TS/JSON/YAML, LF endings, UTF-8)
- [ ] Add root `.nvmrc` pinning Node 20.x

**Acceptance**: `pnpm install` at the root succeeds with no workspace errors; `make` lists all targets.

### P1.2 — Foundry project for `contracts/`

- [ ] `forge init contracts --no-commit` inside the repo
- [ ] Configure `foundry.toml` with `solc = "0.8.24"`, `optimizer = true`, `optimizer_runs = 200`, `via_ir = true`
- [ ] Add `lib/` git submodules: `openzeppelin-contracts` (v5.x), `forge-std`
- [ ] Configure `remappings.txt` so `@openzeppelin/...` resolves correctly
- [ ] Add a stub `Counter.sol` + `Counter.t.sol` only to verify the toolchain; delete after P2.1 is merged

**Acceptance**: `cd contracts && forge build && forge test` succeeds on a fresh clone.

### P1.3 — Python projects for `server/` and `client/`

- [ ] In each: create `pyproject.toml` using `[tool.poetry]` or `[project]` (PEP 621) — pick one and use it consistently
- [ ] Pin Python 3.11 in `python = "^3.11"`
- [ ] Add dev deps: `pytest`, `pytest-asyncio`, `pytest-cov`, `ruff`, `mypy`, `black`
- [ ] Add `pyproject.toml` `[tool.ruff]` config (line length 100, target `py311`)
- [ ] Add `pyproject.toml` `[tool.mypy]` config (strict mode for `src/`)
- [ ] Create `src/<package_name>/__init__.py` and `tests/__init__.py`
- [ ] Add a `tests/test_smoke.py` with `def test_imports(): import <package_name>` to verify packaging

**Acceptance**: `cd server && pytest` succeeds; same for `client/`.

### P1.4 — Next.js 15 frontend scaffold

- [ ] `pnpm create next-app@latest frontend --typescript --tailwind --app --src-dir false --import-alias "@/*"`
- [ ] Initialize shadcn/ui: `pnpm dlx shadcn@latest init` with style `new-york`, baseColor `slate`, CSS variables `true`
- [ ] Install the initial shadcn primitives we'll need throughout: `button`, `card`, `dialog`, `dropdown-menu`, `input`, `label`, `select`, `separator`, `sheet`, `table`, `tabs`, `toast`, `tooltip`, `skeleton`, `badge`, `alert`
- [ ] Install wagmi/viem stack: `pnpm add wagmi viem @tanstack/react-query`
- [ ] Install Coinbase Smart Wallet connector: `pnpm add @coinbase/wallet-sdk`
- [ ] Create `lib/wagmi.ts` with Base Sepolia chain config (chain ID 84532, RPC `https://sepolia.base.org`)
- [ ] Create a placeholder home page that renders "Onchain FL — coming soon"

**Acceptance**: `cd frontend && pnpm dev` serves the placeholder at `http://localhost:3000` with no console errors.

### P1.5 — Ponder indexer scaffold

- [ ] `cd indexer && pnpm create ponder@latest`
- [ ] Configure `ponder.config.ts` to point at Base Sepolia (chain ID 84532)
- [ ] Add a placeholder schema with a single `Round` entity (will be expanded in P5)
- [ ] Configure Postgres via `DATABASE_URL` env var

**Acceptance**: `cd indexer && pnpm dev` boots without errors (it will idle since there are no contracts deployed yet).

### P1.6 — docker-compose.yml + .env.example

- [ ] Define services: `postgres` (Postgres 16, port 5432, persistent volume), `ipfs` (Kubo, ports 4001/5001/8080), `anvil` (foundry/anvil image, port 8545, --chain-id 84532)
- [ ] Optional services with profiles: `server`, `indexer` — agents start these only after their respective phases are done
- [ ] Create `.env.example` at root listing every env var the project uses, grouped by package, with a one-line comment each

**Acceptance**: `docker-compose up postgres ipfs anvil` brings up all three services with no errors; `nc -z localhost 5432 5001 8545` all succeed.

### P1.7 — CI scaffolding

- [ ] `.github/workflows/contracts.yml`: trigger on PRs touching `contracts/**`, run `forge fmt --check`, `forge build`, `forge test -vvv`, `forge coverage --report summary`
- [ ] `.github/workflows/server.yml`: trigger on PRs touching `server/**`, run `ruff check`, `mypy`, `pytest --cov`
- [ ] `.github/workflows/client.yml`: same for `client/**`
- [ ] `.github/workflows/frontend.yml`: trigger on PRs touching `frontend/**`, run `pnpm lint`, `pnpm tsc --noEmit`, `pnpm build`
- [ ] `.github/workflows/indexer.yml`: same shape as frontend

**Acceptance**: Open a no-op PR to each path and verify the appropriate workflow runs and passes.

**Phase 1 Definition of Done**: Fresh clone + `pnpm install && make setup-python && docker-compose up -d` produces a fully running local environment. All five sub-workspace test suites (`forge test`, server `pytest`, client `pytest`, frontend `pnpm build`, indexer `pnpm dev`) pass with no errors. Every CI workflow is green on a no-op PR.

---

## Phase 2 — Smart contracts (core protocol)

Implement the four core contracts and the two ERC-20s. This is the on-chain trust layer; nothing else can be built until it's solid.

Design reference: `docs/architecture.md` §3, `docs/pot-protocol.md`.

### P2.1 — `FLT.sol` and `GVT.sol`

- [ ] Both inherit `ERC20`, `ERC20Burnable`, `AccessControl` from OpenZeppelin v5
- [ ] `FLT` has 18 decimals, symbol `FLT`, name `"Federated Learning Token"`
- [ ] `GVT` has 18 decimals, symbol `GVT`, name `"Governance Token"`
- [ ] `MINTER_ROLE` granted only to `RewardDistributor` after deployment (deferred to P2.5)
- [ ] Initial supply: 0 — all FLT minted by the reward distributor as rounds complete
- [ ] Unit tests: minting, burning, role enforcement, transfers, allowances
- [ ] Fuzz tests for arithmetic edge cases

**Acceptance**: `forge test --match-contract FLTTest -vvv` passes; coverage on FLT.sol ≥ 95%. Same for GVT.

### P2.2 — `ModelRegistry.sol`

- [ ] Storage: `mapping(uint256 => Model)` with id → `{owner, architectureHash, metricKind, currentRound, active}`
- [ ] Storage: `mapping(uint256 => mapping(uint256 => Round))` keyed by modelId then roundId, value `{cid, participants[], datasetSizes[], timestamp, aggregatorSignature}`
- [ ] `registerModel(string arch, string metric) returns (uint256 modelId)` — anyone can call; emits `NewModelRegistered`
- [ ] `commitRound(uint256 modelId, string newCID, address[] participants, uint256[] datasetSizes, bytes signature)` — only callable by the model's owner-designated `aggregator` address; verifies the signature; increments `currentRound`; emits `RoundCommitted`
- [ ] `setAggregator(uint256 modelId, address aggregator)` — only callable by model owner
- [ ] Events fully indexed for Ponder (model id and round id as `indexed`)
- [ ] Unit tests + fuzz tests covering: registration by anyone, commit by non-aggregator (must revert), bad-signature commit (revert), array length mismatch (revert), inactive model (revert)
- [ ] Reentrancy guard on `commitRound` (it does an external call into `RewardDistributor` in P2.5 — guard prepares for that)

**Acceptance**: `forge test --match-contract ModelRegistryTest -vvv` passes; line coverage ≥ 90%; at least 3 fuzz tests with `runs = 10000`.

### P2.3 — `StakingPool.sol`

- [ ] Storage: `mapping(address => uint256) public stakes`, `mapping(address => uint256) public lockedUntilBlock`
- [ ] `uint256 public minStake = 100 ether` (in FLT, settable by admin via AccessControl)
- [ ] `stake(uint256 amount)` — `nonReentrant`, transfers FLT from caller, increases `stakes[caller]`
- [ ] `withdraw(uint256 amount)` — `nonReentrant`, requires `block.number > lockedUntilBlock[caller]`, transfers FLT out
- [ ] `slash(address client, uint256 amount, uint256 round)` — only callable by `ORACLE_ROLE`, decreases stake, emits `Slashed(client, amount, round)`
- [ ] `lockUntil(address client, uint256 blockNumber)` — only `ORACLE_ROLE`, sets lockout for an active round
- [ ] Slashed FLT goes to a `slashPool` mapping that `RewardDistributor` later pulls from
- [ ] Unit + fuzz tests covering: stake then immediate withdraw (must succeed when unlocked), stake then locked then attempted withdraw (must revert), slash by non-oracle (revert), slash beyond stake (revert)

**Acceptance**: `forge test --match-contract StakingPoolTest -vvv` passes; coverage ≥ 95%; ≥ 3 fuzz tests.

### P2.4 — `VerificationOracle.sol`

- [ ] Storage: `mapping(uint256 => mapping(address => bytes32)) public potHashes` — round → client → commitment hash
- [ ] Storage: `mapping(uint256 => mapping(address => bool)) public verified` — round → client → verification status
- [ ] `commitPoT(uint256 round, bytes32 hash)` — anyone can call (must be a staked client; check via `StakingPool.stakes[msg.sender] >= minStake`); reverts if `potHashes[round][msg.sender] != bytes32(0)` (already committed)
- [ ] `reportInvalid(uint256 round, address client, string reason)` — only `AGGREGATOR_ROLE`; calls `StakingPool.slash(client, slashAmount, round)`; emits `PoTRejected`
- [ ] `confirmValid(uint256 round, address client)` — only `AGGREGATOR_ROLE`; sets `verified[round][client] = true`; emits `PoTConfirmed`
- [ ] `uint256 public slashAmount = 100 ether` (= full stake; settable by admin)
- [ ] Unit + fuzz tests covering: double-commit (revert), commit without stake (revert), report by non-aggregator (revert), confirm by non-aggregator (revert)

**Acceptance**: `forge test --match-contract VerificationOracleTest -vvv` passes; coverage ≥ 95%; ≥ 3 fuzz tests.

### P2.5 — `RewardDistributor.sol`

- [ ] Storage: `mapping(uint256 => mapping(uint256 => bool)) public distributed` — modelId → roundId → already distributed flag
- [ ] `uint256 public roundReward = 100 ether` (in FLT, settable by admin)
- [ ] `distribute(uint256 modelId, uint256 roundId)` — `nonReentrant`:
  1. Reads round data from `ModelRegistry.rounds(modelId, roundId)`
  2. Filters participants by `VerificationOracle.verified[roundId][client]`
  3. Computes pro-rata share = `roundReward * datasetSize / totalDatasetSize`
  4. Adds slashed-stake redistribution from `StakingPool.slashPool`
  5. Mints FLT to each verified client (requires `MINTER_ROLE` on FLT)
  6. Sets `distributed[modelId][roundId] = true`
  7. Emits `RewardDistributed(modelId, roundId, recipients, amounts)`
- [ ] Double-distribution check (revert if `distributed[modelId][roundId]` is true)
- [ ] Unit + fuzz tests covering: distribute before commit (revert), distribute twice (revert), distribute with zero verified clients (revert with explicit message), proportional share math

**Acceptance**: `forge test --match-contract RewardDistributorTest -vvv` passes; coverage ≥ 95%; ≥ 3 fuzz tests.

### P2.6 — Deployment script `script/Deploy.s.sol`

- [ ] Foundry script that deploys all six contracts in correct order: FLT, GVT, StakingPool (takes FLT addr), VerificationOracle (takes StakingPool addr), RewardDistributor (takes FLT, ModelRegistry, VerificationOracle, StakingPool addrs), ModelRegistry
- [ ] After deployment: grant `MINTER_ROLE` on FLT to RewardDistributor; grant `ORACLE_ROLE` on StakingPool to VerificationOracle; grant `AGGREGATOR_ROLE` on VerificationOracle to a configurable address
- [ ] Write deployed addresses to `deployments/<chainId>.json`
- [ ] Verify on Basescan (when deploying to Base Sepolia) via `forge verify-contract`
- [ ] Local-anvil version of the script that uses the default Anvil private key

**Acceptance**: `forge script script/Deploy.s.sol --rpc-url $ANVIL_RPC --broadcast` deploys to local Anvil and writes `deployments/31337.json`. `forge script script/Deploy.s.sol --rpc-url $BASE_SEPOLIA_RPC --broadcast --verify` deploys to Base Sepolia with all contracts verified on Basescan.

### P2.7 — Integration test: full round happy path

- [ ] `test/integration/HappyPathTest.t.sol`:
  1. Deploy full stack
  2. Mint FLT to 4 client addresses (via a test-only mint helper)
  3. Each client stakes 100 FLT
  4. Model owner calls `registerModel`
  5. Each client calls `VerificationOracle.commitPoT(round=1, hash=<some hash>)`
  6. Aggregator calls `VerificationOracle.confirmValid(1, client_k)` for all 4
  7. Aggregator calls `ModelRegistry.commitRound(modelId, "QmCID...", participants, sizes, sig)`
  8. Anyone calls `RewardDistributor.distribute(modelId, 1)`
  9. Assert each client received the correct pro-rata share
  10. Assert event log shape matches what Ponder expects

**Acceptance**: `forge test --match-contract HappyPathTest -vvv` passes.

**Phase 2 Definition of Done**: All six contracts implemented with ≥ 95% line coverage and ≥ 3 fuzz tests each. Deployment script works against local Anvil and against Base Sepolia. Integration happy-path test passes. ABIs are exported to `shared/abis/`.

---

## Phase 3 — Off-chain aggregation server

Build the Flower-based aggregation server that orchestrates rounds, verifies PoT commitments, performs FedAvg, uploads to IPFS, and submits round summaries on-chain.

Design reference: `docs/architecture.md` §4, `docs/pot-protocol.md`.

### P3.1 — FastAPI app skeleton + Postgres schema

- [ ] `src/api/app.py`: FastAPI app with health endpoint, CORS, request logging
- [ ] `src/api/routes/`: stub routers for `/rounds`, `/submissions`, `/models`
- [ ] Pydantic v2 schemas in `src/models/schemas.py`
- [ ] SQLAlchemy 2.x models in `src/models/db.py` for: `Round`, `Submission`, `AggregatorJob`
- [ ] Alembic migrations set up; first migration creates the three tables
- [ ] `pytest` fixtures for an ephemeral test database

**Acceptance**: `pytest tests/test_api_health.py` and `pytest tests/test_db_migrations.py` pass.

### P3.2 — IPFS client wrapper

- [ ] `src/ipfs/pinata.py`: async `IPFSManager` class with `upload(bytes) -> str` (returns CID) and `retrieve(cid: str) -> bytes`
- [ ] Uses `aiohttp` for async HTTP; reads `PINATA_API_KEY` and `PINATA_SECRET_KEY` from env
- [ ] Retries with exponential backoff (3 attempts) on transient network errors
- [ ] Unit tests using `pytest-httpx` to mock Pinata API responses

**Acceptance**: `pytest tests/test_ipfs.py` passes; integration test against real Pinata is gated behind `PINATA_INTEGRATION=1`.

### P3.3 — On-chain bridge

- [ ] `src/chain/contracts.py`: web3.py contract wrappers for all six contracts, ABIs loaded from `shared/abis/`
- [ ] `src/chain/aggregator_wallet.py`: signs round-summary transactions using a private key from `AGGREGATOR_PRIVATE_KEY` env var; never logs the key
- [ ] `src/chain/events.py`: event listener that subscribes to `PoTCommitted` events and pushes them to a Postgres queue
- [ ] Helper functions: `commit_round(model_id, cid, participants, sizes) -> tx_hash`, `confirm_valid(round, client) -> tx_hash`, `report_invalid(round, client, reason) -> tx_hash`
- [ ] All chain interactions are idempotent — re-running after a transaction succeeds is a no-op

**Acceptance**: `pytest tests/test_chain.py` passes (against local Anvil); integration test asserts a full event round-trip.

### P3.4 — Proof-of-Training verification logic

- [ ] `src/pot/verifier.py`:
  - `verify_commitment(client_log: dict, nonce: bytes, on_chain_hash: bytes) -> bool` — recomputes SHA-256(log || nonce) and compares
  - `passes_stat_checks(log: list[LogEntry], state_dict_delta: dict, dataset_size: int) -> tuple[bool, str]` — implements the four checks from `docs/pot-protocol.md`:
    1. Loss decreasing trend (Spearman correlation between batch index and loss; must be negative with p < 0.05)
    2. Final loss below dataset-size-scaled threshold
    3. Non-zero parameter delta in ≥ 5% of dimensions
    4. Parameter delta not concentrated in any single layer (max layer norm share < 50%)
  - Returns `(passed: bool, reason: str)` — the reason string is what gets logged on-chain on rejection
- [ ] Unit tests covering each check independently and in combination
- [ ] Synthetic fixtures: an honest training log, a lazy-client log (no learning), a backdoor-poisoned log (concentrated delta in final layer)

**Acceptance**: `pytest tests/test_pot.py -v` passes with ≥ 12 distinct test cases. Coverage on `pot/` ≥ 95%.

### P3.5 — Flower server strategy

- [ ] `src/flower/strategy.py`: subclass of `flwr.server.strategy.FedAvg` named `PoTFedAvg`
- [ ] Override `aggregate_fit` to:
  1. For each `FitRes` received, look up the corresponding on-chain PoT commitment
  2. Verify the commitment matches the submitted log
  3. Run the statistical checks from P3.4
  4. If checks fail, call `VerificationOracle.reportInvalid` (which slashes via the on-chain bridge)
  5. If checks pass, call `VerificationOracle.confirmValid`
  6. Run vanilla FedAvg aggregation on surviving submissions
  7. Upload aggregated state dict to IPFS, get CID
  8. Call `ModelRegistry.commitRound(modelId, cid, participants, sizes, signature)`
- [ ] `src/flower/server.py`: Flower `ServerApp` that uses `PoTFedAvg`, listens on `0.0.0.0:8080`
- [ ] Integration test: spin up the Flower server + 4 mock Flower clients (one honest, one lazy, one poisoning, one slow); assert the lazy and poisoning clients get slashed, the honest and slow ones get rewards

**Acceptance**: `pytest tests/test_flower_integration.py -vvv` passes; end-to-end run against local Anvil produces correct on-chain state.

### P3.6 — REST API endpoints

- [ ] `POST /api/v1/models` — create a new model (registers it on-chain, returns modelId)
- [ ] `GET /api/v1/models/{model_id}` — read model + latest round status
- [ ] `POST /api/v1/rounds/{model_id}/start` — kick off a new round (aggregator-only)
- [ ] `GET /api/v1/rounds/{round_id}/status` — round phase, submissions count, current accuracy
- [ ] `GET /api/v1/rounds/{round_id}/global_model` — returns CID and gateway URL for the global model
- [ ] All endpoints have OpenAPI docs (automatic via FastAPI), Pydantic validation, and structured error responses

**Acceptance**: `pytest tests/test_api_routes.py` passes; OpenAPI schema at `/docs` renders all endpoints with examples.

**Phase 3 Definition of Done**: A single command `docker-compose --profile server up` brings up the off-chain server connected to local Anvil. The integration test in P3.5 passes consistently (≥ 5 consecutive runs without flakes).

---

## Phase 4 — Hospital client

Build the Flower client that runs at each hospital: pulls the global model, trains locally, captures the PoT log, commits the hash on-chain, and submits the updated parameters.

Design reference: `docs/architecture.md` §5.

### P4.1 — Client-side on-chain wrapper

- [ ] `src/chain/client_wallet.py`: web3.py wrapper for client operations: `stake(amount)`, `commit_pot(round, hash)`, `check_stake()`, `check_rewards()`
- [ ] Uses `CLIENT_PRIVATE_KEY` from env (the hospital's wallet)
- [ ] Transaction receipts polled with timeout + retries
- [ ] Unit tests against local Anvil

**Acceptance**: `pytest tests/test_client_chain.py` passes.

### P4.2 — Training-log capture

- [ ] `src/pot/logger.py`: `TrainingLogger` class that hooks into PyTorch training loops
- [ ] Captures per-batch: `{batch_idx, loss, accuracy, batch_size, timestamp_ns}`
- [ ] At end of training: computes `hash = SHA256(canonical_json(log) || nonce)` where `nonce` is `secrets.token_bytes(32)`
- [ ] Returns `(log, nonce, hash)`
- [ ] Unit tests covering: log entries shape, deterministic hashing for same input, different hashes for different logs

**Acceptance**: `pytest tests/test_logger.py` passes.

### P4.3 — Reference trainers

- [ ] `src/trainers/base.py`: abstract `BaseTrainer` with `fit(state_dict, dataset, config) -> (new_state_dict, num_examples, log)`
- [ ] `src/trainers/resnet18.py`: `ResNet18Trainer` for image classification — uses torchvision ResNet-18, configurable num classes
- [ ] `src/trainers/tabular_mlp.py`: `TabularMLPTrainer` for EHR prediction — dense network with embedding layers for categorical features
- [ ] Both wire `TrainingLogger` into the training loop
- [ ] Unit tests: a single fit() call on a tiny synthetic dataset returns a non-zero state_dict delta

**Acceptance**: `pytest tests/test_trainers.py` passes.

### P4.4 — FHIR data loader

- [ ] `src/data/fhir.py`: `FHIRDataset(fhir_dir, salt, date_offset_days)` extending `torch.utils.data.IterableDataset`
- [ ] Pseudonymizes patient IDs via SHA-256 with per-institution salt
- [ ] Shifts dates by `date_offset_days` to prevent temporal correlation re-identification
- [ ] Masks PII in free-text notes (via regex + a simple NER pass with `spacy`)
- [ ] Supports two label extractors: `PneumoniaFromCondition` (binary), `ReadmissionWithin30Days` (binary)
- [ ] Unit tests using fixture FHIR JSON files in `tests/fixtures/fhir/`
- [ ] Integration test against a small Synthea-generated dataset (downloaded in CI)

**Acceptance**: `pytest tests/test_fhir.py` passes; integration test downloads Synthea sample and successfully yields 10+ pseudonymized patient records.

### P4.5 — Flower client implementation

- [ ] `src/flower_client.py`: subclass of `flwr.client.NumPyClient`
- [ ] `get_parameters()` returns current local model state dict as numpy arrays
- [ ] `fit(parameters, config)`:
  1. Load global parameters into local model
  2. Call `trainer.fit(state_dict, dataset, config)` — gets back `(new_state_dict, num_examples, log)`
  3. Compute `(nonce, pot_hash)` via `TrainingLogger`
  4. Call `client_wallet.commit_pot(round=config["round"], hash=pot_hash)` — **waits for tx confirmation before returning**
  5. Return `(new_parameters, num_examples, {"log": log, "nonce": nonce.hex(), "pot_hash": pot_hash.hex()})`
- [ ] `evaluate(parameters, config)`: standard local evaluation, returns loss + accuracy
- [ ] CLI entry point: `python -m client.daemon --server-addr <host:port> --wallet-key <env> --dataset-path <path>`

**Acceptance**: `pytest tests/test_flower_client.py` passes; manual smoke test connects to the P3.5 server and completes one round end-to-end.

### P4.6 — Client daemon + recovery

- [ ] `src/daemon.py`: long-running process that connects to the Flower server, handles disconnects with exponential backoff, persists round state to a local SQLite DB so a restart doesn't lose progress
- [ ] On startup: check on-chain stake balance; if insufficient, log an error and refuse to start
- [ ] Health endpoint at `:8081/health` returning daemon status, last round participated in, current model accuracy on a held-out local validation set
- [ ] Graceful shutdown: finish in-flight round before exiting

**Acceptance**: Integration test in `tests/test_daemon_integration.py`: start daemon, kill it mid-round, restart, assert it doesn't lose progress and the on-chain state is consistent.

**Phase 4 Definition of Done**: `make demo-round` brings up the full local stack (Anvil + IPFS + server + 4 client daemons) and runs one complete federated round. The test in P3.5 still passes end-to-end with these real clients instead of mocks.

---

## Phase 5 — Ponder indexer

Index every on-chain event into Postgres with a GraphQL API the frontend can consume.

Design reference: `docs/architecture.md` §6.

### P5.1 — Ponder schema

- [ ] `ponder.schema.ts` defines entities:
  - `Model { id, owner, architectureHash, metricKind, currentRound, active, createdAt, registryTxHash }`
  - `Round { id (model_id-round_id), modelId, roundNumber, cid, timestamp, txHash, gasUsed, participantCount }`
  - `Participation { id (round_id-client), roundId, client, datasetSize, potCommittedAt, potHash, verified, slashed }`
  - `Stake { id (client), client, currentAmount, lifetimeStaked, lifetimeWithdrawn, lifetimeSlashed }`
  - `Reward { id (round_id-client), roundId, client, amount, distributedAt, txHash }`
  - `Slash { id (tx_hash), client, amount, round, reason, txHash, timestamp }`
- [ ] Relations: `Round` belongs-to `Model`; `Participation` belongs-to `Round`; `Reward` belongs-to `Round`

**Acceptance**: `pnpm ponder codegen` produces valid TS types; `ponder.schema.ts` passes type-check.

### P5.2 — Event handlers

- [ ] `src/index.ts` registers handlers for every event emitted by the four core contracts:
  - `ModelRegistry.NewModelRegistered` → create `Model`
  - `ModelRegistry.RoundCommitted` → create `Round`, create `Participation` rows for each address in `participants`
  - `VerificationOracle.PoTCommitted` → upsert `Participation` with `potCommittedAt` and `potHash`
  - `VerificationOracle.PoTConfirmed` → update `Participation.verified = true`
  - `VerificationOracle.PoTRejected` → create `Slash`, update `Participation.slashed = true`
  - `StakingPool.Staked / Withdrawn / Slashed` → maintain `Stake`
  - `RewardDistributor.RewardDistributed` → create `Reward` rows
- [ ] Each handler is idempotent (re-indexing must not duplicate rows)
- [ ] Local test: index against a known sequence of test transactions, assert the resulting DB state

**Acceptance**: `pnpm ponder test` passes; manual indexing of the P2.7 happy-path test produces the expected DB rows.

### P5.3 — Derived metrics and views

- [ ] SQL view: `round_summaries` — round-level aggregates (avg loss, total gas, participant count, slashed count)
- [ ] SQL view: `client_leaderboard` — per-client lifetime stats (rounds participated, FLT earned, slash count)
- [ ] SQL view: `model_progress` — per-model time series of accuracy from the global model's metadata

**Acceptance**: Each view returns expected results when queried against the happy-path test fixture data.

### P5.4 — GraphQL API + WebSocket subscriptions

- [ ] Ponder exposes GraphQL automatically; configure subscription support for `Round` and `Participation`
- [ ] Custom resolvers for the three derived views (P5.3)
- [ ] CORS configured to allow the frontend origin

**Acceptance**: Query `{ rounds(first: 10) { id participants { client datasetSize } } }` against a populated DB returns valid data. WebSocket subscription on `rounds` emits events in real time when new ones are indexed.

**Phase 5 Definition of Done**: A single full federated round (4 clients, 1 model, P2.7 scenario) reflects correctly in the indexer DB and is queryable over GraphQL within ≤ 5 seconds of the round closing on-chain.

---

## Phase 6 — Frontend (the part hospital admins will actually use)

This is the largest phase and the one where UX quality matters most. The user is a hospital IT administrator who has never used a crypto wallet. The interface must hide everything blockchain-specific behind familiar metaphors.

Design reference: `docs/architecture.md` §7, mockups in `docs/mockups/`.

### P6.1 — Wallet integration (Coinbase Smart Wallet)

- [ ] `lib/wagmi.ts`: configure wagmi with Base Sepolia + Coinbase Wallet connector in `smartWalletOnly` mode
- [ ] `components/wallet/connect-button.tsx`: a single "Sign in" button (don't say "Connect wallet"); on click opens the Coinbase passkey flow
- [ ] `components/wallet/account-pill.tsx`: shows logged-in state, hospital name (resolved from on-chain or local profile), and a dropdown with "Switch hospital" and "Sign out"
- [ ] `lib/auth.ts`: SIWE (Sign-In With Ethereum, EIP-4361) flow — after wallet connect, sign a nonce, exchange for a JWT session cookie
- [ ] `middleware.ts`: protect `/dashboard/**` routes by checking the JWT
- [ ] Show passkey-first language throughout — "Sign in with Face ID / Touch ID / Windows Hello"; never say "private key"

**Acceptance**: Manual test in Chrome and Safari: clicking "Sign in" prompts for passkey creation on first visit, signs in transparently on subsequent visits. No seed phrase shown anywhere.

### P6.2 — Onboarding flow

- [ ] `/onboarding/role`: ask "Are you a hospital, a model owner, or just looking around?" — three large cards
- [ ] If hospital: `/onboarding/hospital-profile` — collect institution name, country, primary data modality (image / tabular / mixed), then mint a profile NFT on-chain (deferred to P7) or just save to localStorage for now
- [ ] If hospital: `/onboarding/stake` — explains staking in plain language ("Lock 100 FLT as a deposit to participate; you'll get it back plus rewards if you train honestly"), then triggers the `StakingPool.stake` transaction
- [ ] If model owner: `/onboarding/model` — wizard to register a new model (name, architecture, evaluation metric)
- [ ] All transactions show inline progress with explorer links; gas sponsorship via Coinbase Smart Wallet means no "approve gas" popup

**Acceptance**: A new user can complete onboarding without ever seeing the words "gas", "private key", or "transaction hash" unless they expand the "Advanced" disclosure.

### P6.3 — Hospital dashboard

- [ ] `/dashboard` — main view for hospital users
- [ ] Top: large status card — "You're participating in {N} active models. Next round starts in {X} minutes." with a real-time countdown
- [ ] Middle: 3-column grid:
  - Card 1: "Your contributions" — total rounds participated, FLT earned, current rank vs other hospitals
  - Card 2: "Current models" — list of models you're enrolled in, each row shows name, current accuracy, your dataset size, rounds remaining
  - Card 3: "Your wallet" — FLT balance, current stake, withdrawable amount
- [ ] Bottom: timeline of recent activity (last 20 events: rounds participated, rewards received, training started/completed)
- [ ] Data fetched via Ponder GraphQL with TanStack Query; WebSocket subscriptions for real-time updates

**Acceptance**: Page renders with mock data (Storybook); against a populated indexer, renders real data with < 200ms time-to-interactive on the LAN.

### P6.4 — Model detail page

- [ ] `/dashboard/models/[modelId]` — detail page for a single model
- [ ] Header: model name, current accuracy, owner, round count
- [ ] Tab: "Rounds" — table of every round with columns: round #, status (training/aggregating/complete), participants, accuracy delta, your contribution status (joined / not joined / slashed)
- [ ] Tab: "Performance" — accuracy curve (Recharts line chart), gas-cost-per-round bar chart
- [ ] Tab: "Participants" — leaderboard of all participating hospitals by rounds-participated and total FLT earned
- [ ] Tab: "Audit trail" — every event for this model, with Basescan links for each transaction

**Acceptance**: All four tabs render correctly against real data from the P5.5 indexer. The Performance charts are interactive (hover for exact values).

### P6.5 — Round monitor page

- [ ] `/dashboard/rounds/[roundId]` — real-time view of a round in progress
- [ ] Phase indicator (5 phases shown as a stepper): "Distributing model" → "Local training" → "Submitting parameters" → "Verifying & aggregating" → "Distributing rewards"
- [ ] Per-client status table — for each participating hospital: phase reached, last update timestamp, PoT status (committed / verified / slashed)
- [ ] If the current user is participating: show their own training progress (loss curve from the client daemon's `/health` endpoint, polled every 2s)
- [ ] When the round completes: confetti animation + summary card showing "You earned X FLT" with explorer link

**Acceptance**: Manual test against a live round: every state transition reflects in the UI within 3s of the on-chain event.

### P6.6 — Model owner views

- [ ] `/dashboard/owner/models` — list of models you own
- [ ] `/dashboard/owner/models/new` — wizard to register a new model
- [ ] `/dashboard/owner/models/[id]/start-round` — modal to kick off the next round (sets participating hospitals, round parameters)
- [ ] `/dashboard/owner/models/[id]/download` — button to download the latest global model from IPFS (fetches via gateway, packages as a zip with metadata)

**Acceptance**: A model owner can register a model, start a round, monitor it, and download the final global model without any CLI interaction.

### P6.7 — Marketing site & docs

- [ ] `/` — landing page: hero section, three feature cards, "How it works" diagram (animated SVG), call-to-action
- [ ] `/about` — project description, team, supervisor, university
- [ ] `/docs/*` — public-facing version of the markdown in `docs/` rendered via `next-mdx-remote`
- [ ] `/security` — public threat model summary
- [ ] Dark/light mode toggle (Tailwind + `next-themes`)

**Acceptance**: Lighthouse scores: Performance ≥ 95, Accessibility 100, Best Practices ≥ 95, SEO ≥ 95. Mobile responsive down to 360px.

### P6.8 — Accessibility, polish, error handling

- [ ] All interactive elements keyboard-navigable; tab order matches visual order
- [ ] All images have alt text; all icons are either decorative (`aria-hidden`) or labelled
- [ ] Color contrast meets WCAG AA on all surfaces
- [ ] Loading states: skeletons for all data-fetching components
- [ ] Error states: graceful degradation when indexer is down, when wallet disconnects mid-flow, when an on-chain transaction reverts
- [ ] Toast notifications for: round completion, reward distribution, slashing events affecting you
- [ ] Empty states: every list view has a friendly empty state with a CTA

**Acceptance**: axe-core scan returns 0 violations; manual keyboard-only walkthrough of the full hospital flow completes successfully.

**Phase 6 Definition of Done**: A non-developer can sign up, stake, participate in a round, receive rewards, and view their performance — entirely from the browser, with no terminal commands. Lighthouse and axe scans pass. Demo video recorded and committed to `docs/demo.mp4`.

---

## Phase 7 — End-to-end demo on Base Sepolia

Deploy everything to public infrastructure and run a real demo.

### P7.1 — Deploy contracts to Base Sepolia

- [ ] Acquire ~0.5 testnet ETH from Coinbase faucet
- [ ] `forge script script/Deploy.s.sol --rpc-url $BASE_SEPOLIA_RPC --broadcast --verify`
- [ ] Save deployed addresses to `deployments/84532.json` and commit
- [ ] Update `shared/addresses.ts` with the same addresses
- [ ] Update `frontend/lib/contracts.ts` to point at the deployed addresses

**Acceptance**: All six contracts verified on `sepolia.basescan.org`. `cast call $MODEL_REGISTRY "nextModelId() (uint256)"` returns 0.

### P7.2 — Deploy off-chain server to Railway/Fly

- [ ] Containerize `server/` with a multi-stage Dockerfile
- [ ] Deploy to Railway (or Fly.io) with: Postgres add-on, env vars for `BASE_SEPOLIA_RPC_URL`, `AGGREGATOR_PRIVATE_KEY` (use a Railway secret), `PINATA_API_KEY`, `PINATA_SECRET_KEY`
- [ ] HTTPS endpoint with a stable domain (e.g., `aggregator.onchain-fl.app`)
- [ ] Health check endpoint monitored

**Acceptance**: `curl https://aggregator.onchain-fl.app/health` returns 200; server logs show successful connection to Base Sepolia.

### P7.3 — Deploy frontend to Vercel

- [ ] Connect the GitHub repo to Vercel
- [ ] Configure env vars: `NEXT_PUBLIC_AGGREGATOR_URL`, `NEXT_PUBLIC_INDEXER_GRAPHQL_URL`, `NEXT_PUBLIC_BASE_SEPOLIA_RPC_URL`, `NEXT_PUBLIC_BASESCAN_URL`
- [ ] Custom domain (e.g., `onchain-fl.app`)
- [ ] Production build verified

**Acceptance**: Visiting the production URL renders the landing page with no console errors; wallet sign-in works end-to-end.

### P7.4 — Deploy indexer

- [ ] Containerize `indexer/`
- [ ] Deploy to Railway alongside the server, sharing the Postgres add-on
- [ ] GraphQL endpoint exposed to the frontend
- [ ] Indexing starts from the deployment block of the contracts

**Acceptance**: Querying the production GraphQL endpoint returns the seed data from P7.5.

### P7.5 — Run the four-hospital case study end-to-end

- [ ] Spin up 4 client daemons on 4 separate VMs (could be DigitalOcean droplets, ~$5 each)
- [ ] Each daemon funded with testnet ETH and 100 FLT
- [ ] Each daemon has a different partition of a public medical imaging dataset (chest X-ray pneumonia)
- [ ] Model owner registers a model, kicks off a 50-round training
- [ ] Monitor progress through the production frontend
- [ ] Verify: total gas spent < $20 in testnet equivalent; final model accuracy > 80%; one client deliberately misbehaves and gets slashed mid-experiment

**Acceptance**: Complete training run committed as `docs/demo-run.md` with: contract addresses, transaction hashes for key events, screenshots of the frontend, the final global model CID, and the achieved accuracy. This is the artifact for viva voce.

**Phase 7 Definition of Done**: Live demo runnable from any browser. Demo video at `docs/demo.mp4` shows the full hospital onboarding → staking → training → reward flow against the live deployment.

---

## Phase 8 — Polish, docs, and submission prep

The fixes-and-finish phase. This is where the project becomes submittable.

### P8.1 — Security pass

- [ ] Run Slither on all contracts; resolve every high/medium finding or document why it's a false positive
- [ ] Run `npm audit` on frontend and indexer; resolve high/critical vulnerabilities
- [ ] Run `pip-audit` on server and client; same
- [ ] Manual review checklist from `docs/threat-model.md`: walk through each attack vector and confirm the mitigation is implemented and tested

**Acceptance**: Slither output committed to `docs/slither-report.md`. All audit-tool findings either fixed or explicitly accepted with rationale.

### P8.2 — Documentation pass

- [ ] `docs/architecture.md` — final architecture diagrams (use Mermaid for in-doc, export PNG for thesis)
- [ ] `docs/threat-model.md` — finalized; cross-references to the code that implements each mitigation
- [ ] `docs/pot-protocol.md` — formal protocol specification with sequence diagrams
- [ ] `docs/api-reference.md` — generated from OpenAPI for the server, from GraphQL introspection for the indexer
- [ ] `docs/deployment-guide.md` — finalized; tested by running it from a fresh clone in CI
- [ ] `docs/CHANGELOG.md` — every entry from every PR consolidated

**Acceptance**: `docs/` builds as a static site via `pnpm docs:build`; every internal link resolves; every code reference is correct after final code freeze.

### P8.3 — Performance benchmarks

- [ ] Gas cost table: every contract operation, exact gas used, dollar cost at current Base Sepolia gas prices
- [ ] FL convergence curves: MNIST, CIFAR-10, FHIR-EHR under IID and non-IID — actual numbers from real runs (not placeholders)
- [ ] PoT detection rates: 200-round adversarial simulation with lazy and poisoning clients
- [ ] Latency profile: per-round breakdown of time spent in each phase
- [ ] All measurements committed to `docs/benchmarks.md` and used to update the thesis report's Chapter 6

**Acceptance**: Every number in `docs/benchmarks.md` is reproducible by running `scripts/run-benchmarks.sh`.

### P8.4 — Thesis report integration

- [ ] Pull the real benchmark numbers from P8.3 into the thesis docx
- [ ] Add the production deployment addresses to Appendix B
- [ ] Add screenshots of the production frontend to a new appendix
- [ ] Re-render the final PDF and submit

**Acceptance**: Final thesis PDF committed to `docs/thesis.pdf`; matches the institutional formatting requirements.

### P8.5 — Release v1.0

- [ ] Tag `v1.0.0` on `main`
- [ ] Write release notes summarizing every phase
- [ ] Publish a blog post describing the project, the design decisions, and what we learned

**Acceptance**: GitHub release page populated; blog post live.

**Phase 8 Definition of Done**: Project is in a state where (a) the thesis can be submitted, (b) the live demo works for anyone with a browser, (c) the codebase is clean enough that a follow-on team could pick it up and extend it.

---

## Cross-phase rules

- **Never** break compatibility with an earlier phase without explicit human approval
- **Always** run the full test suite for your package before opening a PR
- **Always** update `docs/CHANGELOG.md` with what you changed and the phase ID
- **Never** commit secrets (use `.env`, never `.env.local` in version control)
- **Always** prefer extending existing tests over duplicating; prefer composition over inheritance
- **Never** ignore TypeScript or mypy errors with `// @ts-ignore` or `# type: ignore` without an explanatory comment

When in doubt about scope, post the question in the PR description and tag the human reviewer instead of guessing.