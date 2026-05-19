# API Reference

## Overview

The Onchain FL system exposes two independent APIs:

| Service | Local URL | Production URL (pending) |
|---|---|---|
| Off-chain aggregation server (FastAPI) | `http://localhost:8000` | `https://aggregator.onchain-fl.app` |
| Ponder indexer (GraphQL + REST) | `http://localhost:42069` | `https://indexer.onchain-fl.app` |

Both production URLs are pending Railway deployment.

---

## 1. Aggregation Server (FastAPI)

Interactive OpenAPI docs are available at `http://localhost:8000/docs`.

### Authentication

Mutating endpoints (`POST`) require a Bearer JWT in the `Authorization` header. The JWT is an HS256 token signed with the server's `AGGREGATOR_API_SECRET`. Tokens are obtained via a SIWE (Sign-In with Ethereum) flow negotiated out-of-band.

```
Authorization: Bearer <JWT>
```

Endpoints that do not modify state (`GET /health`, `GET /api/v1/models/{model_id}`, `GET /api/v1/rounds/*`) are unauthenticated.

### Error shape

All errors follow the `ErrorResponse` schema:

```json
{
  "error": "<error_code>",
  "detail": "<human-readable message>"
}
```

Common error codes:

| HTTP status | `error` field | Cause |
|---|---|---|
| 401 | `unauthorized` | Missing or malformed `Authorization` header |
| 401 | `invalid_token` | JWT signature invalid or expired |
| 403 | `forbidden` | Token valid but lacks required permissions |
| 404 | `not_found` | Resource does not exist |
| 422 | `validation_error` | Request body failed Pydantic validation |
| 500 | `internal_server_error` | Unhandled server-side exception |

### Rate limits

No rate limiting is currently implemented.

---

### GET /health

Returns server liveness status and the deployed package version.

**Authentication:** None required.

**Request:**

```bash
curl http://localhost:8000/health
```

**Response `200 OK`:**

```json
{
  "status": "ok",
  "version": "0.1.0"
}
```

---

### POST /api/v1/models

Register a new federated learning model on-chain. The server fetches the architecture from IPFS, computes its SHA-256 hash, and submits a `registerModel` transaction to the `ModelRegistry` contract.

**Authentication:** Bearer JWT required.

**Request body:**

| Field | Type | Description |
|---|---|---|
| `name` | `string` (1–200 chars) | Human-readable model name |
| `architecture_uri` | `string` | IPFS CID of the model architecture file |
| `metric_kind` | `string` (1–50 chars) | Evaluation metric label (e.g. `"accuracy"`) |

**Request:**

```bash
curl -X POST http://localhost:8000/api/v1/models \
  -H "Authorization: Bearer <JWT>" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "ResNet-MNIST",
    "architecture_uri": "bafkreihdwdcefgh4d4gevgjbnahrte2sk2cfokh7sckmvsu6dk76j4ccad",
    "metric_kind": "accuracy"
  }'
```

**Response `201 Created`:**

```json
{
  "model_id": 3,
  "tx_hash": "0x4a7b2c1d9e0f3a2b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b"
}
```

**Error responses:**

- `401` — missing or invalid JWT
- `422` — `architecture_uri` unreachable on IPFS gateway, or body validation failure

---

### GET /api/v1/models/{model_id}

Retrieve on-chain metadata for a registered model.

**Authentication:** None required.

**Path parameters:**

| Parameter | Type | Description |
|---|---|---|
| `model_id` | `integer` | On-chain model ID assigned at registration |

**Request:**

```bash
curl http://localhost:8000/api/v1/models/3
```

**Response `200 OK`:**

```json
{
  "model_id": 3,
  "name": "Model #3",
  "architecture_uri": "0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890ab",
  "metric_kind": "accuracy",
  "owner": "0xdead00000000000000000000000000000000beef",
  "aggregator": "abc123...",
  "current_round": 2,
  "latest_cid": null,
  "active": true
}
```

