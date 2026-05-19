#!/usr/bin/env bash
# seed-demo-round.sh — End-to-end smoke test for the local dev stack.
#
# What this script does:
#   1. Verifies prerequisites (cast, jq, Anvil reachable)
#   2. Optionally re-deploys contracts to local Anvil
#   3. Has four simulated hospital wallets stake native ETH
#   4. Registers a demo ML model (chest X-ray classifier)
#   5. Prints a summary of on-chain state
#
# Usage:
#   bash scripts/seed-demo-round.sh
#   REDEPLOY=1 bash scripts/seed-demo-round.sh   # force fresh deploy
#
# Prerequisites:
#   make services-up   (Postgres, IPFS, Anvil)
#   cast / forge       (Foundry toolchain)
#   jq                 (JSON parsing)
#
set -euo pipefail

# ── Colour helpers ──────────────────────────────────────────────────────────
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
BOLD='\033[1m'
NC='\033[0m'

info()    { echo -e "${CYAN}  ▸ $*${NC}"; }
success() { echo -e "${GREEN}  ✓ $*${NC}"; }
warn()    { echo -e "${YELLOW}  ⚠ $*${NC}"; }
die()     { echo -e "${RED}  ✗ ERROR: $*${NC}" >&2; exit 1; }

# ── Configuration ───────────────────────────────────────────────────────────
ANVIL_RPC="${ANVIL_RPC:-http://127.0.0.1:8545}"
DEPLOY_JSON="${DEPLOY_JSON:-contracts/deployments/31337.json}"
REDEPLOY="${REDEPLOY:-0}"

# Anvil[0] — deployer / owner
DEPLOYER_KEY="0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80"
DEPLOYER_ADDR="0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266"

# Anvil[1] — aggregator
AGGREGATOR_ADDR="0x70997970C51812dc3A010C7d01b50e0d17dc79C8"

# Four hospital wallets (Anvil[2-5])
HOSPITAL_KEYS=(
  "0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a"
  "0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6"
  "0x47e179ec197488593b187f80a00eb0da91f1b9d0b13f8733639f19c30a34926b"
  "0x8b3a350cf5c34c9194ca85829a2df0ec3153be0318b5e2d3348e872092edffba"
)
HOSPITAL_ADDRS=(
  "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC"
  "0x90F79bf6EB2c4f870365E785982E1f101E93b906"
  "0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65"
  "0x9965507D1a55bcC2695C58ba16FB37d819B0A4dc"
)
HOSPITAL_NAMES=("Hospital A" "Hospital B" "Hospital C" "Hospital D")

STAKE_AMOUNT="0.1ether"

# ── Step 0: Prerequisites ────────────────────────────────────────────────────
echo ""
echo -e "${BOLD}╔══════════════════════════════════════════════════════════╗${NC}"
echo -e "${BOLD}║     Onchain FL — Demo Round Seeder                       ║${NC}"
echo -e "${BOLD}╚══════════════════════════════════════════════════════════╝${NC}"
echo ""

command -v cast >/dev/null 2>&1 || die "cast not found. Install Foundry: curl -L https://foundry.paradigm.xyz | bash && foundryup"
command -v jq   >/dev/null 2>&1 || die "jq not found. Install: https://stedolan.github.io/jq"

info "Checking Anvil at ${ANVIL_RPC}…"
cast block-number --rpc-url "${ANVIL_RPC}" >/dev/null 2>&1 \
  || die "Anvil not reachable at ${ANVIL_RPC}. Run 'make services-up' first."
success "Anvil is reachable (block $( cast block-number --rpc-url "${ANVIL_RPC}" ))"

# ── Step 1: Deploy (or load existing deployment) ──────────────────────────────
if [ "${REDEPLOY}" = "1" ] || [ ! -f "${DEPLOY_JSON}" ]; then
  echo ""
  echo -e "${BOLD}▶ Step 1: Deploying contracts to local Anvil…${NC}"
  cd contracts
  DEPLOYER_PRIVATE_KEY="${DEPLOYER_KEY}" \
  AGGREGATOR_ADDRESS="${AGGREGATOR_ADDR}" \
  BOOTSTRAP_RECIPIENTS="$(IFS=','; echo "${HOSPITAL_ADDRS[*]}")" \
  BOOTSTRAP_AMOUNT="1000000000000000000000" \
  forge script script/Deploy.s.sol \
    --rpc-url "${ANVIL_RPC}" \
    --broadcast \
    --quiet 2>&1 | tail -5
  cd ..
  success "Contracts deployed."
else
  echo ""
  echo -e "${BOLD}▶ Step 1: Loading existing deployment from ${DEPLOY_JSON}${NC}"
  success "Using existing deployment (set REDEPLOY=1 to force redeploy)"
fi

# Load addresses
MODEL_REGISTRY=$(jq -r '.ModelRegistry' "${DEPLOY_JSON}")
STAKING_POOL=$(jq -r '.StakingPool'    "${DEPLOY_JSON}")
FLT=$(jq -r '.FLT'                     "${DEPLOY_JSON}")
REWARD_DISTRIBUTOR=$(jq -r '.RewardDistributor' "${DEPLOY_JSON}")

