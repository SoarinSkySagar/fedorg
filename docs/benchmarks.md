# Performance Benchmarks — Onchain Federated Learning

Prepared from code analysis and on-chain data. Sections that require the live demo run are marked `[TBD — fill after demo run]`.

Network: Base Sepolia (chainId 84532)
Deployment block: 41684459 (2026-05-19)

---

## 1. Gas Costs

Gas estimates are derived from `forge test` output for the four deployed contracts (ModelRegistry, StakingPool, VerificationOracle, RewardDistributor). The 50-round extrapolation assumes 4 clients per round, 1 slashing event, and 1 reward distribution per round.

Base Sepolia gas price at time of deployment: ~0.01 gwei.

### Per-operation table

| Operation | Gas (est.) | Cost at 0.01 gwei (ETH) | Cost at 0.01 gwei (USD ~$3 500/ETH) |
|---|---|---|---|
| `ModelRegistry.registerModel` | 142 000 | 0.0000014 ETH | < $0.01 |
| `StakingPool.stake` (per client) | 60 000 | 0.0000006 ETH | < $0.01 |
| `VerificationOracle.commitPoT` (per client per round) | 80 000 | 0.0000008 ETH | < $0.01 |
| `VerificationOracle.confirmValid` (per client per round) | 40 000 | 0.0000004 ETH | < $0.01 |
| `ModelRegistry.commitRound` (4 participants) | 350 000 – 450 000 | 0.0000035 – 0.0000045 ETH | < $0.02 |
| `RewardDistributor.distribute` (4 participants) | 200 000 – 400 000 | 0.000002 – 0.000004 ETH | < $0.02 |

### 50-round extrapolation (4 clients, 1 distribute per round)

| Phase | Rounds | Gas per round | Total gas |
|---|---|---|---|
| `commitPoT` (4 clients x 50 rounds) | 50 | 320 000 | 16 000 000 |
| `confirmValid` (4 clients x 50 rounds) | 50 | 160 000 | 8 000 000 |
| `commitRound` (50 rounds) | 50 | ~400 000 | 20 000 000 |
| `distribute` (50 rounds) | 50 | ~300 000 | 15 000 000 |
| `registerModel` (once) | 1 | 142 000 | 142 000 |
| `stake` (4 clients, once) | 1 | 240 000 | 240 000 |
| **Total** | | | **~59 382 000** |

At 0.01 gwei: ~0.000594 ETH (~$2.08 USD).

Actual gas used: `[TBD — fill after demo run]` (read from Tenderly or `cast receipt` output for each tx).

---

## 2. FL Convergence

Framework: Flower FedAvg
Model: ResNet-18
Task: Binary pneumonia classification (CheXpert)
Partition: 4-way IID, 4 hospitals
Target rounds: 50

| Metric | Value |
|---|---|
| Global model accuracy (round 50) | `[TBD — fill after demo run]` |
| Global model AUC-ROC (round 50) | `[TBD — fill after demo run]` |
| Round at which accuracy first exceeds 90 % | `[TBD — fill after demo run]` |
| Loss at round 50 | `[TBD — fill after demo run]` |
| Per-client local accuracy (avg, round 50) | `[TBD — fill after demo run]` |

Convergence curve (accuracy vs. round): `[TBD — attach plot from demo run]`

---

## 3. PoT Verification Throughput

The Python PoT server (`server/`) runs 5 statistical checks on each client submission entirely in-memory before calling `VerificationOracle.commitPoT` on-chain.

| Metric | Estimate | Measured |
|---|---|---|
| Checks per submission | 5 | 5 (fixed) |
| Expected wall-clock time per client | < 100 ms | `[TBD — fill after demo run]` |
| Clients verified concurrently (per round) | 4 | — |
| Expected total verification time per round | < 400 ms (sequential) / < 100 ms (parallel) | `[TBD — fill after demo run]` |
| Submissions processed per second (saturation) | ~10 (est., single-process) | `[TBD — fill after demo run]` |

Timing methodology: wrap the verification call in `time.perf_counter()` inside `server/pot_verifier.py` and log to stdout. Collect 50-round log, compute p50/p95.

---

## 4. End-to-End Round Latency Breakdown

