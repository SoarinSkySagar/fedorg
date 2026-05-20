#!/usr/bin/env bash
# bootstrap.sh — Extracts the files needed to run fedorg from the Docker image.
#
# Usage (run from the directory where you want to set up):
#   docker run --rm -v "$(pwd):/out" yourusername/fedorg bash /app/scripts/bootstrap.sh
set -euo pipefail

OUT="${1:-/out}"

mkdir -p "$OUT/scripts" "$OUT/docker"

cp /app/docker-compose.yml "$OUT/docker-compose.yml"
cp /app/Makefile            "$OUT/Makefile"
cp /app/scripts/run-demo.sh "$OUT/scripts/run-demo.sh"
cp /app/docker/init-db.sh   "$OUT/docker/init-db.sh"
chmod +x "$OUT/scripts/run-demo.sh" "$OUT/docker/init-db.sh"

# Write .env if it doesn't already exist
if [ ! -f "$OUT/.env" ]; then
cat > "$OUT/.env" <<'EOF'
# Docker image to use for all app services
FEDORG_IMAGE=yourusername/fedorg:latest

# Absolute path to your chexpert-partitions directory
# Each partition_0..3 must contain NORMAL/ and PNEUMONIA/ subfolders
DATA_PATH=/path/to/chexpert-partitions
EOF
fi

echo ""
echo "✓ Files written to $OUT:"
echo "    docker-compose.yml"
echo "    Makefile"
echo "    scripts/run-demo.sh"
echo "    docker/init-db.sh"
echo "    .env  ← edit FEDORG_IMAGE and DATA_PATH"
echo ""
echo "  Next steps:"
echo "    1. Edit .env — set FEDORG_IMAGE and DATA_PATH"
echo "    2. make start"
echo "    3. bash scripts/run-demo.sh"
echo ""
