"""Tests for TrainingLogger (P4.2) and canonical_json byte-identity with server."""

from __future__ import annotations

import hashlib

import pytest

from onchain_fl_client.pot.canonical import canonical_json
from onchain_fl_client.pot.logger import TrainingLogger

# ---------------------------------------------------------------------------
# canonical_json — must be byte-identical to server's pot/canonical.py
# ---------------------------------------------------------------------------


def test_canonical_json_deterministic() -> None:
    obj = {"b": 2, "a": 1}
    assert canonical_json(obj) == canonical_json(obj)


def test_canonical_json_key_order_independent() -> None:
    a = canonical_json({"b": 2, "a": 1})
    b = canonical_json({"a": 1, "b": 2})
    assert a == b


def test_canonical_json_nested_sorts_recursively() -> None:
    obj = {"outer": {"z": 9, "a": 1}}
    result = canonical_json(obj)
    assert result == b'{"outer":{"a":1,"z":9}}'


def test_canonical_json_no_whitespace() -> None:
    result = canonical_json({"x": 1})
    assert b" " not in result


def test_canonical_json_utf8_encoded() -> None:
    result = canonical_json({"emoji": "café"})
    assert isinstance(result, bytes)
    assert "café".encode() in result


def test_canonical_json_list_preserves_order() -> None:
    result = canonical_json([3, 1, 2])
    assert result == b"[3,1,2]"


def test_canonical_json_matches_server_implementation() -> None:
    """Byte-identity check: client and server must produce the same output."""
    # Inline the server's canonical_json to avoid import-time cross-package dep
    import json

    def server_canonical(obj: object) -> bytes:
        def sort_rec(o: object) -> object:
            if isinstance(o, dict):
                return {k: sort_rec(v) for k, v in sorted(o.items())}
            if isinstance(o, list):
                return [sort_rec(i) for i in o]
            return o

        return json.dumps(sort_rec(obj), separators=(",", ":"), ensure_ascii=False).encode("utf-8")

    payload = {
        "entries": [
            {"batch_idx": 0, "loss": 1.5, "batch_size": 32},
            {"batch_idx": 1, "loss": 1.2},
        ],
        "dataset_size": 1000,
    }
    assert canonical_json(payload) == server_canonical(payload)


# ---------------------------------------------------------------------------
# TrainingLogger — context manager behaviour
# ---------------------------------------------------------------------------


def test_logger_records_batches_and_finalises() -> None:
    with TrainingLogger(dataset_size=100) as log:
        log.record(batch_idx=0, loss=1.0, batch_size=32)
        log.record(batch_idx=1, loss=0.8, batch_size=32)
        log_dict, nonce, pot_hash = log.finalize()

    assert len(log_dict["entries"]) == 2
    assert log_dict["dataset_size"] == 100
    assert isinstance(nonce, bytes) and len(nonce) == 32
    assert isinstance(pot_hash, bytes) and len(pot_hash) == 32


def test_logger_nonce_is_random() -> None:
    """Two separate sessions must produce different nonces."""
    with TrainingLogger() as log1:
        log1.record(batch_idx=0, loss=1.0)
        _, nonce1, _ = log1.finalize()

    with TrainingLogger() as log2:
        log2.record(batch_idx=0, loss=1.0)
        _, nonce2, _ = log2.finalize()

    assert nonce1 != nonce2


def test_logger_pot_hash_is_sha256_of_canonical_json_plus_nonce() -> None:
    with TrainingLogger(dataset_size=50) as log:
        log.record(batch_idx=0, loss=0.5, batch_size=16)
        log_dict, nonce, pot_hash = log.finalize()

    expected = hashlib.sha256(canonical_json(log_dict) + nonce).digest()
    assert pot_hash == expected


def test_logger_same_log_different_nonce_gives_different_hash() -> None:
    """Nonce randomness means equal logs produce different hashes."""
    with TrainingLogger() as log1:
        log1.record(batch_idx=0, loss=1.0)
        _, _, hash1 = log1.finalize()

    with TrainingLogger() as log2:
        log2.record(batch_idx=0, loss=1.0)
        _, _, hash2 = log2.finalize()

    # Astronomically unlikely to collide
    assert hash1 != hash2


def test_logger_no_dataset_size_omits_key() -> None:
    with TrainingLogger() as log:
        log.record(batch_idx=0, loss=2.0)
        log_dict, _, _ = log.finalize()

    assert "dataset_size" not in log_dict


def test_logger_accuracy_and_batch_size_included_when_provided() -> None:
    with TrainingLogger() as log:
        log.record(batch_idx=0, loss=1.0, accuracy=0.75, batch_size=64)
        log_dict, _, _ = log.finalize()

    entry = log_dict["entries"][0]
    assert entry["accuracy"] == pytest.approx(0.75)
    assert entry["batch_size"] == 64


def test_logger_timestamp_ns_included_in_entries() -> None:
    with TrainingLogger() as log:
        log.record(batch_idx=0, loss=1.0)
        log_dict, _, _ = log.finalize()

    assert "timestamp_ns" in log_dict["entries"][0]
    assert isinstance(log_dict["entries"][0]["timestamp_ns"], int)


def test_logger_raises_if_no_batches_recorded() -> None:
    with TrainingLogger() as log, pytest.raises(ValueError, match="No batches were recorded"):
        log.finalize()


def test_logger_raises_if_finalize_called_twice() -> None:
    with TrainingLogger() as log:
        log.record(batch_idx=0, loss=1.0)
        log.finalize()
        with pytest.raises(RuntimeError, match="already been called"):
            log.finalize()


def test_logger_raises_on_record_after_finalize() -> None:
    with TrainingLogger() as log:
        log.record(batch_idx=0, loss=1.0)
        log.finalize()
        with pytest.raises(RuntimeError, match="already been finalised"):
            log.record(batch_idx=1, loss=0.5)


def test_logger_raises_if_used_without_context_manager() -> None:
    log = TrainingLogger()
    log.record(batch_idx=0, loss=1.0)
    with pytest.raises(RuntimeError, match="context manager"):
        log.finalize()


def test_logger_exception_in_with_block_does_not_suppress() -> None:
    with pytest.raises(ZeroDivisionError), TrainingLogger() as log:
        log.record(batch_idx=0, loss=1.0)
        raise ZeroDivisionError("training exploded")
