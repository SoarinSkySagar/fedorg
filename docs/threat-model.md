# Threat Model — Onchain Federated Learning Framework

## 1. System Boundary and Trust Zones

```
┌─────────────────────────────────────────────────────────────────┐
│  UNTRUSTED ZONE (internet / public)                             │
│                                                                 │
│  ┌─────────────────────┐    ┌──────────────────────────────┐   │
│  │  Next.js Frontend   │    │  Ponder Indexer               │   │
│  │  (wagmi/SIWE auth)  │    │  (read-only event consumer)   │   │
│  └──────────┬──────────┘    └──────────────────────────────┘   │
│             │ HTTPS                                             │
└─────────────┼───────────────────────────────────────────────────┘
              │
┌─────────────┼───────────────────────────────────────────────────┐
│  SEMI-TRUSTED ZONE (aggregator operator)                        │
│             │                                                   │
│  ┌──────────▼──────────────────────────────────────────────┐   │
│  │  Flower Aggregation Server (PoTFedAvg)                   │   │
│  │  - receives model deltas + PoT metadata over gRPC/TLS   │   │
│  │  - runs PoT statistical checks                          │   │
│  │  - holds AGGREGATOR_PRIVATE_KEY                         │   │
│  │  - pins aggregated weights to IPFS (Pinata)             │   │
│  └──────────────────────────────────────────────────────────┘  │
│             │ JSON-RPC / eth_sendRawTransaction                  │
└─────────────┼───────────────────────────────────────────────────┘
              │
┌─────────────┼───────────────────────────────────────────────────┐
│  TRUST ANCHOR (Base Sepolia blockchain)                         │
│                                                                 │
│  ModelRegistry ── VerificationOracle ── StakingPool             │
│                          └────────────── RewardDistributor      │
└─────────────────────────────────────────────────────────────────┘
              ▲
┌─────────────┼───────────────────────────────────────────────────┐
│  ISOLATED ZONE (hospital premises)                              │
│                                                                 │
│  Hospital Client N (FLClient / PyTorch)                        │
│  - raw DICOM / X-ray data NEVER leaves this zone               │
│  - commits SHA-256(canonical_log ‖ nonce) on-chain             │
│  - connects to aggregator over mTLS Flower gRPC                │
└─────────────────────────────────────────────────────────────────┘
```

**Trust assignments**

| Component | Trust level | Rationale |
|---|---|---|
| Smart contracts | Fully trusted | Deployed, immutable, verified on-chain |
| Hospital client | Untrusted | Any hospital could be malicious or compromised |
| Aggregation server | Semi-trusted | Correct aggregation is unverifiable by on-chain code; economic incentives and PoT checks constrain it |
| Ponder indexer | Untrusted read replica | Derives all state from chain events; cannot alter canonical state |
| Frontend | Untrusted | Served over HTTPS; session managed via httpOnly JWT cookie |
| IPFS / Pinata | Untrusted storage | CID is content-addressed; tampering is detectable but availability is not guaranteed |

---

## 2. Threat Actors

| ID | Actor | Goal |
|---|---|---|
| TA-1 | Malicious hospital client | Collect rewards without performing real training; poison the global model |
| TA-2 | Compromised / colluding aggregator | Exclude honest clients, approve fraudulent PoT, steal slash pool, forge round data |
| TA-3 | Passive network observer | Infer patient data from gradient transmissions |
| TA-4 | On-chain attacker | Drain ETH from contracts; exploit re-entrancy, race conditions, or integer arithmetic |
| TA-5 | Frontend / session attacker | Hijack hospital sessions; execute read-only SIWE replay or XSS |
| TA-6 | Sybil staker | Spin up many identities to dominate rewards or voting |

---

## 3. Per-Threat Table

