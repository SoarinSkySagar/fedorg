.PHONY: help setup setup-python test lint format deploy-local demo-round

PYTHON ?= $(shell uv python find 3.11 2>/dev/null || command -v python3.11 2>/dev/null || printf python3.11)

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
	cd contracts && forge script script/Deploy.s.sol --rpc-url $$ANVIL_RPC --broadcast

demo-round:
	bash scripts/seed-demo-round.sh
