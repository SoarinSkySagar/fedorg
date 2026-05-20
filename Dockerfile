FROM ubuntu:22.04
ENV DEBIAN_FRONTEND=noninteractive

# Base tools + Python 3.12 from deadsnakes PPA
RUN apt-get update && apt-get install -y software-properties-common && \
    add-apt-repository ppa:deadsnakes/ppa && \
    apt-get update && apt-get install -y \
    curl git make jq netcat-openbsd ca-certificates build-essential \
    python3.12 python3.12-venv python3.12-dev python3-pip \
    && update-alternatives --install /usr/bin/python3 python3 /usr/bin/python3.12 1 \
    && rm -rf /var/lib/apt/lists/*

# Node.js 20
RUN curl -fsSL https://deb.nodesource.com/setup_20.x | bash - \
    && apt-get install -y nodejs \
    && rm -rf /var/lib/apt/lists/* \
    && npm install -g pnpm@10

# Foundry (forge + cast)
RUN curl -L https://foundry.paradigm.xyz | bash
ENV PATH="/root/.foundry/bin:$PATH"
RUN foundryup

WORKDIR /app

# ── JS deps (cache-friendly layer) ────────────────────────────────────────────
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY frontend/package.json ./frontend/
COPY indexer/package.json ./indexer/
COPY shared/ ./shared/
RUN pnpm install

# ── Python deps ───────────────────────────────────────────────────────────────
COPY server/pyproject.toml ./server/
COPY server/src/ ./server/src/
COPY client/pyproject.toml ./client/
COPY client/src/ ./client/src/
RUN python3 -m venv server/.venv \
    && server/.venv/bin/pip install --quiet -e "server/"
RUN python3 -m venv client/.venv \
    && client/.venv/bin/pip install --quiet -e "client/"

# ── Full source ────────────────────────────────────────────────────────────────
COPY . .

# Foundry libs + compile contracts
RUN git init && cd contracts && forge install && forge build