| Threat ID | Description | Attack vector | Impact | Mitigation | Status |
|---|---|---|---|---|---|
| T-01 | **Lazy training** — client submits real-looking loss curve fabricated without GPU computation | Client sends synthetic `training_log` with plausible monotone loss; commits hash on-chain | Poisoned or underfitted global model; unearned reward | PoT checks: Spearman loss-trend (p < 0.05), final-loss threshold, delta density ≥ 5 %, delta concentration < 50 % per layer. Failed PoT triggers `reportInvalid` → slash + lock. | Partial — statistical checks have bounded detection power; see T-02 |
| T-02 | **Gradient poisoning / backdoor injection** — client trains normally but inserts a trigger pattern | Crafted weight updates that pass PoT metrics but encode a backdoor (e.g., concentrated in classifier head) | Backdoored global model; downstream harm in clinical inference | Delta concentration check rejects updates where any single layer > 50 % of total norm. Aggregator aggregates only PoT-confirmed participants. | Partial — concentration threshold is coarse; adversarial crafting may evade it |
| T-03 | **Sybil stake attack** — one entity controls many hospital addresses to dominate dataset-size weighting | Operator stakes 0.01 ETH each on N addresses, reports inflated `datasetSize` values | Disproportionate reward extraction; aggregate quality dilution | `datasetSize` is self-reported and unverified on-chain. Staking barrier (0.01 ETH per identity) raises cost. PoT checks include delta density; fabricated big datasets are harder to fake. | Residual — no on-chain proof of dataset authenticity |
| T-04 | **Aggregator withholding** — aggregator refuses to call `confirmValid` for honest clients | Aggregator simply never sends `confirmValid` tx after receiving valid PoT | Honest clients locked out of rewards; stake locked for `participationLockBlocks` | `participationLockBlocks` (default 100 blocks) auto-expires lock. Client can prove commitment hash was published on-chain pre-round. Admin can rotate aggregator via `setAggregator`. | Residual — lock is time-bounded but honest clients lose one round of rewards |
| T-05 | **Aggregator signature forgery** — third party forges aggregator ECDSA signature to commit a fake round | Call `commitRound` with an arbitrary CID and fabricated signature | Inject malicious model weights into registry | `ModelRegistry.commitRound` verifies ECDSA signature over `keccak256(abi.encode(modelId, roundId, cid, participants, datasetSizes, block.chainid))` against the registered aggregator address | Mitigated — EIP-155 chain-id binding prevents cross-chain replay; standard secp256k1 ECDSA |
| T-06 | **Round replay attack** — replay a previously valid aggregator signature on a later round | Submit old `(modelId, roundId, cid, participants, sizes, signature)` tuple | Roll back model state; re-distribute rewards for a stale round | `roundId` is strictly monotone (`model.currentRound + 1`). Signature includes `roundId`; replaying a prior round ID is rejected by `_validatedRoundId`. | Mitigated |
| T-07 | **PoT hash collision / preimage** — find a different training log that maps to the same committed hash | Compute SHA-256 second preimage on `sha256(canonical_json(log) ‖ nonce)` | Fake a valid commitment without real training | SHA-256 preimage resistance (2^256 work). Nonce is 32 bytes of `os.urandom` — effectively a random salt per round. | Mitigated — within SHA-256 security assumptions |
| T-08 | **Withdrawal-before-slash race** — client withdraws stake between PoT commit and `reportInvalid` tx | Call `withdraw()` in the same or next block after `commitPoT` but before aggregator slash tx lands | Escape punishment for failed PoT | `commitPoT` immediately calls `stakingPool.lockUntil(client, block.number + participationLockBlocks)`. `withdraw()` reverts with `StakeLocked` until lock expires. | Mitigated |
| T-08a | **Below-min-stake commit** — client drains stake to just below `minStake` after committing | Call `withdraw` after `commitPoT` lock expires but before `reportInvalid`; partial withdrawal allowed if balance exceeds slash amount | Aggregator slash underfunds slash pool | `slash()` reverts with `InsufficientStake` if `stakes[client] < amount`. Slash amount is fixed at contract level. Partial withdrawal while stake > slash amount is permitted. | Residual — stake exceeding `slashAmount` can be withdrawn pre-slash |
| T-09 | **Early reward drain** — call `distribute` for a round before verification is complete | Call `RewardDistributor.distribute(modelId, roundId)` immediately after `commitRound` | Unverified participants receive rewards | `_isRewardEligible` checks `verificationOracle.verified(modelId, roundId, participant)`. Unverified participants receive zero. `distributed` flag is set atomically before any transfers (checks-effects-interactions). | Mitigated |
| T-10 | **Re-entrancy on RewardDistributor** — recipient contract re-enters `distribute` during ETH transfer | Malicious hospital address is a contract that calls `distribute` again in its `receive()` | Double-pay rewards | `distributed[modelId][roundId] = true` is set before any `call{value:}` transfer. `RewardDistributor` inherits `ReentrancyGuard`. | Mitigated |
| T-11 | **XSS on frontend** — injected script reads httpOnly cookie or submits a forged SIWE message | Stored or reflected XSS in model metadata fields rendered by Next.js UI | Session hijack; unauthorized on-chain transactions | Session JWT is stored in an `httpOnly` cookie — inaccessible to JS. SIWE signatures require wallet confirmation in MetaMask/WalletConnect; XSS alone cannot submit on-chain transactions without user keyring access. CSP headers should be set. | Partial — XSS still allows UI manipulation; CSP enforcement is not verified in this codebase |
| T-12 | **JWT session theft** — attacker obtains `onchain-fl-session` cookie | Network interception (if `secure` flag absent in dev), server-side log exposure | Impersonation of hospital in frontend dashboard | Cookie set `httpOnly: true, sameSite: 'lax', secure: isProd`. 7-day TTL. `AUTH_SECRET` loaded from env. Fallback dev secret warns in code comment. | Partial — dev fallback secret (`"dev-secret-change-in-production-min-32-chars!!"`) is hard-coded; production deployment must override |
| T-13 | **IPFS model substitution** — replace content at an IPFS CID after aggregator pins it | Pinata gateway serves attacker-controlled bytes for the same CID | Hospitals download and deploy a malicious model | IPFS CIDs are content-addressed (SHA-256 multihash); serving different bytes under the same CID is impossible within the IPFS protocol. Integrity depends on Pinata not being compromised. | Mitigated — content addressing prevents substitution; availability attack is residual |
| T-14 | **On-chain exposure of medical information** — patient data leaked via calldata or events | Hospital client accidentally encodes patient identifiers in `training_log` fields committed to chain | HIPAA violation; irreversible patient privacy breach | Training log schema contains only `batch_idx`, `loss`, `accuracy`, `batch_size`, `timestamp_ns`. No PHI fields exist. Log bytes go only to the aggregator as Flower gRPC metrics; only the SHA-256 hash is stored on-chain. | Mitigated by design — PHI never enters the log schema |
| T-15 | **Compromised aggregator key** — attacker obtains `AGGREGATOR_PRIVATE_KEY` | Server compromise, env-var leakage, insecure secret management | Fraudulent round commits; approval of fabricated PoT; unauthorized slashing | Key is used only in `aggregator_wallet.py`. Aggregator address is stored per-model in `ModelRegistry`; model owner can rotate via `setAggregator`. No funds are held by the aggregator address. | Residual — key rotation requires model owner action; no on-chain key revocation list |
| T-16 | **Ponder indexer data integrity** — indexer serves stale or manipulated data to frontend | Indexer process crashes, reorgs not handled, or SQL injection via GraphQL | Frontend shows incorrect stake/reward/slash data | Indexer derives state solely from chain events (read-only). Smart contracts remain the source of truth. Frontend can cross-check critical values against RPC directly. | Residual — no on-chain hash of indexer state; users must trust Ponder's event replay correctness |
| T-17 | **SIWE nonce replay** — reuse a valid SIWE authentication message | Capture a valid SIWE message+signature and replay it to `/api/auth/verify` | Session creation without wallet interaction | Nonce store in `nonce-store.ts` is one-time use (`store.delete(nonce)` on first consumption). TTL is 5 minutes. | Mitigated — note: in-memory store is not shared across serverless instances; multi-instance deployments need Redis |