**Error responses:**

- `404` — model ID not found on-chain

---

### POST /api/v1/rounds/{model_id}/start

Start a new federated learning round for a model. The server persists the round in its off-chain database and returns the generated round UUID.

**Authentication:** Bearer JWT required.

**Path parameters:**

| Parameter | Type | Description |
|---|---|---|
| `model_id` | `integer` | On-chain model ID |

**Request body:**

| Field | Type | Constraints | Description |
|---|---|---|---|
| `model_id` | `integer` | — | Must match the path parameter |
| `min_clients` | `integer` | `> 0` | Minimum participants required before aggregation |
| `max_clients` | `integer` | `> 0` | Maximum participants accepted |
| `local_epochs` | `integer` | `> 0` | Local training epochs per client |
| `target_accuracy` | `float` | `> 0.0`, `<= 1.0` | Stopping criterion |

**Request:**

```bash
curl -X POST http://localhost:8000/api/v1/rounds/3/start \
  -H "Authorization: Bearer <JWT>" \
  -H "Content-Type: application/json" \
  -d '{
    "model_id": 3,
    "min_clients": 3,
    "max_clients": 10,
    "local_epochs": 5,
    "target_accuracy": 0.95
  }'
```

**Response `201 Created`:**

```json
{
  "round_id": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "started_at": "2026-05-19T10:00:00.000000+00:00"
}
```

**Error responses:**

- `401` — missing or invalid JWT
- `422` — body validation failure

---

### GET /api/v1/rounds/{round_id}/status

Poll the current status of a round, including phase, submission counts, and timestamps.

**Authentication:** None required.

**Path parameters:**

| Parameter | Type | Description |
|---|---|---|
| `round_id` | `uuid` | Round UUID returned by `POST /api/v1/rounds/{model_id}/start` |

**Round status values:** `pending`, `active`, `aggregating`, `complete`, `failed`

**Request:**

```bash
curl http://localhost:8000/api/v1/rounds/f47ac10b-58cc-4372-a567-0e02b2c3d479/status
```

**Response `200 OK`:**

```json
{
  "id": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "model_id": 3,
  "round_number": 2,
  "status": "aggregating",
  "submission_count": 7,
  "started_at": "2026-05-19T10:00:00.000000+00:00",
  "completed_at": null,
  "cid": null,
  "submissions_received": 7,
  "submissions_expected": null
}
```

**Error responses:**

- `404` — round UUID not found

---

### GET /api/v1/rounds/{round_id}/global_model

Retrieve the IPFS CID and gateway URL for the aggregated global model produced by a completed round.

**Authentication:** None required.

**Path parameters:**

| Parameter | Type | Description |
|---|---|---|
| `round_id` | `uuid` | Round UUID |

**Request:**

```bash
curl http://localhost:8000/api/v1/rounds/f47ac10b-58cc-4372-a567-0e02b2c3d479/global_model
```

**Response `200 OK`:**

```json
{
  "cid": "bafybeigdyrzt5sfp7udm7hu76uh7y26nf3efuylqabf3oclgtqy55fbzdi",
  "gateway_url": "https://gateway.pinata.cloud/ipfs/bafybeigdyrzt5sfp7udm7hu76uh7y26nf3efuylqabf3oclgtqy55fbzdi",
  "size_bytes": null
}
```

**Error responses:**

- `404` — round UUID not found, or round not yet complete (no CID written)

---

## 2. Ponder Indexer

