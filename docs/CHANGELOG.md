All notable changes to this project will be documented here, organized by phase ID.

## [Unreleased]

- [meta] Updated planning docs for the native-ETH staking migration: contract, indexer, and frontend plans now treat ETH as the staking/reward unit and no longer plan project-specific token contracts.
- [P1.2] Initialized the Foundry project in `contracts/` with Solidity 0.8.24, optimizer/via-IR settings, forge-std, OpenZeppelin Contracts v5, remappings, and the temporary Counter stub.
- [P1.3] Added PEP 621 Python package scaffolds for `server/` and `client/`.
- [P1.5] Scaffolded the Ponder indexer for Base Sepolia with the initial Round schema.
- [P1.7] Added five GitHub Actions CI workflows (contracts, server, client, frontend, indexer) with path filtering, concurrency cancellation, dependency caching, and a >= 90% line-coverage gate for contracts.
- [P2.1-P2.7] Added the core smart-contract stack (FLT, GVT, ModelRegistry, StakingPool, VerificationOracle, RewardDistributor), Deploy.s.sol script, and full-round HappyPath integration test. 75 tests pass across 7 suites. Real ABIs exported to shared/abis/. (e4b3dc4)
- [P3.1] Added FastAPI app skeleton, Pydantic v2 + SQLAlchemy 2.x models (Round/Submission/AggregatorJob), async DB session, Alembic with first migration, /health endpoint, CORS, structlog middleware, JWT auth. 39 tests pass, ruff+black+mypy clean. (92f7152)
- [P3.2] Added async Pinata IPFS client (IPFSManager) with exponential-backoff retry on 429/5xx, aioresponses-mocked unit tests. (418f55f)
- [P3.3] Added on-chain bridge: web3.py contract wrappers, AggregatorWallet, idempotent confirm/report/commit operations, filter-based event listener. Real ABIs now in shared/abis/. (211f8b7)
- [P3.4] Added Proof-of-Training verifier: canonical JSON, Spearman loss-trend check, final-loss threshold check, delta density check, delta concentration check. 96.2% coverage on src/pot/. (d7a9e77)
- [P3.5] Added PoTFedAvg Flower strategy: verifies commitments + runs PoT checks before aggregation, uploads to IPFS, commits round on-chain. Full integration test deferred until Phase 2 contracts available. (94d643e)
- [P3.6] REST API endpoints fully implemented in rounds.py and models.py: POST /api/v1/models, GET /api/v1/models/{id}, POST /api/v1/rounds/{model_id}/start, GET .../status, GET .../global_model. OpenAPI at /docs.
- [P4.1] Added ClientWallet (stake, commit_pot, check_stake, check_rewards) with idempotency guards, nonce lock, 120s receipt timeout. 21 tests.
- [P4.2] Added TrainingLogger context manager + canonical_json (byte-identical to server). 19 tests.
- [P4.3] Added ResNet18Trainer (AdamW + cosine LR + AMP) and TabularMLPTrainer (embeddings + skip + BatchNorm + GELU). 16 tests.
- [P4.4] Added FHIRDataset with SHA-256 pseudonymisation, date shifting, spaCy/regex PII masking. 21 tests.
- [P4.5] Added FLClient (Flower NumPyClient) — commit_pot awaited before returning params. 12 tests.
- [P4.6] Added client daemon: SQLite recovery, stake check on startup, :8081/health, exponential backoff reconnect, SIGTERM shutdown. 15 tests.
- [audit] Documented the PoT protocol and architecture invariants, then aligned contracts and off-chain callers around model-scoped PoT state, deploy-time aggregator/bootstrap wiring, raw round-commit signatures, terminal participation status, stake locks, and model-scoped slash pools.
- [P7.1] Prepared Base Sepolia deployment artifacts: verified deploy command, deployment JSON placeholders, shared address loader alignment, frontend contract env vars, Slither pre-deploy report, pre-deploy CEI hardening, zero-based fresh model ids, and oracle coverage gaps. Deployment remains gated on human approval.