---

## 4. Security Properties Guaranteed by the Design

**P-1 Patient data locality.** Training data is processed only inside the hospital client process. The PoT log schema (`TrainingLog`) contains no PHI fields. Only the SHA-256 commitment is published on-chain; full log bytes travel only to the aggregator over Flower gRPC.

**P-2 PoT commitment binding.** A client cannot change its training log after committing. The on-chain hash is compared against the log the aggregator receives. Changing either invalidates the check.

**P-3 Aggregator authentication for round commits.** `ModelRegistry.commitRound` verifies an ECDSA signature over `(modelId, roundId, cid, participants, datasetSizes, chainId)`. No third party can commit a round without the aggregator's private key.

**P-4 Stake lock prevents withdrawal-before-slash.** `commitPoT` atomically extends `lockedUntilBlock` before the transaction settles. `withdraw` reverts for locked clients.

**P-5 Idempotent on-chain operations.** `confirm_pot_valid` and `report_pot_invalid` in `operations.py` check current on-chain state before submitting transactions. The `distributed` flag prevents double-distribution.

**P-6 No ETH held by aggregator.** The aggregator wallet signs and submits transactions but holds no staked ETH or reward ETH. Compromise of the key does not directly drain funds.

**P-7 Pro-rata reward fairness.** `RewardDistributor._rewardPlan` allocates rewards proportional to `datasetSize` among PoT-confirmed participants. The last recipient receives the remainder to avoid rounding dust being locked.