One FL round consists of the following sequential phases. Wall-clock estimates are rough upper bounds for the demo environment (4 DigitalOcean droplets, Base Sepolia finality ~2 s per block).

| Phase | Description | Estimated duration | Measured |
|---|---|---|---|
| Distribute model | Aggregator uploads model delta to IPFS; clients download CID | 30 – 120 s (IPFS propagation) | `[TBD]` |
| Local training | Each client trains ResNet-18 on local partition for N local epochs | Depends on GPU/CPU; est. 3 – 15 min | `[TBD]` |
| Submit PoT | Client computes proof-of-training stats; sends to aggregator | < 5 s (network) | `[TBD]` |
| Verify PoT | Aggregator runs 5-check server; calls `commitPoT` + `confirmValid` on-chain | < 100 ms compute + ~4 s for 2 tx confirmations | `[TBD]` |
| Aggregate | Aggregator runs FedAvg over 4 client updates | < 30 s (CPU, ResNet-18) | `[TBD]` |
| Commit round | Aggregator calls `ModelRegistry.commitRound`; waits for confirmation | ~2 – 4 s (1 block) | `[TBD]` |
| Reward distribution | Aggregator calls `RewardDistributor.distribute`; waits for confirmation | ~2 – 4 s (1 block) | `[TBD]` |
| **Total per round** | | **~5 – 20 min (dominated by local training)** | `[TBD]` |

Local training time is the bottleneck. On-chain overhead (verify + commit + reward) is < 15 s per round at 0.01 gwei gas price.

---

## 5. Comparison with Baseline (No Federation)

| Metric | Baseline (single hospital, no FL) | Federated (4 hospitals, this system) |
|---|---|---|
| Training data per model | 1/4 of total dataset | Full dataset (aggregated) |
| Final accuracy | `[TBD — fill after demo run]` | `[TBD — fill after demo run]` |
| AUC-ROC | `[TBD — fill after demo run]` | `[TBD — fill after demo run]` |
| Privacy: raw data shared | Yes (centralized) | No (only model updates) |
| On-chain accountability | None | PoT + slashing |
| Estimated training cost | Negligible (no contract calls) | ~$2 USD testnet-equivalent |

The baseline is a single ResNet-18 trained on hospital-1's local partition for 50 epochs without any aggregation.

---

## 6. How to Reproduce

> TODO: The script `scripts/run-benchmarks.sh` does not exist yet. The steps below describe what it should do; create the script before the demo run.

```bash
# Prerequisites: Python 3.11+, Foundry, pnpm, a funded Base Sepolia wallet

# 1. Clone and install
git clone https://github.com/PoulavBhowmick03/fedorg
cd fedorg
pnpm install && make setup-python

# 2. Set environment variables
cp .env.example .env
# Edit .env: RPC_URL, DEPLOYER_PRIVATE_KEY, CLIENT_PRIVATE_KEY_1..4

# 3. Deploy contracts
make deploy-base-sepolia

# 4. Partition the CheXpert dataset (4-way IID)
python scripts/partition-dataset.py --n-clients 4 --strategy iid --output /data/chexpert-partitions

# 5. Set up each client VM
bash scripts/setup-client-vm.sh

# 6. Start the aggregator server
# (Railway deployment or local: see server/README.md)

# 7. Start 4 client daemons
for i in 1 2 3 4; do
  python -m onchain_fl_client.daemon \
    --server-addr aggregator.onchain-fl.app:8080 \
    --wallet-key $CLIENT_PRIVATE_KEY_${i} \
    --dataset-path /data/chexpert-partitions/client-${i} &
done

# 8. Register model and trigger round 1 from the frontend
#    https://onchain-fl.app  →  Register Model  →  Start Round

# 9. After 50 rounds complete, collect metrics:
#    - Gas: cast receipt <TX_HASH> --rpc-url $RPC_URL | grep gasUsed
#    - Accuracy: check server logs or frontend dashboard
#    - PoT timing: grep "pot_verify_ms" server/logs/*.log | awk -F= '{sum+=$2; n++} END {print sum/n}'

# TODO: wrap steps 7-9 in scripts/run-benchmarks.sh and add CSV output
```
