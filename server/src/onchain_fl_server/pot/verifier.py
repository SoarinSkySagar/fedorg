"""Proof-of-Training verifier: commitment check + all statistical checks."""

import hashlib
from typing import Any

from onchain_fl_server.pot.canonical import canonical_json
from onchain_fl_server.pot.checks import (
    check_delta_concentration,
    check_delta_density,
    check_final_loss,
    check_loss_trend,
)
from onchain_fl_server.pot.schemas import TrainingLog, VerificationResult


def verify(
    commitment: bytes,
    log: TrainingLog,
    nonce: bytes,
    delta: dict[str, Any],
    dataset_size: int,
) -> VerificationResult:
    """Run all PoT checks and return a VerificationResult.

    Checks performed (in order):
    1. Commitment match — recompute SHA-256(canonical_json(log) || nonce)
       and compare to *commitment*
    2. Loss trend — Spearman correlation must be negative with p < 0.05
    3. Final loss — must be below dataset-size-scaled threshold
    4. Delta density — ≥5% of params must have changed
    5. Delta concentration — no single layer > 50% of total norm
    """
    failures: list[str] = []

    # Check 1: commitment match
    log_bytes = canonical_json(log.model_dump())
    expected = hashlib.sha256(log_bytes + nonce).digest()
    if expected != commitment:
        failures.append("commitment_mismatch")

    # Check 2: loss trend
    passed, reason = check_loss_trend(log)
    if not passed:
        failures.append(reason)

    # Check 3: final loss
    size = dataset_size or log.dataset_size or 1000
    passed, reason = check_final_loss(log, size)
    if not passed:
        failures.append(reason)

    # Check 4: delta density
    passed, reason = check_delta_density(delta)
    if not passed:
        failures.append(reason)

    # Check 5: delta concentration
    passed, reason = check_delta_concentration(delta)
    if not passed:
        failures.append(reason)

    return VerificationResult(passed=len(failures) == 0, failures=failures)