**P-8 Re-entrancy protection.** `RewardDistributor`, `StakingPool`, `ModelRegistry`, and `VerificationOracle` all inherit OpenZeppelin `ReentrancyGuard`. State changes precede external calls (checks-effects-interactions pattern).

---

## 5. Residual Risks and Known Limitations

**R-1 Dataset size is self-reported.** There is no zkProof or trusted hardware attestation of actual training set size. Inflated `datasetSize` values increase reward share without triggering any on-chain check.

**R-2 PoT checks are statistical, not cryptographic.** A sophisticated adversary who controls training can craft a loss curve and gradient delta that passes all five checks (Spearman, final loss, density, concentration, commitment). The checks raise the cost of attack but do not make it infeasible.

**R-3 Aggregator is a single point of failure.** If the aggregator withholds `confirmValid`, clients cannot self-certify. Admin key rotation (`setAggregator`) requires the model owner to be online and responsive. There is no decentralised aggregator fallback.

**R-4 Dev secret in JWT code.** `frontend/lib/jwt.ts` and `frontend/middleware.ts` fall back to a hard-coded 47-character secret if `AUTH_SECRET` is unset. A misconfigured production deploy would use a public, guessable secret.

**R-5 In-memory nonce store.** `frontend/lib/nonce-store.ts` uses a Node.js `Map`. Serverless or multi-replica deployments will share no nonce state, allowing replay across instances.

**R-6 IPFS availability.** Pinata is a centralised pinning service. If Pinata removes or loses a pin, the IPFS CID stored in `ModelRegistry` becomes unresolvable. No alternative gateway fallback is implemented.

**R-7 Partial slash on insufficient balance.** If a client's effective stake drops below `slashAmount` between commit and rejection (e.g., due to a previous slash in a different round), `StakingPool.slash` reverts rather than partial-slashing, and `reportInvalid` fails silently (idempotency guard in `operations.py` may skip already-rejected clients but the race is subtle).

**R-8 No formal audit.** The contracts have been tested with Foundry (unit + fuzz) and linted with Slither (see `docs/slither-pre-deploy.md`) but have not received an external security audit.

---

## 6. Mitigating Code References

| Threat | Primary mitigating file(s) |
|---|---|
| T-01, T-02 — lazy/poisoned training | `/proj/server/src/onchain_fl_server/pot/checks.py`, `/proj/server/src/onchain_fl_server/pot/verifier.py`, `/proj/server/src/onchain_fl_server/pot/constants.py` |
| T-03 — Sybil staking | `/proj/contracts/src/StakingPool.sol` (`minStake`, `stake()`) |
| T-04, T-08 — aggregator withholding / withdrawal race | `/proj/contracts/src/VerificationOracle.sol` (`commitPoT`, `lockUntil`), `/proj/contracts/src/StakingPool.sol` (`withdraw`, `StakeLocked`) |
| T-05 — signature forgery | `/proj/contracts/src/ModelRegistry.sol` (`_requireValidSignature`, `_validatedRoundId`) |
| T-05, T-06 — replay | `/proj/contracts/src/ModelRegistry.sol` (chain-id in digest, monotone `roundId`) |
| T-07 — hash collision | `/proj/client/src/onchain_fl_client/pot/logger.py` (`os.urandom` nonce, SHA-256), `/proj/server/src/onchain_fl_server/pot/verifier.py` |
| T-09, T-10 — early drain / re-entrancy | `/proj/contracts/src/RewardDistributor.sol` (`distributed` flag, `ReentrancyGuard`, `_isRewardEligible`) |
| T-11, T-12 — XSS / session theft | `/proj/frontend/lib/jwt.ts`, `/proj/frontend/middleware.ts`, `/proj/frontend/app/api/auth/verify/route.ts` |
| T-13 — IPFS substitution | `/proj/server/src/onchain_fl_server/ipfs/pinata.py` (content-addressed upload) |
| T-14 — PHI on-chain | `/proj/client/src/onchain_fl_client/pot/logger.py` (schema fields), `/proj/server/src/onchain_fl_server/pot/schemas.py` |
| T-15 — aggregator key compromise | `/proj/server/src/onchain_fl_server/chain/aggregator_wallet.py`, `/proj/contracts/src/ModelRegistry.sol` (`setAggregator`) |
| T-16 — indexer integrity | `/proj/indexer/ponder.schema.ts`, `/proj/indexer/ponder.config.ts` |
| T-17 — SIWE nonce replay | `/proj/frontend/lib/nonce-store.ts`, `/proj/frontend/app/api/auth/verify/route.ts` |
