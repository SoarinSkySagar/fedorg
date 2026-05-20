# Onchain FL — repository Makefile
# See README.md for usage. Run `make` or `make help` for a full target list.

SHELL        := /bin/bash
.SHELLFLAGS  := -ec
.DEFAULT_GOAL := help

# Load .env if it exists (never fails on missing)
ifneq (,$(wildcard .env))
    include .env
    export
endif

# ─── Tool aliases ──────────────────────────────────────────────────────────────

PYTHON ?= $(shell python3.11 -c 'import os, sys; print(os.path.realpath(sys.executable))' 2>/dev/null || echo python3.11)
PNPM   ?= pnpm
FORGE  ?= forge
CAST   ?= cast

# ─── Local Anvil defaults (anvil[0] / anvil[1] keys) ─────────────────────────

ANVIL_RPC                  ?= http://127.0.0.1:8545
ANVIL_PRIVATE_KEY          ?= 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
ANVIL_AGGREGATOR_ADDRESS   ?= 0x70997970C51812dc3A010C7d01b50e0d17dc79C8

# ─── Misc ─────────────────────────────────────────────────────────────────────

PID_DIR   := .make-pids
CONTRACTS := ModelRegistry StakingPool VerificationOracle RewardDistributor

# ─── Reusable macros ──────────────────────────────────────────────────────────

# $(call check_tool,<binary>,<install hint>)
define check_tool
@command -v $(1) >/dev/null 2>&1 || { echo "ERROR: '$(1)' not found. $(2)"; exit 1; }
endef

# $(call require_env,VAR_NAME)
define require_env
@if [ -z "$${$(1)}" ]; then echo "ERROR: $(1) is not set. Add it to your .env file."; exit 1; fi
endef

# ─────────────────────────────────────────────────────────────────────────────
##@ Discovery

.PHONY: help
help: ## Show this help
	@awk 'BEGIN {FS = ":.*##"; printf "\nUsage:\n  make \033[36m<target>\033[0m\n"} \
	  /^[a-zA-Z_0-9-]+:.*?##/ { printf "  \033[36m%-30s\033[0m %s\n", $$1, $$2 } \
	  /^##@/ { printf "\n\033[1m%s\033[0m\n", substr($$0, 5) }' $(MAKEFILE_LIST)

# ─────────────────────────────────────────────────────────────────────────────
##@ Setup

.PHONY: setup setup-node setup-python setup-contracts setup-env

setup: setup-env setup-node setup-python setup-contracts ## Bootstrap everything needed after a fresh clone
	@echo ""
	@echo "✓ Setup complete."
	@echo "  Next: make services-up && make deploy-local && make demo-round"

