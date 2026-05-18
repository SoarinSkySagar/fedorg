# Onchain Federated Learning Framework

An end-to-end open-source platform that combines federated learning, blockchain coordination, and IPFS storage so that hospitals can collaboratively train medical AI models without ever sharing patient data — and without trusting any single party to coordinate the training.

This README is the entry point for both humans and AI coding agents (Claude Code, Codex). Read it first. For the build plan see `plan.md`. For agent operating instructions see `AGENTS.md`.

---

## 1. What this is

Four institutions hold their own slice of clinical data — chest X-rays, EHRs, lab results — and want a shared diagnostic model that's better than what any one of them could train alone. Pooling the data is illegal under HIPAA / GDPR / India's DPDP Act, and even where it's permitted, no hospital trusts a competitor to act as the aggregator. This platform makes the collaboration possible by:

1. Running the **federated learning** locally at each hospital using [Flower](https://flower.ai/), so raw patient data never leaves the hospital network.
2. Coordinating the rounds through **smart contracts on Base Sepolia** (an Ethereum L2 with ~2s block times and near-zero gas), so no one party controls who participates, who gets rewarded, or what the global model says.
3. Storing model snapshots on **IPFS** (via Pinata) with only the content hashes anchored on-chain, so storage costs stay bounded regardless of model size.
4. Catching lazy or malicious clients via a **Proof-of-Training** hash commitment scheme that costs ~20k gas to verify and slashes the stake of clients whose training logs don't pass statistical checks.
5. Presenting all of this through an **embedded-wallet UI** (Coinbase Smart Wallet) so hospital IT staff sign in with their email or a passkey, never see a seed phrase, and never have to think about gas.

The whole thing has to be operable by a non-crypto-native hospital admin and auditable by a regulator. Those two constraints — operability and auditability — drive most of the design decisions.

---

## 2. The stack

### Smart contracts
- **Solidity 0.8.24** with **Foundry** as the dev framework (faster than Hardhat for fuzzing, cleaner test ergonomics)
- **OpenZeppelin Contracts v5** for ERC-20 (FLT/GVT tokens), AccessControl, ReentrancyGuard
- **Base Sepolia testnet** (chain ID `84532`, RPC `https://sepolia.base.org`, explorer `https://sepolia.basescan.org`)
- Contracts verified on Basescan for source transparency

### Off-chain server (aggregator)
- **Python 3.11** with **FastAPI** for the REST API
- **Flower** (`flwr` >= 1.13) as the FL framework — runs the FedAvg server-side strategy and orchestrates client rounds
- **PyTorch 2.4** for model serialization/deserialization
- **web3.py 7.x** for on-chain interaction
- **Pinata SDK** for IPFS uploads

### Hospital client
- **Python 3.11** with **Flower client** (`flwr` >= 1.13)
- **PyTorch 2.4** for local training
- Two reference architectures shipped: ResNet-18 for image classification (radiology), and a tabular MLP for EHR prediction (readmission, mortality)
- HL7 FHIR-aligned data loader for hospitals whose information systems are FHIR-compliant

### Frontend
- **Next.js 15** (App Router, React Server Components where possible)
- **TypeScript 5.5**
- **shadcn/ui** with Tailwind CSS for the component system
- **wagmi v2** + **viem v2** for blockchain interaction
- **Coinbase Smart Wallet** as the primary wallet (passkeys, gas-sponsored on Base) with WalletConnect as fallback for crypto-native users
- **TanStack Query** for server state, **Zustand** for client state where needed

### Indexing & data
- **Ponder** for on-chain event indexing (gives the frontend a real-time SQL-backed view of every round, every PoT commitment, every reward)
- **PostgreSQL** for Ponder's storage and the off-chain server's submission queue

### Infrastructure
- **Docker Compose** for local development (Postgres, Ponder, IPFS daemon, off-chain server all come up with one command)
- **Vercel** for frontend deployment
- **Railway** or **Fly.io** for the off-chain server (it's a stateful Python service, not edge-deployable)
- **GitHub Actions** for CI: Foundry tests, Python pytest, Next.js build, contract verification

---

## 3. Repository layout

```
.
├── README.md                 # This file
├── plan.md                   # Phase-by-phase build plan (read this next)
├── AGENTS.md                 # Operating rules for AI coding agents
├── docker-compose.yml        # One-command local dev environment
│
├── contracts/                # Foundry project
│   ├── foundry.toml
│   ├── src/
│   │   ├── ModelRegistry.sol
│   │   ├── StakingPool.sol
│   │   ├── VerificationOracle.sol
│   │   ├── RewardDistributor.sol
│   │   ├── tokens/
│   │   │   ├── FLT.sol       # Federated Learning Token (reward / stake)
│   │   │   └── GVT.sol       # Governance Token
│   │   └── interfaces/
│   ├── test/                 # Forge tests + fuzz tests
│   ├── script/               # Deployment scripts
│   └── deployments/          # Deployed addresses by chain
│
├── server/                   # Off-chain aggregator (FastAPI + Flower server)
│   ├── pyproject.toml
│   ├── src/
│   │   ├── api/              # FastAPI routes
│   │   ├── flower/           # Flower server strategy (CustomFedAvg with PoT verification)
│   │   ├── chain/            # web3.py contract wrappers
│   │   ├── ipfs/             # Pinata client
│   │   ├── pot/              # Proof-of-Training verification logic
│   │   └── models/           # Pydantic schemas, DB models
│   └── tests/
│
├── client/                   # Hospital client daemon (Flower client + local trainer)
│   ├── pyproject.toml
│   ├── src/
│   │   ├── flower_client.py  # Flower NumPyClient implementation
│   │   ├── trainers/         # ResNet18Trainer, TabularMLPTrainer
│   │   ├── data/             # FHIR loader, image loader, anonymization
│   │   ├── pot/              # PoT log capture and commitment
│   │   └── chain/            # Client-side web3 interaction (stake, commitPoT)
│   └── tests/
│
├── frontend/                 # Next.js 15 app
│   ├── package.json
│   ├── app/
│   │   ├── (marketing)/      # Public landing page
│   │   ├── (dashboard)/      # Authenticated app (wallet-gated)
│   │   │   ├── models/
│   │   │   ├── rounds/
│   │   │   ├── hospitals/
│   │   │   └── rewards/
│   │   └── api/              # Server actions, webhook handlers
│   ├── components/
│   │   ├── ui/               # shadcn primitives (button, card, dialog, ...)
│   │   ├── wallet/           # Coinbase Smart Wallet connector, status pill
│   │   ├── charts/           # Round progress, accuracy curves, gas costs
│   │   └── blocks/           # Higher-level compositions
│   ├── lib/
│   │   ├── wagmi.ts          # wagmi config, chain config
│   │   ├── contracts.ts      # typed contract clients (generated from ABIs)
│   │   └── ipfs.ts           # IPFS gateway helpers
│   └── public/
│
├── indexer/                  # Ponder project for on-chain event indexing
│   ├── ponder.config.ts
│   ├── ponder.schema.ts
│   ├── src/
│   │   └── index.ts          # Event handlers
│   └── abis/                 # Contract ABIs (synced from contracts/)
│
├── shared/                   # Cross-package shared types and constants
│   ├── abis/                 # Single source of truth for contract ABIs
│   ├── addresses.ts          # Deployed addresses by chain
│   └── types.ts              # Shared TypeScript types
│
├── scripts/                  # Cross-cutting utility scripts
│   ├── deploy-all.sh         # Deploy contracts → seed addresses → start services
│   ├── seed-demo-round.sh    # End-to-end smoke test against local stack
│   └── generate-abi-types.sh # ABI → TypeScript wagmi codegen
│
├── docs/                     # Long-form documentation
│   ├── architecture.md
│   ├── threat-model.md
│   ├── pot-protocol.md
│   ├── deployment-guide.md
│   └── api-reference.md
│
└── .github/
    └── workflows/
        ├── contracts.yml
        ├── server.yml
        ├── frontend.yml
        └── indexer.yml
```

---

## 4. Quickstart (humans)

```bash
# Prereqs: Node 20+, pnpm 9+, Python 3.11, Docker, Foundry, gh CLI
curl -L https://foundry.paradigm.xyz | bash && foundryup

# Clone and bootstrap
git clone <repo-url> onchain-fl && cd onchain-fl
pnpm install                       # installs JS/TS deps for frontend + indexer
make setup-python                  # creates .venvs for server/ and client/

# Start the local stack (Postgres, IPFS daemon, off-chain server, indexer)
docker-compose up -d

# Deploy contracts to local Anvil
make deploy-local

# Run the demo round (4 simulated hospital clients on MNIST)
make demo-round

# In another terminal, start the frontend
cd frontend && pnpm dev            # http://localhost:3000
```

For deploying to Base Sepolia, see `docs/deployment-guide.md`.

---

## 5. Quickstart (AI agents)

Read these three documents in order before writing any code:

1. **This README** (you're here) — what we're building and the stack
2. **`plan.md`** — the phased build plan with explicit acceptance criteria per phase
3. **`AGENTS.md`** — operating rules: how to scope tasks, commit, ask questions, run tests, hand off between Claude Code and Codex

When asked to implement a phase from `plan.md`, you must:

- Re-read the relevant section of `plan.md` and the linked design docs in `docs/`
- Stay strictly within the phase's scope; do not pre-implement future phases
- Write tests *before* or alongside implementation, not after
- Run the full test suite for your package before declaring the phase complete
- Update `docs/CHANGELOG.md` with a one-line summary of what changed
- Open a PR with the phase ID in the title (e.g., `[P3.2] Implement VerificationOracle.commitPoT`)

You do **not** have permission to:

- Change the chain (it's Base Sepolia, full stop)
- Swap the FL framework (it's Flower)
- Add a new top-level dependency without proposing it in the PR description and getting human approval
- Skip tests because "the function is simple"
- Implement features beyond the current phase's scope

---

## 6. Core architectural decisions (and why)

### Why Base Sepolia
Polygon was on the table early but Base offers (a) free gas sponsorship through Coinbase Smart Wallet on Base specifically — crucial for our non-crypto-native hospital users, (b) ~2s block times that keep round latency bounded, (c) the OP Stack EVM-equivalence so anything we deploy works identically on Base mainnet if we promote later, and (d) Coinbase's faucet and infrastructure backing reduces the risk of testnet deprecation.

### Why Flower over NVIDIA FLARE
FLARE is the production-scale choice for medical imaging but its setup complexity is high and its API surface is larger than we need. Flower's `NumPyClient` interface is small enough to teach to a new contributor in an afternoon, framework-agnostic (works with PyTorch, TF, JAX), and has good non-IID partitioning utilities baked in. FLARE remains a future migration target if we outgrow Flower.

### Why Coinbase Smart Wallet
Hospital IT staff are not going to install MetaMask. Coinbase Smart Wallet is the only major embedded wallet that combines (a) passkey-based authentication (no seed phrases), (b) automatic gas sponsorship on Base, (c) ERC-4337 smart accounts that let us batch transactions and recover from key loss, and (d) free for developers. Privy was a close second but its Stripe acquisition has introduced ecosystem lock-in concerns and it lacks Base-native gas sponsorship.

### Why on-chain commitments, off-chain aggregation
Putting model parameters on-chain is economically infeasible even on L2 (a 10 MB ResNet-18 state dict costs more than a year of Pinata). Putting the *aggregation* on-chain in a smart contract would require verifiable computation (zkML), which is still years from being practical for real models. The hybrid — clients commit PoT hashes on-chain *before* the aggregator sees their parameters, the aggregator publishes the new global model CID on-chain *after* aggregation, and slashed clients can be challenged via on-chain proofs — gives us the integrity guarantees we need at the cost we can afford.

### Why Ponder for indexing
The Graph protocol works but requires deploying a subgraph, which is heavyweight for a single-app project. Ponder gives us a TypeScript-native indexer that runs as a Node process, writes to Postgres, and exposes GraphQL — the frontend gets real-time updates over WebSockets and can query historical round data with SQL ergonomics.

---

## 7. Glossary

- **FedAvg** — Federated Averaging, the aggregation algorithm where the global model is a dataset-size-weighted average of client local models
- **PoT (Proof-of-Training)** — our hash-commitment scheme: clients commit a SHA-256 of their training log on-chain before submitting parameters; the off-chain aggregator verifies the commitment and runs statistical checks before accepting the submission
- **Round** — one full FedAvg iteration: model distribution → local training → parameter submission → PoT verification → aggregation → on-chain commit → reward distribution
- **Non-IID** — non-independently-and-identically-distributed; the realistic case where different hospitals see systematically different patient populations
- **FHIR** — Fast Healthcare Interoperability Resources, the HL7 standard for electronic health record exchange
- **Slashing** — destroying a portion of a client's staked tokens as punishment for failed PoT verification or detected misbehavior
- **FLT** — Federated Learning Token, the ERC-20 used for staking and rewards
- **GVT** — Governance Token, the ERC-20 used for protocol-parameter voting (deferred to a later phase)

---

## 8. Contact & contributing

This project is a B.Tech final-year thesis from the Department of ECE at Heritage Institute of Technology, Kolkata (Group 28). Direct project questions to the supervisor:

- **Prof. Md. Shahanawaz** — Department of ECE, HITK

For AI agents: do not file issues to the supervisor. Follow the agent escalation path in `AGENTS.md` §6.