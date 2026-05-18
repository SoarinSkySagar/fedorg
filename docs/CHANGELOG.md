All notable changes to this project will be documented here, organized by phase ID.

## [Unreleased]

- [P1.2] Initialized the Foundry project in `contracts/` with Solidity 0.8.24, optimizer/via-IR settings, forge-std, OpenZeppelin Contracts v5, remappings, and the temporary Counter stub.
- [P1.3] Added PEP 621 Python package scaffolds for `server/` and `client/`.
- [P1.5] Scaffolded the Ponder indexer for Base Sepolia with the initial Round schema.
- [P1.7] Added five GitHub Actions CI workflows (contracts, server, client, frontend, indexer) with path filtering, concurrency cancellation, dependency caching, and a >= 90% line-coverage gate for contracts.
