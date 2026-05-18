#!/usr/bin/env bash
# Setup script for a hospital client VM (Ubuntu 22.04, 2GB RAM).
# Run as: bash setup-client-vm.sh <hospital-index 1-4> <partition-dir>
set -euo pipefail

HOSPITAL_IDX=${1:?Usage: $0 <hospital-index> <partition-dir>}
PARTITION_DIR=${2:?Usage: $0 <hospital-index> <partition-dir>}

echo "=== Setting up Hospital $HOSPITAL_IDX client ==="

# System deps
apt-get update -qq
apt-get install -y --no-install-recommends \
  python3.11 python3.11-dev python3-pip git curl \
  libpq-dev build-essential

# Clone repo
if [ ! -d /opt/fedorg ]; then
  git clone https://github.com/PoulavBhowmick03/fedorg /opt/fedorg
else
  git -C /opt/fedorg pull
fi

# Install client
pip3 install -e /opt/fedorg/client

# Write env file template
cat > /opt/fedorg/client/.env.hospital${HOSPITAL_IDX} <<EOF
CLIENT_PRIVATE_KEY=                        # fund this address with testnet ETH + FLT
MODEL_REGISTRY_ADDRESS=                    # from deployments/84532.json
STAKING_POOL_ADDRESS=                      # from deployments/84532.json
VERIFICATION_ORACLE_ADDRESS=               # from deployments/84532.json
BASE_SEPOLIA_RPC_URL=https://sepolia.base.org
FLOWER_SERVER_HOST=aggregator.onchain-fl.app
FLOWER_SERVER_PORT=8080
DATASET_PATH=${PARTITION_DIR}
HOSPITAL_SALT=hospital-${HOSPITAL_IDX}-$(openssl rand -hex 8)
DATE_OFFSET_DAYS=$((RANDOM % 7 + 1))
LOG_LEVEL=INFO
EOF

echo ""
echo "=== Done. Next steps for Hospital $HOSPITAL_IDX ==="
echo "1. Edit /opt/fedorg/client/.env.hospital${HOSPITAL_IDX} — fill CLIENT_PRIVATE_KEY and contract addresses"
echo "2. Fund the wallet with testnet ETH: https://coinbase.com/faucets/base-ethereum-sepolia-faucet"
echo "3. Fund with FLT: the aggregator will distribute bootstrap FLT after deploy"
echo "4. Start the daemon:"
echo "   source /opt/fedorg/client/.env.hospital${HOSPITAL_IDX}"
echo "   python -m onchain_fl_client.daemon --hospital-id hospital-${HOSPITAL_IDX}"
