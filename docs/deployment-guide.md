# Deployment Guide

Onchain Federated Learning — `PoulavBhowmick03/fedorg`

This guide covers everything from a fresh clone to a fully operational production stack on Base Sepolia, Railway, and Vercel. Follow sections in order for a first deployment; individual sections are self-contained for re-deployments.

---

## 1. Prerequisites

All tools below must be present on your machine before running any command.

| Tool | Minimum version | Install |
|------|----------------|---------|
| Node.js | 20.x | https://nodejs.org |
| pnpm | 9.x | `npm install -g pnpm` |
| Python | 3.11.x | https://python.org/downloads |
| Foundry (`forge`, `cast`) | latest stable | `curl -L https://foundry.paradigm.xyz | bash && foundryup` |
| Docker + Docker Compose | Docker 24+ | https://docs.docker.com/get-docker |
| `jq` | 1.6+ | `brew install jq` / `apt install jq` |
| Railway CLI | latest | `npm install -g @railway/cli` |
| Vercel CLI | latest | `npm install -g vercel` |
| `gh` (GitHub CLI, optional) | latest | https://cli.github.com |

**Accounts and secrets you will need before deploying:**

- A funded Base Sepolia wallet (the deployer/aggregator: `0xC0296012Cfbb0e6DF5dA7158B65Dbc46DD9650e0`)
- A Basescan API key — https://basescan.org/myapikey
- Pinata API key + secret — https://app.pinata.cloud/keys
- A Railway account and project — https://railway.app
- A Vercel account linked to the GitHub repo — https://vercel.com

---

## 2. Local Development Setup

### 2.1 Clone and bootstrap

```bash
git clone https://github.com/PoulavBhowmick03/fedorg.git
cd fedorg
make setup
```

`make setup` runs four sub-steps in order:

1. `setup-env` — copies `.env.example` to `.env` (skipped if `.env` already exists)
2. `setup-node` — verifies Node 20+ and runs `pnpm install`
3. `setup-python` — creates `server/.venv` and `client/.venv` and installs all Python deps
4. `setup-contracts` — runs `forge install` inside `contracts/`

### 2.2 Fill in `.env`

Open `.env` in an editor. The only values required for local dev are pre-populated with safe Anvil defaults. Verify these are correct:

```
BASE_SEPOLIA_RPC_URL=https://sepolia.base.org
DEPLOYER_PRIVATE_KEY=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80   # Anvil key[0]
AGGREGATOR_ADDRESS=0x70997970C51812dc3A010C7d01b50e0d17dc79C8                           # Anvil key[1]
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/onchain_fl
PONDER_DATABASE_URL=postgresql://postgres:postgres@localhost:5432/ponder_dev
```

Leave `BASESCAN_API_KEY`, `PINATA_API_KEY`, `PINATA_SECRET_KEY`, and `AUTH_SECRET` blank for now; they are not needed for local dev.

### 2.3 Start infrastructure services

```bash
make services-up
```

This starts three Docker containers:

- **postgres** (port 5432) — shared database for server and indexer
- **ipfs / kubo** (ports 4001, 5001, 8080) — local IPFS node
- **anvil** (port 8545) — local EVM chain, chain ID 84532, 2-second block time

Wait for the healthcheck confirmation message before proceeding.

### 2.4 Deploy contracts to local Anvil

```bash
make deploy-local
```

This runs `forge script script/Deploy.s.sol` against Anvil and writes addresses to `contracts/deployments/31337.json`. It also runs `make regenerate-abis` automatically to keep `shared/abis/` and `indexer/abis/` up to date.

### 2.5 Start all dev processes

```bash
make start
```

This launches three foreground processes. Press `Ctrl-C` to stop all of them together.

| Process | URL |
|---------|-----|
| Next.js frontend | http://localhost:3000 |
| FastAPI aggregator server | http://localhost:8000 |
| Ponder indexer (GraphQL) | http://localhost:42069/graphql |

Alternatively, run them in the background with `make dev-services-start` and stop with `make dev-services-stop`. Logs go to `/tmp/onchain-fl-{frontend,indexer,server}.log`.