setup-node: ## Verify Node ≥20 and pnpm, then install all JS/TS deps
	$(call check_tool,node,https://nodejs.org — Node 20+ required)
	$(call check_tool,pnpm,npm install -g pnpm)
	@node --version | grep -qE '^v(2[0-9]|[3-9][0-9])' \
	  || { echo "ERROR: Node 20+ required; got $$(node --version)"; exit 1; }
	$(PNPM) install

setup-python: ## Create Python 3.11 venvs for server/ and client/ and install deps
	$(call check_tool,python3.11,https://www.python.org/downloads — Python 3.11 required)
	rm -rf server/.venv client/.venv
	$(PYTHON) -m venv server/.venv
	server/.venv/bin/python -m pip install --quiet --upgrade pip
	cd server && .venv/bin/python -m pip install --quiet -e ".[dev]"
	$(PYTHON) -m venv client/.venv
	client/.venv/bin/python -m pip install --quiet --upgrade pip
	cd client && .venv/bin/python -m pip install --quiet -e ".[dev]"
	@echo "✓ Python environments ready: server/.venv  client/.venv"

setup-contracts: ## Verify Foundry is installed and run forge install
	$(call check_tool,forge,curl -L https://foundry.paradigm.xyz | bash && foundryup)
	cd contracts && $(FORGE) install

setup-env: ## Copy .env.example → .env (idempotent; never overwrites existing .env)
	@if [ ! -f .env ]; then \
	  cp .env.example .env; \
	  echo "✓ Created .env from .env.example — fill in any blank values before running services."; \
	else \
	  echo "  .env already exists — skipping (not overwritten)."; \
	fi

# ─────────────────────────────────────────────────────────────────────────────
##@ Dev

.PHONY: dev services-up services-down services-restart services-logs
.PHONY: dev-frontend dev-server dev-indexer dev-flower dev-client
.PHONY: dev-services-start dev-services-stop start

start: ## Start frontend + server + Flower + indexer together (foreground; Ctrl-C stops all)
	@test -f server/.venv/bin/activate \
	  || { echo "ERROR: server/.venv not found. Run 'make setup-python' first."; exit 1; }
	@nc -z 127.0.0.1 5432 >/dev/null 2>&1 \
	  || { echo "ERROR: Postgres is not reachable. Run 'make services-up' first."; exit 1; }
	@echo ""
	@echo "  Starting  frontend  → http://localhost:3000"
	@echo "  Starting  server    → http://localhost:8000"
	@echo "  Starting  Flower    → localhost:8080"
	@echo "  Starting  indexer   → http://localhost:42069/graphql"
	@echo ""
	@echo "  Press Ctrl-C to stop all processes."
	@echo ""
	@trap 'kill 0' EXIT INT TERM; \
	  (cd frontend && $(PNPM) dev 2>&1 | sed 's/^/[frontend] /') & \
	  (cd indexer  && $(PNPM) dev 2>&1 | sed 's/^/[indexer]  /') & \
	  (. server/.venv/bin/activate && cd server && \
	    python -m onchain_fl_server.flower --model-id $${MODEL_ID:-0} --num-rounds $${NUM_ROUNDS:-50} --min-clients $${MIN_CLIENTS:-4} 2>&1 | sed 's/^/[flower]   /') & \
	  (. server/.venv/bin/activate && cd server && \
	    uvicorn onchain_fl_server.api.app:app --host 0.0.0.0 --port 8000 --reload 2>&1 | sed 's/^/[server]   /') & \
	  wait

dev: services-up deploy-local dev-services-start ## Bring up the full local stack (services + contracts + all dev processes)
	@echo ""
	@echo "✓ Full dev stack running."
	@echo "  Frontend : http://localhost:3000"
	@echo "  Server   : http://localhost:8000"
	@echo "  Flower   : localhost:8080"
	@echo "  Indexer  : http://localhost:42069/graphql"
	@echo ""
	@echo "  Stop background processes with: make dev-services-stop"

services-up: ## Start Postgres, IPFS, and Anvil via docker compose; waits for healthchecks
	$(call check_tool,docker,https://docs.docker.com/get-docker)
	docker compose up -d postgres ipfs anvil
	@echo -n "  Waiting for Postgres to be healthy"
	@for i in $$(seq 1 30); do \
	  docker compose exec -T postgres pg_isready -U postgres >/dev/null 2>&1 && echo " ✓" && exit 0; \
	  echo -n "."; sleep 2; \
	done; \
	echo ""; echo "ERROR: Postgres did not become healthy in time"; exit 1
	@docker compose exec -T postgres sh -c 'psql -U postgres -tAc "SELECT 1 FROM pg_database WHERE datname = '\''ponder_dev'\''" | grep -q 1 || createdb -U postgres ponder_dev'

services-down: ## Stop all docker compose services
	docker compose down

services-restart: services-down services-up ## Restart all docker compose services

services-logs: ## Tail docker compose logs for all services
	docker compose logs -f

dev-frontend: ## Start Next.js dev server (foreground; http://localhost:3000)
	cd frontend && $(PNPM) dev

dev-server: ## Start FastAPI aggregator with live reload (foreground; http://localhost:8000)
	@test -f server/.venv/bin/activate \
	  || { echo "ERROR: server/.venv not found. Run 'make setup-python' first."; exit 1; }
	. server/.venv/bin/activate && cd server \
	  && uvicorn onchain_fl_server.api.app:app --host 0.0.0.0 --port 8000 --reload

dev-indexer: ## Start Ponder indexer in dev mode (foreground; http://localhost:42069)
	cd indexer && $(PNPM) dev

dev-flower: ## Start Flower aggregation server (foreground; localhost:8080)
	@test -f server/.venv/bin/activate \
	  || { echo "ERROR: server/.venv not found. Run 'make setup-python' first."; exit 1; }
	. server/.venv/bin/activate && cd server \
	  && python -m onchain_fl_server.flower \
	    --model-id $${MODEL_ID:-0} \
	    --num-rounds $${NUM_ROUNDS:-50} \
	    --min-clients $${MIN_CLIENTS:-4}

dev-client: ## Start a single hospital client daemon (requires CLIENT_PRIVATE_KEY and DATASET_PATH in env)
	$(call require_env,CLIENT_PRIVATE_KEY)
	$(call require_env,DATASET_PATH)
	@test -f client/.venv/bin/activate \
	  || { echo "ERROR: client/.venv not found. Run 'make setup-python' first."; exit 1; }
	. client/.venv/bin/activate && python -m onchain_fl_client.daemon \
	  --server-addr $${SERVER_ADDR:-localhost:8080} \
	  --wallet-key-env CLIENT_PRIVATE_KEY \
	  --dataset-path $${DATASET_PATH} \
	  --model-type $${MODEL_TYPE:-resnet18}

dev-services-start: ## Launch server, indexer, and frontend as background processes; PIDs written to .make-pids/
	@mkdir -p $(PID_DIR)
	@echo "  Starting frontend (Next.js)…"
	@(cd frontend && $(PNPM) dev >> /tmp/onchain-fl-frontend.log 2>&1) & echo $$! > $(PID_DIR)/frontend.pid
	@echo "  Starting indexer (Ponder)…"
	@(cd indexer && $(PNPM) dev >> /tmp/onchain-fl-indexer.log 2>&1) & echo $$! > $(PID_DIR)/indexer.pid
	@echo "  Starting Flower…"
	@(. server/.venv/bin/activate && cd server \
	  && python -m onchain_fl_server.flower \
	    --model-id $${MODEL_ID:-0} \
	    --num-rounds $${NUM_ROUNDS:-50} \
	    --min-clients $${MIN_CLIENTS:-4} >> /tmp/onchain-fl-flower.log 2>&1) & \
	  echo $$! > $(PID_DIR)/flower.pid
	@if [ -f server/.venv/bin/activate ]; then \
	  echo "  Starting server (uvicorn)…"; \
	  (. server/.venv/bin/activate && cd server \
	    && uvicorn onchain_fl_server.api.app:app --host 0.0.0.0 --port 8000 >> /tmp/onchain-fl-server.log 2>&1) & \
	  echo $$! > $(PID_DIR)/server.pid; \
	else \
	  echo "  Skipping server — run 'make setup-python' to enable it."; \
	fi
	@echo ""
	@echo "✓ Background services started. Logs:"
	@echo "  /tmp/onchain-fl-{frontend,indexer,server}.log"
	@echo "  Stop with: make dev-services-stop"

dev-services-stop: ## Kill all background dev services that were started by dev-services-start
	@if [ ! -d $(PID_DIR) ]; then echo "  No $(PID_DIR)/ found — nothing to stop."; exit 0; fi
	@for pidfile in $(PID_DIR)/*.pid; do \
	  [ -f "$$pidfile" ] || continue; \
	  pid=$$(cat "$$pidfile"); \
	  name=$$(basename "$$pidfile" .pid); \
	  if kill -0 "$$pid" 2>/dev/null; then \
	    kill "$$pid" && echo "  Stopped $$name (pid $$pid)"; \
	  else \
	    echo "  $$name (pid $$pid) was not running"; \
	  fi; \
	  rm -f "$$pidfile"; \
	done
	@rmdir $(PID_DIR) 2>/dev/null || true

# ─────────────────────────────────────────────────────────────────────────────
##@ Deployment

.PHONY: deploy-local deploy-base-sepolia verify-base-sepolia

deploy-local: ## Deploy contracts to local Anvil; writes contracts/deployments/31337.json
	$(call check_tool,forge,curl -L https://foundry.paradigm.xyz | bash && foundryup)
	@nc -z 127.0.0.1 8545 >/dev/null 2>&1 \
	  || docker compose ps anvil 2>/dev/null | grep -q "Up" \
	  || { echo "ERROR: Anvil is not running. Run 'make services-up' first."; exit 1; }
	cd contracts && \
	  DEPLOYER_PRIVATE_KEY="$(ANVIL_PRIVATE_KEY)" \
	  AGGREGATOR_ADDRESS="$(ANVIL_AGGREGATOR_ADDRESS)" \
	  $(FORGE) script script/Deploy.s.sol \
	    --rpc-url "$(ANVIL_RPC)" \
	    --broadcast
	@$(MAKE) --no-print-directory regenerate-abis
	@echo "✓ Deployed to local Anvil. Addresses: contracts/deployments/31337.json"

deploy-base-sepolia: ## Deploy contracts to Base Sepolia — IRREVERSIBLE; asks for explicit confirmation
	$(call check_tool,forge,curl -L https://foundry.paradigm.xyz | bash && foundryup)
	$(call require_env,DEPLOYER_PRIVATE_KEY)
	$(call require_env,BASE_SEPOLIA_RPC_URL)
	$(call require_env,BASESCAN_API_KEY)
	$(call require_env,AGGREGATOR_ADDRESS)
	@echo ""
	@echo "┌──────────────────────────────────────────────────────────────────┐"
	@echo "│  WARNING: This will broadcast to Base Sepolia using your         │"
	@echo "│  DEPLOYER_PRIVATE_KEY. This action is IRREVERSIBLE.              │"
	@echo "│  See AGENTS.md §7.6 — human must approve before deployment.      │"
	@echo "└──────────────────────────────────────────────────────────────────┘"
	@echo ""
	@printf "Type 'deploy base sepolia' to confirm: "; \
	read confirmation; \
	[ "$$confirmation" = "deploy base sepolia" ] \
	  || { echo "Aborted."; exit 1; }
	cd contracts && $(FORGE) script script/Deploy.s.sol \
	  --rpc-url "$${BASE_SEPOLIA_RPC_URL}" \
	  --broadcast \
	  --verify \
	  --etherscan-api-key "$${BASESCAN_API_KEY}"
	@$(MAKE) --no-print-directory regenerate-abis
	@echo "✓ Deployed to Base Sepolia. Addresses: contracts/deployments/84532.json"

verify-base-sepolia: ## Re-run Basescan contract verification (in case auto-verify failed during deploy)
	$(call check_tool,forge,curl -L https://foundry.paradigm.xyz | bash && foundryup)
	$(call require_env,BASESCAN_API_KEY)
	cd contracts && $(FORGE) script script/Verify.s.sol \
	  --rpc-url "$${BASE_SEPOLIA_RPC_URL:-https://sepolia.base.org}" \
	  --ffi \
	  --etherscan-api-key "$${BASESCAN_API_KEY}"

# ─────────────────────────────────────────────────────────────────────────────
##@ Testing

.PHONY: test test-contracts test-contracts-coverage test-contracts-fuzz
.PHONY: test-server test-client test-frontend test-indexer test-integration

test: test-contracts test-server test-client test-frontend test-indexer ## Run every test suite; fails fast on first failure

test-contracts: ## Run Forge smart-contract tests (verbose)
	$(call check_tool,forge,curl -L https://foundry.paradigm.xyz | bash && foundryup)
	cd contracts && $(FORGE) test -vvv

test-contracts-coverage: ## Forge coverage: summary to stdout + lcov report for IDE integration
	$(call check_tool,forge,curl -L https://foundry.paradigm.xyz | bash && foundryup)
	cd contracts && $(FORGE) coverage --report summary
	cd contracts && $(FORGE) coverage --report lcov

test-contracts-fuzz: ## Run fuzz tests only with 10 000 runs for higher-confidence verification
	$(call check_tool,forge,curl -L https://foundry.paradigm.xyz | bash && foundryup)
	cd contracts && $(FORGE) test --match-test "testFuzz" --fuzz-runs 10000 -vvv

test-server: ## Run pytest with coverage for the aggregator server
	@test -f server/.venv/bin/activate \
	  || { echo "ERROR: server/.venv not found. Run 'make setup-python' first."; exit 1; }
	. server/.venv/bin/activate && cd server \
	  && python -m pytest -v --cov=src --cov-report=term-missing

test-client: ## Run pytest with coverage for the hospital client
	@test -f client/.venv/bin/activate \
	  || { echo "ERROR: client/.venv not found. Run 'make setup-python' first."; exit 1; }
	. client/.venv/bin/activate && cd client \
	  && python -m pytest -v --cov=src --cov-report=term-missing

test-frontend: ## Type-check, lint, and build the Next.js frontend
	$(call check_tool,pnpm,npm install -g pnpm)
	cd frontend && $(PNPM) lint && $(PNPM) tsc --noEmit && $(PNPM) build

test-indexer: ## Type-check and run ponder codegen for the indexer
	$(call check_tool,pnpm,npm install -g pnpm)
	cd indexer && $(PNPM) test && $(PNPM) ponder codegen

test-integration: ## End-to-end smoke test via scripts/seed-demo-round.sh (requires services-up + deploy-local)
	$(call check_tool,cast,curl -L https://foundry.paradigm.xyz | bash && foundryup)
	@nc -z 127.0.0.1 8545 >/dev/null 2>&1 \
	  || { echo "ERROR: Anvil is not running. Run 'make services-up' first."; exit 1; }
	@test -f contracts/deployments/31337.json \
	  || { echo "ERROR: No local deployment found. Run 'make deploy-local' first."; exit 1; }
	bash scripts/seed-demo-round.sh

# ─────────────────────────────────────────────────────────────────────────────
##@ Lint and Format

.PHONY: lint lint-contracts lint-server lint-client lint-frontend lint-indexer format

lint: lint-contracts lint-server lint-client lint-frontend lint-indexer ## Run all linters; fails fast on first violation

lint-contracts: ## forge fmt --check (Solidity formatting)
	$(call check_tool,forge,curl -L https://foundry.paradigm.xyz | bash && foundryup)
	cd contracts && $(FORGE) fmt --check

lint-server: ## ruff + black --check + mypy for the aggregator server
	@test -f server/.venv/bin/activate \
	  || { echo "ERROR: server/.venv not found. Run 'make setup-python' first."; exit 1; }
	. server/.venv/bin/activate && cd server \
	  && ruff check . && black --check . && mypy src

lint-client: ## ruff + black --check + mypy for the hospital client
	@test -f client/.venv/bin/activate \
	  || { echo "ERROR: client/.venv not found. Run 'make setup-python' first."; exit 1; }
	. client/.venv/bin/activate && cd client \
	  && ruff check . && black --check . && mypy src

lint-frontend: ## ESLint and TypeScript type-check for the Next.js frontend
	$(call check_tool,pnpm,npm install -g pnpm)
	cd frontend && $(PNPM) lint && $(PNPM) tsc --noEmit

lint-indexer: ## TypeScript type-check for the Ponder indexer
	$(call check_tool,pnpm,npm install -g pnpm)
	cd indexer && $(PNPM) tsc --noEmit

format: ## Auto-fix all packages: forge fmt, ruff --fix, black, prettier
	$(call check_tool,forge,curl -L https://foundry.paradigm.xyz | bash && foundryup)
	cd contracts && $(FORGE) fmt
	@if [ -f server/.venv/bin/activate ]; then \
	  . server/.venv/bin/activate && cd server && ruff check --fix . && black .; \
	else \
	  echo "  Skipping server — run 'make setup-python' to enable."; \
	fi
	@if [ -f client/.venv/bin/activate ]; then \
	  . client/.venv/bin/activate && cd client && ruff check --fix . && black .; \
	else \
	  echo "  Skipping client — run 'make setup-python' to enable."; \
	fi
	$(call check_tool,pnpm,npm install -g pnpm)
	cd frontend && $(PNPM) exec prettier --write . 2>/dev/null \
	  || cd frontend && $(PNPM) lint --fix || true

# ─────────────────────────────────────────────────────────────────────────────
##@ Demo

.PHONY: demo-round

demo-round: ## Run the 4-hospital demo round against the local stack (see scripts/seed-demo-round.sh)
	$(call check_tool,cast,curl -L https://foundry.paradigm.xyz | bash && foundryup)
	$(call check_tool,jq,https://stedolan.github.io/jq)
	@nc -z 127.0.0.1 8545 >/dev/null 2>&1 \
	  || { echo "ERROR: Anvil is not running. Run 'make services-up' first."; exit 1; }
	bash scripts/seed-demo-round.sh

# ─────────────────────────────────────────────────────────────────────────────
##@ Smoke checks

.PHONY: smoke-check smoke-check-strict

smoke-check: lint test ## Canonical pre-push check: all linters + all tests
	@echo ""
	@echo "✓ smoke-check passed — safe to push."

smoke-check-strict: lint test test-contracts-coverage ## lint + test + coverage gate + slither (run before any deployment)
	@if command -v slither >/dev/null 2>&1; then \
	  echo "  Running slither…"; \
	  cd contracts && slither src/ \
	    || { echo "WARNING: slither found issues — review before deploying"; exit 1; }; \
	else \
	  echo "  WARNING: slither not installed (optional). Install: pip install slither-analyzer"; \
	fi
	@echo ""
	@echo "✓ smoke-check-strict passed."

# ─────────────────────────────────────────────────────────────────────────────
##@ Cleanup

.PHONY: clean clean-soft clean-deployments

clean: ## Remove ALL build artifacts AND installed dependencies — asks confirmation
	@printf "This removes node_modules, .venv, build outputs, and caches. Type 'clean' to confirm: "; \
	read confirmation; \
	[ "$$confirmation" = "clean" ] || { echo "Aborted."; exit 1; }
	rm -rf node_modules frontend/node_modules indexer/node_modules
	rm -rf server/.venv client/.venv
	rm -rf contracts/out contracts/cache contracts/broadcast
	rm -rf frontend/.next
	rm -rf $(PID_DIR)
	@echo "✓ Clean complete."

clean-soft: ## Remove generated files only; keeps node_modules and .venv intact
	rm -rf contracts/out contracts/cache contracts/broadcast
	rm -rf frontend/.next
	rm -rf $(PID_DIR)
	@echo "✓ Soft clean complete."

clean-deployments: ## Remove contracts/deployments/*.json — asks confirmation
	@printf "This removes all deployment address files. Type 'clean-deployments' to confirm: "; \
	read confirmation; \
	[ "$$confirmation" = "clean-deployments" ] || { echo "Aborted."; exit 1; }
	rm -f contracts/deployments/*.json
	@echo "✓ Deployment files removed."

# ─────────────────────────────────────────────────────────────────────────────
##@ Utilities

.PHONY: regenerate-abis regenerate-ponder-codegen regenerate-frontend-types regenerate-all status

regenerate-abis: ## Extract ABI arrays from contracts/out/ → shared/abis/ and indexer/abis/
	$(call check_tool,jq,https://stedolan.github.io/jq)
	@mkdir -p shared/abis indexer/abis
	@for contract in $(CONTRACTS); do \
	  artifact=$$(find contracts/out -name "$${contract}.json" \
	    | grep "/$${contract}.sol/" | head -1); \
	  if [ -n "$$artifact" ]; then \
	    jq '.abi' "$$artifact" > "shared/abis/$${contract}.json"; \
	    echo "  ✓ shared/abis/$${contract}.json"; \
	  else \
	    echo "  WARNING: no artifact for $${contract} — run 'make test-contracts' to build first"; \
	  fi; \
	done
	@for contract in ModelRegistry StakingPool VerificationOracle RewardDistributor; do \
	  [ -f "shared/abis/$${contract}.json" ] \
	    && cp "shared/abis/$${contract}.json" "indexer/abis/$${contract}.json" \
	    && echo "  ✓ indexer/abis/$${contract}.json"; \
	done
	@echo "✓ regenerate-abis done"

regenerate-ponder-codegen: ## Re-run ponder codegen after ponder.schema.ts changes
	$(call check_tool,pnpm,npm install -g pnpm)
	cd indexer && $(PNPM) ponder codegen
	@echo "✓ regenerate-ponder-codegen done"

regenerate-frontend-types: ## Generate frontend/lib/contracts.generated.ts from shared/abis/
	$(call check_tool,jq,https://stedolan.github.io/jq)
	@echo "  Writing frontend/lib/contracts.generated.ts…"
	@{ \
	  printf '// AUTO-GENERATED — do not edit by hand.\n'; \
	  printf '// Run: make regenerate-frontend-types\n'; \
	  printf '// Generated: %s\n\n' "$$(date -u +%Y-%m-%dT%H:%M:%SZ)"; \
	  for contract in $(CONTRACTS); do \
	    src="shared/abis/$${contract}.json"; \
	    [ -f "$$src" ] \
	      || { echo "  WARNING: missing $$src — run 'make regenerate-abis' first"; continue; }; \
	    printf 'export const %sAbi = ' "$$contract"; \
	    cat "$$src"; \
	    printf ' as const\n\n'; \
	  done; \
	} > frontend/lib/contracts.generated.ts
	@echo "✓ regenerate-frontend-types done"

regenerate-all: regenerate-abis regenerate-ponder-codegen regenerate-frontend-types ## Run all three regeneration steps in order (run after any contract change)
	@echo "✓ regenerate-all done"

status: ## Print git status, recent commits, docker compose ps, and existing deployments
	@echo ""
	@echo "━━━ Git status ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
	@git status --short
	@echo ""
	@echo "━━━ Recent commits ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
	@git log --oneline -10
	@echo ""
	@echo "━━━ Docker services ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
	@docker compose ps 2>/dev/null || echo "  (Docker not running or no services defined)"
	@echo ""
	@echo "━━━ Deployments ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
	@found=0; \
	for f in contracts/deployments/*.json; do \
	  [ -f "$$f" ] || continue; found=1; \
	  label=$$(jq -r '"\(.network) — ModelRegistry: \(.ModelRegistry)"' "$$f" 2>/dev/null || echo "?"); \
	  echo "  $$f  ($$label)"; \
	done; \
	[ "$$found" = "1" ] || echo "  (no deployment files found — run 'make deploy-local')"
	@echo ""
