"""Tests for the FHIR data loader (P4.4)."""

from __future__ import annotations

import hashlib
import json
import tempfile
from pathlib import Path

import pytest

from onchain_fl_client.data.fhir import (
    FHIRDataset,
    _mask_pii_regex,
    mask_pii,
    pseudonymise_patient_id,
    shift_dates,
)

_FIXTURES = Path(__file__).parent / "fixtures" / "fhir"


# ---------------------------------------------------------------------------
# pseudonymise_patient_id
# ---------------------------------------------------------------------------


def test_pseudonymise_is_sha256_of_salt_plus_id() -> None:
    patient_id = "Patient/patient-123"
    salt = "hospital-A"
    expected = hashlib.sha256((salt + patient_id).encode()).hexdigest()
    assert pseudonymise_patient_id(patient_id, salt) == expected


def test_pseudonymise_different_salts_produce_different_hashes() -> None:
    pid = "Patient/p1"
    h1 = pseudonymise_patient_id(pid, "saltA")
    h2 = pseudonymise_patient_id(pid, "saltB")
    assert h1 != h2


def test_pseudonymise_same_salt_deterministic() -> None:
    pid = "Patient/p1"
    assert pseudonymise_patient_id(pid, "salt") == pseudonymise_patient_id(pid, "salt")


def test_pseudonymise_empty_salt() -> None:
    pid = "Patient/p1"
    result = pseudonymise_patient_id(pid, "")
    assert len(result) == 64  # SHA-256 hex digest


# ---------------------------------------------------------------------------
# shift_dates
# ---------------------------------------------------------------------------


def test_shift_dates_positive_offset() -> None:
    result = shift_dates("Appointment on 2024-01-10", offset_days=5)
    assert "2024-01-15" in result


def test_shift_dates_negative_offset() -> None:
    result = shift_dates("2024-03-01 and 2024-03-31", offset_days=-7)
    assert "2024-02-23" in result
    assert "2024-03-24" in result


def test_shift_dates_zero_offset_is_identity() -> None:
    text = "Date: 2024-06-15"
    assert shift_dates(text, offset_days=0) == text


def test_shift_dates_multiple_dates_all_shifted() -> None:
    text = "From 2023-01-01 to 2023-12-31"
    result = shift_dates(text, offset_days=1)
    assert "2023-01-02" in result
    assert "2024-01-01" in result


def test_shift_dates_invalid_date_left_unchanged() -> None:
    # regex won't match this since it's not a valid YYYY-MM-DD pattern in the text
    text = "Not a date: 9999-99-99"
    # The regex will match "9999-99-99" but date.fromisoformat will fail, returning original
    result = shift_dates(text, offset_days=10)
    assert "9999-99-99" in result


# ---------------------------------------------------------------------------
# PII masking
# ---------------------------------------------------------------------------


def test_mask_pii_regex_removes_email() -> None:
    text = "Contact user@example.com for details"
    assert "[REDACTED]" in _mask_pii_regex(text)
    assert "user@example.com" not in _mask_pii_regex(text)


def test_mask_pii_regex_removes_phone() -> None:
    text = "Call 555-867-5309 today"
    result = _mask_pii_regex(text)
    assert "[REDACTED]" in result
    assert "555-867-5309" not in result


def test_mask_pii_regex_removes_ssn() -> None:
    text = "SSN: 123-45-6789"
    result = _mask_pii_regex(text)
    assert "[REDACTED]" in result


def test_mask_pii_no_pii_unchanged() -> None:
    text = "Blood pressure 120/80 mmHg"
    assert _mask_pii_regex(text) == text


def test_mask_pii_falls_back_gracefully() -> None:
    """mask_pii should work even if spaCy is unavailable (regex path)."""
    text = "Email test@test.com here"
    result = mask_pii(text)
    assert "[REDACTED]" in result
    assert "test@test.com" not in result


# ---------------------------------------------------------------------------
# FHIRDataset — single resource file
# ---------------------------------------------------------------------------


def test_fhir_dataset_yields_one_resource_from_single_file() -> None:
    ds = FHIRDataset(_FIXTURES, salt="test-salt", offset_days=0)
    resources = list(ds)
    # One bundle (2 entries) + one single resource = 3 total
    assert len(resources) == 3


def test_fhir_dataset_pseudonymises_patient_reference() -> None:
    ds = FHIRDataset(_FIXTURES, salt="test-salt", offset_days=0)
    resources = list(ds)
    for r in resources:
        subject = r.get("subject") or r.get("patient")
        if subject:
            ref = subject.get("reference", "")
            # After pseudonymisation, the ref should be a 64-char hex digest
            assert len(ref) == 64, f"Expected pseudonymised ref, got: {ref!r}"


def test_fhir_dataset_shifts_dates() -> None:
    ds = FHIRDataset(_FIXTURES, salt="", offset_days=10)
    resources = list(ds)
    # original date 2024-03-15 shifted +10 = 2024-03-25
    raw = json.dumps(resources)
    assert "2024-03-25" in raw


def test_fhir_dataset_masks_pii_in_notes() -> None:
    ds = FHIRDataset(_FIXTURES, salt="", offset_days=0)
    resources = list(ds)
    raw = json.dumps(resources)
    # Phone number from fixture should be masked
    assert "555-867-5309" not in raw


def test_fhir_dataset_empty_dir_yields_nothing() -> None:
    with tempfile.TemporaryDirectory() as tmp:
        ds = FHIRDataset(tmp, salt="", offset_days=0)
        assert list(ds) == []


def test_fhir_dataset_bundle_yields_all_entries() -> None:
    bundle_dir = Path(tempfile.mkdtemp())
    bundle_path = bundle_dir / "bundle.json"
    bundle = {
        "resourceType": "Bundle",
        "type": "collection",
        "entry": [
            {"resource": {"resourceType": "Condition", "subject": {"reference": "p1"}}},
            {"resource": {"resourceType": "Observation", "subject": {"reference": "p2"}}},
            {"resource": {"resourceType": "MedicationRequest", "subject": {"reference": "p3"}}},
        ],
    }
    bundle_path.write_text(json.dumps(bundle))
    ds = FHIRDataset(bundle_dir, salt="s", offset_days=0)
    resources = list(ds)
    assert len(resources) == 3


def test_fhir_dataset_uses_env_salt_by_default(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("INSTITUTION_SALT", "env-salt-xyz")
    from onchain_fl_client.chain.config import get_settings

    get_settings.cache_clear()

    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp) / "r.json"
        resource = {"resourceType": "Observation", "subject": {"reference": "Patient/p1"}}
        path.write_text(json.dumps(resource))

        ds = FHIRDataset(tmp)
        resources = list(ds)

    expected = pseudonymise_patient_id("Patient/p1", "env-salt-xyz")
    assert resources[0]["subject"]["reference"] == expected