The indexer is a [Ponder](https://ponder.sh) service that indexes on-chain events and exposes them over GraphQL and REST.

Base URL (local): `http://localhost:42069`

### Rate limits

No rate limiting is currently implemented.

---

### GraphQL endpoint

```
POST http://localhost:42069/graphql
GET  http://localhost:42069/graphql  (GraphiQL playground in development)
```

The schema is auto-generated from `indexer/ponder.schema.ts`. WebSocket subscriptions are supported natively by Ponder for all entities — connect to the same endpoint with the `graphql-ws` protocol.

#### Schema entities

| Entity | Primary key | Description |
|---|---|---|
| `Model` | `id` (bigint — on-chain `modelId`) | Registered FL model |
| `Round` | `id` (string — `"${modelId}-${roundNumber}"`) | Completed on-chain round |
| `Participation` | `(roundId, client)` composite | Client participation record per round |
| `Stake` | `id` (hex — client address) | Aggregate stake accounting per client |
| `Reward` | `(roundId, client)` composite | Reward distribution record per round |
| `Slash` | `id` (tx hash) | Slash event record |

#### Model fields

| Field | Type | Notes |
|---|---|---|
| `id` | `BigInt` | On-chain `modelId` |
| `owner` | `Hex` | Ethereum address |
| `architectureHash` | `Hex` | `bytes32` hash of architecture |
| `metricKind` | `String` | e.g. `"accuracy"` |
| `currentRound` | `BigInt` | Latest round number |
| `active` | `Boolean` | Whether model is still active |
| `createdAt` | `BigInt` | `block.timestamp` (unix seconds) |
| `registryTxHash` | `Hex` | Registration transaction hash |

#### Round fields

| Field | Type | Notes |
|---|---|---|
| `id` | `String` | `"${modelId}-${roundNumber}"` |
| `modelId` | `BigInt` | |
| `roundNumber` | `BigInt` | |
| `cid` | `String` | IPFS CID of aggregated model |
| `timestamp` | `BigInt` | `block.timestamp` (unix seconds) |
| `txHash` | `Hex` | |
| `gasUsed` | `BigInt` | |
| `participantCount` | `Int` | |

#### Participation fields

| Field | Type | Notes |
|---|---|---|
| `roundId` | `String` | References `Round.id` |
| `client` | `Hex` | Client address |
| `datasetSize` | `BigInt` | |
| `potCommittedAt` | `BigInt` (nullable) | Block timestamp when PoT was committed |
| `potHash` | `Hex` (nullable) | Proof-of-Training hash |
| `verified` | `Boolean` | |
| `slashed` | `Boolean` | |

#### Stake fields

| Field | Type | Notes |
|---|---|---|
| `id` | `Hex` | Client address |
| `client` | `Hex` | |
| `currentStakeWei` | `BigInt` | |
| `lifetimeStakedWei` | `BigInt` | |
| `lifetimeWithdrawnWei` | `BigInt` | |
| `lifetimeSlashedWei` | `BigInt` | |

#### Reward fields

| Field | Type | Notes |
|---|---|---|
| `roundId` | `String` | References `Round.id` |
| `client` | `Hex` | |
| `amountWei` | `BigInt` | |
| `distributedAt` | `BigInt` | `block.timestamp` (unix seconds) |
| `txHash` | `Hex` | |

#### Slash fields

| Field | Type | Notes |
|---|---|---|
| `id` | `Hex` | Transaction hash |
| `modelId` | `BigInt` | |
| `roundId` | `BigInt` | |
| `client` | `Hex` | |
| `amountWei` | `BigInt` | |
| `reason` | `String` | |
| `txHash` | `Hex` | |
| `timestamp` | `BigInt` | `block.timestamp` (unix seconds) |

#### Example: query rounds for a model with participations

```graphql
query RoundsForModel($modelId: BigInt!) {
  rounds(where: { modelId: $modelId }, orderBy: "roundNumber", orderDirection: "asc") {
    items {
      id
      roundNumber
      cid
      timestamp
      participantCount
      gasUsed
      participations {
        items {
          client
          datasetSize
          verified
          slashed
        }
      }
    }
  }
}
```

Variables:

```json
{ "modelId": "3" }
```

Example response:

```json
{
  "data": {
    "rounds": {
      "items": [
        {
          "id": "3-1",
          "roundNumber": "1",
          "cid": "bafybeigdyrzt5sfp7udm7hu76uh7y26nf3efuylqabf3oclgtqy55fbzdi",
          "timestamp": "1747648800",
          "participantCount": 5,
          "gasUsed": "182340",
          "participations": {
            "items": [
              {
                "client": "0xdead00000000000000000000000000000000beef",
                "datasetSize": "12000",
                "verified": true,
                "slashed": false
              }
            ]
          }
        }
      ]
    }
  }
}
```

#### Example: subscribe to new rounds (WebSocket)

```graphql
subscription OnNewRound($modelId: BigInt!) {
  round(where: { modelId: $modelId }) {
    id
    roundNumber
    cid
    participantCount
  }
}
```

Connect with `graphql-ws` to `ws://localhost:42069/graphql`.

#### GraphQL error shape

```json
{
  "errors": [
    {
      "message": "Field 'nonExistentField' doesn't exist on type 'Round'",
      "locations": [{ "line": 3, "column": 5 }],
      "path": ["rounds"]
    }
  ]
}
```

---

### REST derived-view endpoints

These endpoints query pre-computed SQL views for the frontend. They do not require authentication.

#### GET /api/round-summaries

Returns aggregated per-round statistics. Optionally filter by model.

**Query parameters:**

| Parameter | Type | Required | Description |
|---|---|---|---|
| `modelId` | `integer` | No | Filter results to a single model |

**Request:**

```bash
curl "http://localhost:42069/api/round-summaries?modelId=3"
```

**Response `200 OK`:**

```json
{
  "data": [
    {
      "model_id": "3",
      "round_number": "1",
      "cid": "bafybeigdyrzt5sfp7udm7hu76uh7y26nf3efuylqabf3oclgtqy55fbzdi",
      "participant_count": 5,
      "verified_count": 4,
      "slashed_count": 1,
      "total_dataset_size": "60000",
      "gas_used": "182340",
      "timestamp": "1747648800"
    }
  ]
}
```

**Error responses:**

- `400` — invalid `modelId` value (not parseable as BigInt)

---

#### GET /api/client-leaderboard

Returns clients ranked by participation and rewards across all models.

**Query parameters:**

| Parameter | Type | Required | Default | Description |
|---|---|---|---|---|
| `limit` | `integer` | No | `50` | Maximum number of rows to return |

**Request:**

```bash
curl "http://localhost:42069/api/client-leaderboard?limit=10"
```

**Response `200 OK`:**

```json
{
  "data": [
    {
      "client": "0xdead00000000000000000000000000000000beef",
      "round_count": "12",
      "verified_count": "11",
      "slashed_count": "0",
      "total_dataset_size": "144000",
      "total_rewards_wei": "2400000000000000000",
      "current_stake_wei": "1000000000000000000"
    }
  ]
}
```

---

#### GET /api/model-progress

Returns round-by-round accuracy or metric progression for a single model. `modelId` is required.

**Query parameters:**

| Parameter | Type | Required | Description |
|---|---|---|---|
| `modelId` | `integer` | Yes | Model ID to fetch progress for |

**Request:**

```bash
curl "http://localhost:42069/api/model-progress?modelId=3"
```

**Response `200 OK`:**

```json
{
  "data": [
    {
      "model_id": "3",
      "round_number": "1",
      "participant_count": 5,
      "cid": "bafybeigdyrzt5sfp7udm7hu76uh7y26nf3efuylqabf3oclgtqy55fbzdi",
      "timestamp": "1747648800"
    },
    {
      "model_id": "3",
      "round_number": "2",
      "participant_count": 7,
      "cid": "bafybeie5gq4jxvzmsym6hjlwxej4rwdoxt7uqx5rlw7oget73btmjfmbdi",
      "timestamp": "1747652400"
    }
  ]
}
```

**Error responses:**

- `400` — `modelId` query parameter is missing:
  ```json
  { "error": "modelId query parameter is required" }
  ```
