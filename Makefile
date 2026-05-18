.PHONY: help setup setup-python test lint format deploy-local demo-round

help:
	@echo "Available targets:"
	@echo "  setup        Install JS/TS dependencies (pnpm install)"
	@echo "  setup-python Create Python virtualenvs for server/ and client/"
	@echo "  test         Run all test suites"
	@echo "  lint         Run all linters"
	@echo "  format       Run all formatters"
	@echo "  deploy-local Deploy contracts to local Anvil"
	@echo "  demo-round   Run the four-hospital demo round against the local stack"

setup:
	pnpm install

setup-python:
	@echo "Run after P1.3"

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
	cd contracts && forge script script/Deploy.s.sol --rpc-url $$ANVIL_RPC --broadcast

demo-round:
	bash scripts/seed-demo-round.sh