### 2.6 Run a demo federated learning round (optional)

```bash
make demo-round
```

Requires `cast` and `jq`. Seeds a 4-hospital round against the local stack.

### 2.7 Run all tests

```bash
make test
```

Runs Forge contract tests, pytest for server and client, TypeScript type-checks, and Ponder codegen validation.

---

## 3. Deploy Contracts to Base Sepolia

The contracts are already deployed at block 41684459 (2026-05-19). Use this section only for re-deployments or if you need to deploy to a fresh environment.

### 3.1 Set up a Cast keystore (recommended over raw private keys)

```bash
cast wallet import myaccount --interactive
```

Store the password in `~/.foundry/keystores/.myaccount.pass` (readable only by your user):

```bash
chmod 600 ~/.foundry/keystores/.myaccount.pass
```

### 3.2 Set required environment variables

Add these to your `.env` (or export them in the shell):

```
DEPLOYER_PRIVATE_KEY=<leave blank when using --account keystore>
BASE_SEPOLIA_RPC_URL=https://sepolia.base.org
BASESCAN_API_KEY=<your Basescan API key>
AGGREGATOR_ADDRESS=0xC0296012Cfbb0e6DF5dA7158B65Dbc46DD9650e0
```

### 3.3 Run the deployment

**Option A — via Make (recommended, has a confirmation prompt):**

```bash
make deploy-base-sepolia
```

You will be prompted to type `deploy base sepolia` to confirm before any broadcast happens.

**Option B — via Forge directly (using the Cast keystore):**

```bash
forge script script/Deploy.s.sol \
  --rpc-url https://sepolia.base.org \
  --account myaccount \
  --password-file ~/.foundry/keystores/.myaccount.pass \
  --sender 0xC0296012Cfbb0e6DF5dA7158B65Dbc46DD9650e0 \
  --broadcast
```

On success, addresses are written to `contracts/deployments/84532.json`.

### 3.4 Currently deployed addresses (Base Sepolia, chain ID 84532)

| Contract | Address |
|----------|---------|
| ModelRegistry | `0xcbdD0c607A15aE9CD51Aad51E979827382ef737A` |
| StakingPool | `0x289390469925E953545Ccc96a13D0b5408A835c0` |
| VerificationOracle | `0x0466c58d7955cFdfa9E2070077D2f5E26561b59E` |
| RewardDistributor | `0x73060181a87703C72dB3b147413c80de40576FB8` |
| FLT token | `0x2B239A0C87B7De3B86BADfE97301D84716B19F58` |
| GVT token | `0x392B9B12054C0E4E900752d63a77e1591aBBe234` |
| Deployer / Aggregator | `0xC0296012Cfbb0e6DF5dA7158B65Dbc46DD9650e0` |

Deployment block: **41684459**

### 3.5 Verify contracts on Basescan

If auto-verification failed during the deploy step (network timeout, etc.), re-run it:

```bash
make verify-base-sepolia
```

This calls `forge script script/Verify.s.sol` with your `BASESCAN_API_KEY`. Each contract should appear as "verified" at https://sepolia.basescan.org.

### 3.6 Regenerate ABIs after a re-deploy

After any re-deployment, re-generate the shared ABI files and frontend types before deploying other services:

```bash
make regenerate-all
```

---

## 4. Deploy Server to Railway

The aggregator server is a FastAPI (Python 3.11) application. It is deployed as a Docker service using `server/Dockerfile` and configured by `server/railway.toml`.

### 4.1 Create a Railway project and link the repo

```bash
railway login
railway init          # follow prompts to create or select a project
```

Alternatively, create the project at https://railway.app/new and note the project ID from the dashboard URL.

### 4.2 Add a service from the `server/` directory

In the Railway dashboard:

1. Click **New Service** > **GitHub Repo**.
2. Select `PoulavBhowmick03/fedorg`.
3. Set **Root Directory** to `server`.
4. Railway will detect `server/railway.toml` and use the `Dockerfile` automatically.

Or via CLI from the repo root:

```bash
cd server
railway up --service aggregator-server
```

### 4.3 Set environment variables in Railway

Navigate to the service's **Variables** tab and add:

| Variable | Value |
|----------|-------|
| `AGGREGATOR_PRIVATE_KEY` | Private key for `0xC0296012…` |
| `PINATA_API_KEY` | From Pinata dashboard |
| `PINATA_SECRET_KEY` | From Pinata dashboard |
| `DATABASE_URL` | PostgreSQL connection string (Railway Postgres plugin URL) |
| `MODEL_REGISTRY_ADDRESS` | `0xcbdD0c607A15aE9CD51Aad51E979827382ef737A` |
| `STAKING_POOL_ADDRESS` | `0x289390469925E953545Ccc96a13D0b5408A835c0` |
| `VERIFICATION_ORACLE_ADDRESS` | `0x0466c58d7955cFdfa9E2070077D2f5E26561b59E` |
| `REWARD_DISTRIBUTOR_ADDRESS` | `0x73060181a87703C72dB3b147413c80de40576FB8` |
| `BASE_SEPOLIA_RPC_URL` | `https://sepolia.base.org` |
| `AUTH_SECRET` | 32-byte random string: `openssl rand -base64 32` |
| `PORT` | `8000` (Railway injects this automatically; set it explicitly as a fallback) |

To add a Railway-managed Postgres database:

1. In the project, click **New** > **Database** > **Add PostgreSQL**.
2. Railway injects `DATABASE_URL` automatically into services within the same project. If not, copy the connection string from the database service's **Connect** tab.

### 4.4 Deploy

Railway redeploys automatically on every push to the linked branch. To trigger a manual deploy:

```bash
railway up --service aggregator-server
```

The service exposes port 8000. Railway provides a public HTTPS URL in the format `https://aggregator-server-<hash>.up.railway.app`. Note this URL — you will need it for the frontend `NEXT_PUBLIC_AGGREGATOR_URL`.

### 4.5 Confirm the server is healthy

```bash
curl https://<your-server-url>/health
# Expected: {"status": "ok"} or similar 200 response
```

The Railway healthcheck (`healthcheckPath = "/health"`, timeout 30 s) must pass before traffic is routed to the container.

---

## 5. Deploy Indexer to Railway

The Ponder indexer is a TypeScript/Node 20 application. It is deployed as a Docker service using `indexer/Dockerfile` and configured by `indexer/railway.toml`.

### 5.1 Add a service from the `indexer/` directory

In the Railway dashboard:

1. Click **New Service** > **GitHub Repo**.
2. Select `PoulavBhowmick03/fedorg`.
3. Set **Root Directory** to `indexer`.
4. Railway detects `indexer/railway.toml` automatically.

Or via CLI:

```bash
cd indexer
railway up --service ponder-indexer
```

### 5.2 Set environment variables in Railway

| Variable | Value |
|----------|-------|
| `DATABASE_URL` | Same Railway Postgres connection string as the server (or a separate DB) |
| `PONDER_RPC_URL_84532` | `https://sepolia.base.org` |
| `MODEL_REGISTRY_ADDRESS` | `0xcbdD0c607A15aE9CD51Aad51E979827382ef737A` |
| `STAKING_POOL_ADDRESS` | `0x289390469925E953545Ccc96a13D0b5408A835c0` |
| `VERIFICATION_ORACLE_ADDRESS` | `0x0466c58d7955cFdfa9E2070077D2f5E26561b59E` |
| `REWARD_DISTRIBUTOR_ADDRESS` | `0x73060181a87703C72dB3b147413c80de40576FB8` |
| `START_BLOCK` | `41684459` |
| `PORT` | `42069` |

`START_BLOCK=41684459` is critical. Setting it to 0 causes Ponder to scan from genesis, which will take hours and produce incorrect data on Base Sepolia.

The indexer exposes port 42069 with a GraphQL endpoint at `/graphql`. Railway provides a public HTTPS URL — note it for the frontend `NEXT_PUBLIC_INDEXER_GRAPHQL_URL`.

