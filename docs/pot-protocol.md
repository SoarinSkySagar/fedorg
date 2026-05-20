# Proof-of-Training Protocol

This document is the normative protocol reference for Proof-of-Training (PoT) commitments, verification decisions, slashing, and reward eligibility.

## 1. Identifiers and Scope

All PoT state is scoped by:

```text
(modelId, roundId, client)
```

- `modelId` is the `ModelRegistry` id returned by `registerModel`.
- `roundId` is the per-model round counter. It starts at `1` and increments by one for each committed round of that model.
- `client` is the EVM address that stakes ETH and commits the PoT hash.

`roundId` is not globally unique. Two different models may both have `roundId == 1`, so oracle status, slash accounting, and indexer rows must never be keyed only by `roundId`.

The protocol chain is Base Sepolia:

```text
chainId = 84532
```

Local Anvil may use a different chain id for tests, but signatures must always include the actual `block.chainid` of the network where `ModelRegistry.commitRound` executes.

## 2. Training Log Commitment

The client computes a PoT commitment after local training and before returning model parameters to the aggregator.

### 2.1 Training Log Object

The minimum log shape is:

```json
{
  "dataset_size": 1000,
  "entries": [
    {
      "batch_idx": 0,
      "loss": 0.92,
      "accuracy": 0.61,
      "batch_size": 32,
      "timestamp_ns": 1779120000000000000
    }
  ]
}
```

Required fields:

- `entries`: non-empty array of batch entries.
- `entries[].batch_idx`: integer batch index.
- `entries[].loss`: finite JSON number.

Optional fields:

- `dataset_size`: integer number of local examples used for the round.
- `entries[].accuracy`: finite JSON number.
- `entries[].batch_size`: integer batch size.
- `entries[].timestamp_ns`: integer Unix timestamp in nanoseconds.

Extra fields are allowed for audit extensions, but they are part of the commitment. A verifier must preserve them when reconstructing the canonical JSON.

NaN and infinity are invalid. Implementations must reject logs that cannot be represented as deterministic JSON.

### 2.2 Canonical JSON Bytes

Both client and server must serialize the log to byte-identical canonical JSON:

```text
canonicalLogBytes = UTF8(JSON(log))
```

Serialization rules:

- Sort object keys recursively in ascending lexicographic order.
- Preserve array order.
- Use `,` and `:` separators with no whitespace.
- Encode as UTF-8.
- Do not ASCII-escape non-ASCII text.
- Do not add trailing newlines, length prefixes, domain separators, or ABI wrappers.

The current Python helper that matches this rule is `canonical_json(obj)` in both client and server PoT packages.

### 2.3 Nonce

Each commitment uses a fresh 32-byte cryptographically random nonce:

```text
nonce = 32 raw bytes
```

The nonce is not submitted on-chain. It is sent to the aggregator with the log after the on-chain commitment is confirmed.

### 2.4 Commitment Preimage and Hash

The exact byte layout is concatenation:

```text
potPreimage = canonicalLogBytes || nonce
potHash = SHA-256(potPreimage)
```

`potHash` is exactly 32 bytes. The on-chain value is stored as `bytes32`.

No EIP-191 prefix, no `personal_sign`, no ABI encoding, and no hex-string encoding are used for the PoT hash preimage.

The client calls:

```text
VerificationOracle.commitPoT(modelId, roundId, potHash)
```

Contract semantics:

- The caller must have at least `StakingPool.minStake()` staked.
- The `(modelId, roundId, caller)` status must be `None`.
- `potHash` must be non-zero.
- The oracle records the hash and moves status to `Committed`.
- The oracle locks the caller's stake according to the lock rules below.

## 3. Round-Commit Signature

The aggregator signs the round summary before calling `ModelRegistry.commitRound`.

### 3.1 Payload

The digest is the raw Keccak-256 hash of Solidity ABI encoding:

```solidity
bytes32 digest = keccak256(
    abi.encode(
        uint256(modelId),
        uint256(roundId),
        string(cid),
        address[](participants),
        uint256[](datasetSizes),
        uint256(block.chainid)
    )
);
```

`roundId` is the next round for the model:

```text
roundId = ModelRegistry.models(modelId).currentRound + 1
```

The `participants` and `datasetSizes` arrays are parallel arrays and must have identical length. `participants[i]` owns the local dataset size `datasetSizes[i]`.

The ABI-encoded byte layout is:

```text
0x00: uint256 modelId
0x20: uint256 roundId
0x40: offset to cid tail
0x60: offset to participants tail
0x80: offset to datasetSizes tail
0xa0: uint256 chainId

cid tail:
  uint256 byteLength
  UTF-8 CID bytes, right-padded to a 32-byte boundary

participants tail:
  uint256 elementCount
  each address encoded as a 32-byte ABI word, left-padded with zeros

datasetSizes tail:
  uint256 elementCount
  each dataset size encoded as uint256
```

### 3.2 Signature

The signature is a direct secp256k1 signature over `digest`.

```text
signature = r || s || v
```

- `r`: 32 bytes.
- `s`: 32 bytes, canonical low-s.
- `v`: one byte, `27` or `28`.
- Total length: 65 bytes.

The contract verifies with `ECDSA.tryRecover(digest, signature)`. Do not wrap `digest` in EIP-191 or EIP-712 unless the contract is changed to verify the same domain-separated payload.

The recovered signer must equal the aggregator address set for `modelId` in `ModelRegistry`.

## 4. Participation State Machine

Participation state is per `(modelId, roundId, client)`.

```text
None -> Committed -> Confirmed
                  -> Rejected
```

State meanings:

- `None`: no commitment exists.
- `Committed`: the client has committed a non-zero PoT hash and stake is locked.
- `Confirmed`: the aggregator verified the log, nonce, update delta, and on-chain commitment. This state is terminal.
- `Rejected`: the aggregator rejected the PoT submission, slashed stake, and applied the penalty lock. This state is terminal.

Allowed transitions:

| From | To | Caller | Requirements |
| --- | --- | --- | --- |
| `None` | `Committed` | client | `stake >= minStake`, non-zero `potHash`, not locked out from participating |
| `Committed` | `Confirmed` | `AGGREGATOR_ROLE` | commitment exists, verification checks pass |
| `Committed` | `Rejected` | `AGGREGATOR_ROLE` | commitment exists, verification checks fail |

Disallowed transitions:

- A client cannot commit twice for the same `(modelId, roundId)`.
- `Confirmed` cannot become `Rejected`.
- `Rejected` cannot become `Confirmed`.
- `Rejected` cannot be slashed again for the same `(modelId, roundId)`.
- `None` cannot be confirmed or rejected.

Reward eligibility is derived only from `Confirmed` status. A participant in `ModelRegistry.rounds(modelId, roundId)` that is `None`, `Committed`, or `Rejected` receives no reward.

## 5. Lock Duration Semantics

The staking lock is client-level because the stake balance is client-level, but lock causes must be model-round scoped.

Default durations:

```text
participationLockBlocks = 100
penaltyLockBlocks = 100
```

Semantics:

- On `commitPoT`, the oracle sets `lockedUntilBlock[client]` to at least `block.number + participationLockBlocks`.
- On `reportInvalid`, the oracle sets `lockedUntilBlock[client]` to at least `block.number + penaltyLockBlocks`.
- `lockedUntilBlock` is monotonic. A new lock can extend it but cannot reduce it.
- Withdrawal is allowed only when `block.number > lockedUntilBlock[client]`.
- If `lockedUntilBlock[client] == N`, the first block where withdrawal is allowed is `N + 1`.

The participation lock exists to prevent a client from committing a hash, withdrawing stake, and becoming unslashable before the aggregator decides whether the submission is valid.

## 6. Slash-Pool Accounting

Slashed ETH is held by `StakingPool` and accounted by:

```text
(modelId, roundId)
```

The slash amount defaults to:

```text
slashAmount = 0.01 ether
```

Semantics:

- `VerificationOracle.reportInvalid(modelId, roundId, client, reason)` calls `StakingPool.slash(client, slashAmount, modelId, roundId)`.
- `StakingPool` decreases `stakes[client]` and increases `slashPoolByRound[modelId][roundId]`.
- `RewardDistributor.distribute(modelId, roundId)` drains only `slashPoolByRound[modelId][roundId]`.
- Drained slash value is redistributed only to confirmed participants in the same `(modelId, roundId)`.
- Once drained, the slash pool for `(modelId, roundId)` is zero and cannot be drained again.

No slash value from one model may be distributed to another model. No slash value from round `N` may be distributed to round `N + 1`.

## 7. Verification Checks

The aggregator verifies a submission in this order:

1. On-chain commitment exists for `(modelId, roundId, client)`.
2. `SHA-256(canonicalLogBytes || nonce)` equals the on-chain `potHash`.
3. Loss trend check passes: Spearman correlation between `batch_idx` and `loss` is negative with `p < 0.05`.
4. Final loss check passes: final loss is less than `5.0 / log(max(dataset_size, 100))`.
5. Delta density check passes: at least `0.05` of parameters changed by more than `1e-7`.
6. Delta concentration check passes: no single layer has at least `0.5` of total update norm.

If every check passes, the aggregator calls `confirmValid`. Otherwise it calls `reportInvalid` with a stable reason string.

## 8. Cross-Model Isolation Rules

The following state must include `modelId` in its key:

- PoT commitment hash.
- Participation status.
- Rejection reason.
- Slash pool.
- Reward distribution marker.
- Indexed participation rows.

The following state is intentionally client-level:

- Total ETH stake.
- Current `lockedUntilBlock`.

A client may participate in multiple models when its client-level stake lock permits a new commitment, but one model's verification decision must not make the client confirmed, rejected, rewarded, or slashed for another model.

## 9. Event Requirements

Events are the indexer's source of truth. Events must include enough indexed fields to reconstruct model-scoped state:

- `PoTCommitted(modelId indexed, roundId indexed, client indexed, hash)`
- `PoTConfirmed(modelId indexed, roundId indexed, client indexed)`
- `PoTRejected(modelId indexed, roundId indexed, client indexed, reason)`
- `Slashed(modelId indexed, roundId indexed, client indexed, amount)`
- `RewardDistributed(modelId indexed, roundId indexed, recipients, amounts)`
- `RoundCommitted(modelId indexed, roundId indexed, cid, participants, datasetSizes)`

Strings are not indexed.

## 10. Audit Checklist

Before a deployment is considered operable, verify these implementation points against the current code and generated ABIs:

- `VerificationOracle.commitPoT`, `confirmValid`, and `reportInvalid` are keyed by `(modelId, roundId, client)`.
- `StakingPool.slashPoolByRound` is keyed by `(modelId, roundId)`.
- `commitPoT` locks stake at commitment time.
- The oracle stores a terminal participation state enum.
- `reportInvalid` cannot slash the same `(modelId, roundId, client)` more than once.
- The deployment script grants `AGGREGATOR_ROLE` to the configured non-zero aggregator.
- The server's round-commit signature path signs the exact ABI-encoded payload above as a raw digest signature.