echo ""
echo -e "  ModelRegistry:     ${CYAN}${MODEL_REGISTRY}${NC}"
echo -e "  StakingPool:       ${CYAN}${STAKING_POOL}${NC}"
echo -e "  FLT:               ${CYAN}${FLT}${NC}"
echo -e "  RewardDistributor: ${CYAN}${REWARD_DISTRIBUTOR}${NC}"

# ── Step 2: Hospital wallets stake native ETH ──────────────────────────────────
echo ""
echo -e "${BOLD}▶ Step 2: Staking ${STAKE_AMOUNT} ETH for each hospital wallet…${NC}"

for i in "${!HOSPITAL_ADDRS[@]}"; do
  addr="${HOSPITAL_ADDRS[$i]}"
  key="${HOSPITAL_KEYS[$i]}"
  name="${HOSPITAL_NAMES[$i]}"

  existing=$(cast call "${STAKING_POOL}" "stakes(address)(uint256)" "${addr}" --rpc-url "${ANVIL_RPC}" 2>/dev/null || echo "0")
  if [ "${existing}" != "0" ]; then
    warn "${name} (${addr:0:10}…) already has a stake — skipping"
    continue
  fi

  cast send "${STAKING_POOL}" "stake()" \
    --rpc-url "${ANVIL_RPC}" \
    --private-key "${key}" \
    --value "${STAKE_AMOUNT}" \
    --quiet 2>/dev/null \
    || die "Stake failed for ${name}"

  staked=$(cast call "${STAKING_POOL}" "stakes(address)(uint256)" "${addr}" --rpc-url "${ANVIL_RPC}")
  staked_eth=$(cast from-wei "${staked}" 2>/dev/null || echo "${staked}")
  success "${name} staked — balance: ${staked_eth} ETH"
done

# ── Step 3: Register a demo model ─────────────────────────────────────────────
echo ""
echo -e "${BOLD}▶ Step 3: Registering demo model (Chest X-Ray Classifier v1)…${NC}"

# Check if a model already exists to stay idempotent
existing_id=$(cast call "${MODEL_REGISTRY}" "nextModelId()(uint256)" \
  --rpc-url "${ANVIL_RPC}" 2>/dev/null || echo "0")

if [ "${existing_id}" != "0" ]; then
  warn "Model(s) already registered (nextModelId=${existing_id}). Skipping registration."
  MODEL_ID=$((existing_id - 1))
else
  cast send "${MODEL_REGISTRY}" \
    "registerModel(string,string)(uint256)" \
    "ResNet-18 backbone, 2-layer classification head, 224x224 RGB input" \
    "accuracy" \
    --rpc-url "${ANVIL_RPC}" \
    --private-key "${DEPLOYER_KEY}" \
    --quiet 2>/dev/null \
    || die "registerModel failed"

  MODEL_ID=$(cast call "${MODEL_REGISTRY}" "nextModelId()(uint256)" --rpc-url "${ANVIL_RPC}")
  MODEL_ID=$((MODEL_ID - 1))
  success "Model registered with id=${MODEL_ID}"
fi

# ── Step 4: Check FLT bootstrap balances ──────────────────────────────────────
echo ""
echo -e "${BOLD}▶ Step 4: Checking FLT token balances…${NC}"

for i in "${!HOSPITAL_ADDRS[@]}"; do
  addr="${HOSPITAL_ADDRS[$i]}"
  name="${HOSPITAL_NAMES[$i]}"
  bal=$(cast call "${FLT}" "balanceOf(address)(uint256)" "${addr}" --rpc-url "${ANVIL_RPC}" 2>/dev/null || echo "0")
  bal_flt=$(cast from-wei "${bal}" 2>/dev/null || echo "${bal}")
  info "${name}: ${bal_flt} FLT"
done

# ── Summary ───────────────────────────────────────────────────────────────────
echo ""
echo -e "${BOLD}╔══════════════════════════════════════════════════════════╗${NC}"
echo -e "${BOLD}║  Demo round seeded successfully!                         ║${NC}"
echo -e "${BOLD}╚══════════════════════════════════════════════════════════╝${NC}"
echo ""
echo -e "  Chain:            Local Anvil (chain-id 31337)"
echo -e "  ModelRegistry:    ${CYAN}${MODEL_REGISTRY}${NC}"
echo -e "  Demo model ID:    ${CYAN}${MODEL_ID}${NC}"
echo -e "  Hospitals staked: ${GREEN}${#HOSPITAL_ADDRS[@]}${NC}"
echo ""
echo -e "  ${BOLD}Next steps:${NC}"
echo -e "  1. Start the aggregator server:   make dev-server"
echo -e "  2. Start the Ponder indexer:      make dev-indexer"
echo -e "  3. Open the frontend:             make dev-frontend  →  http://localhost:3000"
echo -e "  4. Sign in with a hospital passkey and browse the dashboard."
echo ""
echo -e "  To run a full FL round with the Python client:"
echo -e "    DATASET_PATH=/path/to/mnist CLIENT_PRIVATE_KEY=<key> make dev-client"
echo ""
