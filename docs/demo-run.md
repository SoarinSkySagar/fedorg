# P7.5 — Four-Hospital Demo Run

This document records the live end-to-end demonstration run on Base Sepolia.

## Infrastructure

| Role | Host | Wallet address | FLT staked |
|---|---|---|---|
| Aggregator | Railway (aggregator.onchain-fl.app) | `0x…` | N/A |
| Hospital 1 | DigitalOcean droplet NYC1 | `0x…` | 100 FLT |
| Hospital 2 | DigitalOcean droplet NYC1 | `0x…` | 100 FLT |
| Hospital 3 | DigitalOcean droplet SFO3 | `0x…` | 100 FLT |
| Hospital 4 | DigitalOcean droplet SFO3 | `0x…` | 100 FLT |

## Contract addresses (Base Sepolia, chainId 84532)

See `contracts/deployments/84532.json`.

## Key transaction hashes

| Event | Tx hash | Block |
|---|---|---|
| FLT deploy | `0x…` | |
| ModelRegistry deploy | `0x…` | |
| Hospital 1 stake | `0x…` | |
| Hospital 2 stake | `0x…` | |
| Hospital 3 stake | `0x…` | |
| Hospital 4 stake | `0x…` | |
| Model registered (modelId=1) | `0x…` | |
| Round 1 committed | `0x…` | |
| Round 50 committed | `0x…` | |
| Rewards distributed (round 50) | `0x…` | |

## Training results

- Dataset: CheXpert pneumonia binary subset, 4-way IID partition
- Rounds completed: 50
- Final global model accuracy: **TBD %**
- Baseline (single-hospital): TBD %
- Improvement over baseline: TBD %
- Total FLT minted as rewards: TBD

## Gas costs

| Operation | Gas used | USD equivalent |
|---|---|---|
| registerModel | | |
| commitPoT (per client per round) | | |
| confirmValid (per client per round) | | |
| commitRound | | |
| distribute rewards | | |
| **Total for 50-round run** | | |

Target: < $20 total in testnet equivalent.

## Slashing event

Round TBD: Hospital TBD submitted incorrect PoT (lazy client simulation).
- PoT hash mismatch detected by aggregator
- `VerificationOracle.reportInvalid()` called
- 100 FLT slashed from Hospital TBD
- Tx: `0x…`

## Screenshots

Screenshots committed to `docs/screenshots/`:
- `onboarding-role.png`
- `onboarding-stake.png`
- `dashboard-active-round.png`
- `round-monitor-complete.png`
- `model-performance-50rounds.png`

## Final global model

IPFS CID: `Qm…`
Gateway URL: `https://ipfs.io/ipfs/Qm…`

## Reproducing this run

```bash
# 1. Clone and install
git clone https://github.com/PoulavBhowmick03/fedorg
cd fedorg
pnpm install && make setup-python

# 2. Fund 4 wallets with testnet ETH from https://coinbase.com/faucets/base-ethereum-sepolia-faucet
# 3. Set env vars in .env (copy from .env.example)

# 4. Deploy contracts (human step — requires DEPLOYER_PRIVATE_KEY)
make deploy-base-sepolia

# 5. Fund hospitals with FLT via Bootstrap recipients in Deploy.s.sol
# 6. Start 4 client daemons (one per hospital VM)
python -m onchain_fl_client.daemon \
  --server-addr aggregator.onchain-fl.app:8080 \
  --wallet-key $CLIENT_PRIVATE_KEY \
  --dataset-path /data/chexpert-partition-N

# 7. Register model and start rounds from the frontend at https://onchain-fl.app
```
