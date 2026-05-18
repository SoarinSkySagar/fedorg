.PHONY: help setup setup-python test lint format deploy-local deploy-base-sepolia demo-round

PYTHON ?= $(shell uv python find 3.11 2>/dev/null || command -v python3.11 2>/dev/null || printf python3.11)
ANVIL_RPC ?= http://127.0.0.1:8545
ANVIL_PRIVATE_KEY ?= 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
ANVIL_AGGREGATOR_ADDRESS ?= 0x70997970C51812dc3A010C7d01b50e0d17dc79C8
ANVIL_BOOTSTRAP_RECIPIENTS ?= 0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC,0x90F79bf6EB2c4f870365E785982E1f101E93b906,0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65,0x9965507D1a55bcC2695C58ba16FB37d819B0A4dc
ANVIL_BOOTSTRAP_AMOUNT ?= 1000000000000000000000

help:
	@echo "Available targets:"
	@echo "  setup        Install JS/TS dependencies (pnpm install)"
	@echo "  setup-python Create Python virtualenvs for server/ and client/"
	@echo "  test         Run all test suites"
	@echo "  lint         Run all linters"
	@echo "  format       Run all formatters"
	@echo "  deploy-local Deploy contracts to local Anvil"
	@echo "  deploy-base-sepolia Deploy contracts to Base Sepolia and run verification helper"
	@echo "  demo-round   Run the four-hospital demo round against the local stack"

setup:
	pnpm install

setup-python:
	rm -rf server/.venv client/.venv
	$(PYTHON) -m venv server/.venv
	server/.venv/bin/python -m pip install --upgrade pip
	cd server && .venv/bin/python -m pip install -e ".[dev]"
	$(PYTHON) -m venv client/.venv
	client/.venv/bin/python -m pip install --upgrade pip
	cd client && .venv/bin/python -m pip install -e ".[dev]"

test:
	pnpm -r test
	cd contracts && forge test -vvv
	cd server && python -m pytest
	cd client && python -m pytest

lint:
	pnpm -r lint
	cd contracts && forge fmt --check
	cd server && ruff check . && mypy src
	cd client && ruff check . && mypy src

format:
	pnpm -r format
	cd contracts && forge fmt
	cd server && black .
	cd client && black .

deploy-local:
	@if ! nc -z 127.0.0.1 8545 >/dev/null 2>&1; then \
		mkdir -p .anvil; \
		nohup anvil --host 127.0.0.1 --port 8545 --chain-id 84532 > .anvil/anvil.log 2>&1 & \
		sleep 2; \
	fi
	cd contracts && DEPLOYER_PRIVATE_KEY=$(ANVIL_PRIVATE_KEY) AGGREGATOR_ADDRESS=$(ANVIL_AGGREGATOR_ADDRESS) BOOTSTRAP_RECIPIENTS=$(ANVIL_BOOTSTRAP_RECIPIENTS) BOOTSTRAP_AMOUNT=$(ANVIL_BOOTSTRAP_AMOUNT) forge script script/Deploy.s.sol --rpc-url $(ANVIL_RPC) --broadcast

deploy-base-sepolia:
	@test -n "$$BASE_SEPOLIA_RPC_URL" || (echo "BASE_SEPOLIA_RPC_URL is required" && exit 1)
	@test -n "$$DEPLOYER_PRIVATE_KEY" || (echo "DEPLOYER_PRIVATE_KEY is required" && exit 1)
	@test -n "$$AGGREGATOR_ADDRESS" || (echo "AGGREGATOR_ADDRESS is required" && exit 1)
	@test -n "$$BASESCAN_API_KEY" || (echo "BASESCAN_API_KEY is required" && exit 1)
	cd contracts && forge script script/Deploy.s.sol --rpc-url $$BASE_SEPOLIA_RPC_URL --broadcast
	cd contracts && forge script script/Verify.s.sol --rpc-url $$BASE_SEPOLIA_RPC_URL --ffi

demo-round:
	bash scripts/seed-demo-round.sh