### 5.3 Confirm the indexer is healthy

```bash
curl https://<your-indexer-url>/health
# Expected: 200 OK
```

The Railway healthcheck (`healthcheckPath = "/health"`, timeout 60 s) allows extra time for Ponder's initial sync. Monitor logs in the Railway dashboard to confirm the indexer is processing blocks from 41684459 onward.

---

## 6. Deploy Frontend to Vercel

The frontend is a Next.js application. `vercel.json` at the repo root configures the build.

```json
{
  "installCommand": "pnpm install --frozen-lockfile",
  "buildCommand": "pnpm --filter frontend build",
  "outputDirectory": "frontend/.next",
  "framework": "nextjs"
}
```

### 6.1 Import the project into Vercel

1. Go to https://vercel.com/new.
2. Import `PoulavBhowmick03/fedorg` from GitHub.
3. Vercel detects `vercel.json` automatically. Confirm the framework is **Next.js** and the root directory is the repo root (not `frontend/`).

Or via CLI from the repo root:

```bash
vercel --prod
```

### 6.2 Set environment variables in Vercel

Navigate to the project's **Settings** > **Environment Variables** and add all `NEXT_PUBLIC_*` vars plus `AUTH_SECRET`.

| Variable | Value |
|----------|-------|
| `NEXT_PUBLIC_AGGREGATOR_URL` | Railway server URL (e.g., `https://aggregator-server-<hash>.up.railway.app`) |
| `NEXT_PUBLIC_INDEXER_GRAPHQL_URL` | Railway indexer URL + `/graphql` |
| `NEXT_PUBLIC_BASE_SEPOLIA_RPC_URL` | `https://sepolia.base.org` |
| `NEXT_PUBLIC_BASESCAN_URL` | `https://sepolia.basescan.org` |
| `NEXT_PUBLIC_MODEL_REGISTRY_ADDRESS` | `0xcbdD0c607A15aE9CD51Aad51E979827382ef737A` |
| `NEXT_PUBLIC_STAKING_POOL_ADDRESS` | `0x289390469925E953545Ccc96a13D0b5408A835c0` |
| `NEXT_PUBLIC_VERIFICATION_ORACLE_ADDRESS` | `0x0466c58d7955cFdfa9E2070077D2f5E26561b59E` |
| `NEXT_PUBLIC_REWARD_DISTRIBUTOR_ADDRESS` | `0x73060181a87703C72dB3b147413c80de40576FB8` |
| `AUTH_SECRET` | Same 32-byte random string used in the server |

`NEXT_PUBLIC_*` variables are embedded at build time. Any change to these values requires a new build and deploy.

### 6.3 Deploy

Vercel redeploys automatically on every push to the production branch (typically `main`). To trigger a manual production deploy:

```bash
vercel --prod
```

---

## 7. Post-Deploy Checklist

Run through each item after every deployment to production.

### 7.1 Verify contracts on Basescan

1. Open https://sepolia.basescan.org and search each contract address.
2. Confirm each contract page shows a green checkmark ("Contract Source Code Verified").
3. If any are unverified, run `make verify-base-sepolia` (requires `BASESCAN_API_KEY` in `.env`).

| Contract | Basescan link |
|----------|--------------|
| ModelRegistry | https://sepolia.basescan.org/address/0xcbdD0c607A15aE9CD51Aad51E979827382ef737A |
| StakingPool | https://sepolia.basescan.org/address/0x289390469925E953545Ccc96a13D0b5408A835c0 |
| VerificationOracle | https://sepolia.basescan.org/address/0x0466c58d7955cFdfa9E2070077D2f5E26561b59E |
| RewardDistributor | https://sepolia.basescan.org/address/0x73060181a87703C72dB3b147413c80de40576FB8 |

### 7.2 Smoke-test the server health endpoint

```bash
curl -s https://<your-server-url>/health | jq .
```

Expected response: HTTP 200 with a JSON body indicating the server is healthy. A non-200 or connection error means the server container failed to start — check Railway logs.

### 7.3 Test wallet sign-in on the frontend

1. Open the deployed Vercel URL in a browser.
2. Connect a wallet (MetaMask or any SIWE-compatible wallet) on Base Sepolia (chain ID 84532).
3. Sign the message when prompted.
4. Confirm you are redirected to the authenticated view without errors.

If sign-in fails, check that `AUTH_SECRET` is set and identical in both the server and Vercel environment variables.

### 7.4 Confirm the indexer is picking up events from the correct start block

1. Open the Railway dashboard for the `ponder-indexer` service and view logs.
2. Confirm a log line like `Syncing from block 41684459` appears near startup. Any block number lower than 41684459 means `START_BLOCK` is misconfigured.
3. Query the GraphQL endpoint to verify data is being indexed:

```bash
curl -s -X POST https://<your-indexer-url>/graphql \
  -H "Content-Type: application/json" \
  -d '{"query": "{ _meta { status } }"}' | jq .
```

4. After a few minutes, query for model registrations or staking events to confirm live data is flowing.

### 7.5 End-to-end connectivity check

Verify the frontend can reach both backend services:

- Open browser DevTools > Network tab.
- Navigate to the frontend and trigger a page that loads indexed data.
- Confirm requests to `NEXT_PUBLIC_AGGREGATOR_URL` and `NEXT_PUBLIC_INDEXER_GRAPHQL_URL` return 200.

---

## 8. Rollback and Re-deploy Notes

### 8.1 Rolling back the frontend

Vercel keeps a full deployment history. To roll back:

1. Go to the Vercel dashboard > **Deployments**.
2. Find the last known-good deployment and click **Promote to Production**.

No rebuild is required; Vercel instantly routes traffic to the selected build.

### 8.2 Rolling back the server or indexer on Railway

Railway does not have a one-click rollback. The fastest rollback is:

1. Identify the last known-good Git commit.
2. Push a revert commit to the production branch, or manually trigger a deploy of the target commit hash from the Railway dashboard (**Deployments** > select commit > **Redeploy**).

### 8.3 Re-deploying contracts

Smart contracts on Base Sepolia are immutable. There is no upgrade proxy in this codebase. A re-deploy produces new contract addresses.

After re-deploying contracts:

1. Update `contracts/deployments/84532.json` with the new addresses.
2. Run `make regenerate-all` to update all ABI and type files.
3. Update **all** environment variables that reference contract addresses in Railway (server, indexer) and Vercel (frontend).
4. Re-deploy server, indexer, and frontend in that order.
5. Update `START_BLOCK` in the indexer environment to the new deployment block number.
6. Trigger a full re-sync of the indexer by restarting the Railway service (the Ponder database will need to be cleared or a fresh database used to avoid stale data from old contract addresses).

### 8.4 Database migrations (server)

The server uses Alembic for schema migrations (`server/alembic/`). On a fresh database or after schema changes:

```bash
cd server
. .venv/bin/activate
alembic upgrade head
```

Railway runs the container directly from the Dockerfile. If migrations are not run automatically by the startup command, run them manually via Railway's **Shell** tab or add a release command in `railway.toml`.

### 8.5 Recovering from a failed deploy

If a Railway deploy fails the healthcheck (`/health` not returning 200 within the timeout):

1. Railway will retry up to 3 times (`restartPolicyMaxRetries = 3`) before stopping the service.
2. Check the deploy logs in the Railway dashboard for the root cause (missing env var, database connection refused, etc.).
3. Fix the configuration, then click **Redeploy** or push a fix commit.
4. The previous deployment continues serving traffic until the new one passes its healthcheck.

### 8.6 Forcing an indexer re-sync

If the indexer has indexed stale or incorrect data (e.g., after a contract re-deploy or wrong `START_BLOCK`):

1. Set `START_BLOCK` to the correct deployment block in the Railway environment variables.
2. Drop and recreate the Ponder database schema, or point the indexer at a fresh database.
3. Restart the indexer service. Ponder will begin syncing from `START_BLOCK`.

Note: a full re-sync from block 41684459 to the current head on Base Sepolia can take 10–30 minutes depending on event density and RPC rate limits.
