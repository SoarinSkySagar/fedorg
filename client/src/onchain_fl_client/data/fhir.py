"""FHIR-compatible data loader with privacy-preserving transforms.

Three transforms applied in order:
1. SHA-256 pseudonymisation of patient IDs (salt from INSTITUTION_SALT env var).
2. Date-offset shifting (DATE_OFFSET_DAYS env var, default 0).
3. PII masking via spaCy NER when available; falls back to regex patterns.
"""

from __future__ import annotations

import hashlib
import json
import re
from collections.abc import Iterator
from datetime import date, timedelta
from pathlib import Path
from typing import Any

import structlog
from torch.utils.data import IterableDataset

from onchain_fl_client.chain.config import get_settings

logger: structlog.BoundLogger = structlog.get_logger(__name__)

# ---------------------------------------------------------------------------
# Regex fallback patterns for PII
# ---------------------------------------------------------------------------

_RE_EMAIL = re.compile(r"\b[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}\b")
_RE_PHONE = re.compile(
    r"\b(?:\+?\d{1,3}[\s\-.]?)?\(?\d{3}\)?[\s\-.]?\d{3}[\s\-.]?\d{4}\b"
)
_RE_SSN = re.compile(r"\b\d{3}[-\s]?\d{2}[-\s]?\d{4}\b")


def _mask_pii_regex(text: str) -> str:
    """Replace PII patterns with [REDACTED]."""
    text = _RE_EMAIL.sub("[REDACTED]", text)
    text = _RE_PHONE.sub("[REDACTED]", text)
    return _RE_SSN.sub("[REDACTED]", text)


def _load_spacy_model() -> Any:
    """Try to load a spaCy en_core_web_sm model; return None on failure."""
    try:
        import spacy  # type: ignore[import-not-found]

        return spacy.load("en_core_web_sm")
    except Exception:
        return None


_NLP: Any | None = None
_NLP_LOADED = False


def _get_nlp() -> Any | None:
    global _NLP, _NLP_LOADED
    if not _NLP_LOADED:
        _NLP = _load_spacy_model()
        _NLP_LOADED = True
        if _NLP is None:
            logger.warning("spacy_model_unavailable_falling_back_to_regex")
    return _NLP


def mask_pii(text: str) -> str:
    """Mask PII in *text* using spaCy NER when available, else regex."""
    nlp = _get_nlp()
    if nlp is not None:
        doc = nlp(text)
        masked = text
        # Replace named entities for PII-adjacent labels
        for ent in reversed(doc.ents):
            if ent.label_ in {"PERSON", "GPE", "ORG", "LOC", "FAC"}:
                masked = masked[: ent.start_char] + "[REDACTED]" + masked[ent.end_char :]
        return _mask_pii_regex(masked)
    return _mask_pii_regex(text)


# ---------------------------------------------------------------------------
# Pseudonymisation
# ---------------------------------------------------------------------------


def pseudonymise_patient_id(patient_id: str, salt: str = "") -> str:
    """Return SHA-256(salt + patient_id) hex digest as a stable pseudonym."""
    raw = (salt + patient_id).encode("utf-8")
    return hashlib.sha256(raw).hexdigest()


# ---------------------------------------------------------------------------
# Date shifting
# ---------------------------------------------------------------------------

_ISO_DATE_RE = re.compile(r"\b(\d{4}-\d{2}-\d{2})\b")


def _shift_date_str(match: re.Match[str], offset_days: int) -> str:
    try:
        d = date.fromisoformat(match.group(1))
        shifted = d + timedelta(days=offset_days)
        return shifted.isoformat()
    except ValueError:
        return match.group(0)


def shift_dates(text: str, offset_days: int) -> str:
    """Replace all ISO-8601 dates in *text* by adding *offset_days*."""
    if offset_days == 0:
        return text
    return _ISO_DATE_RE.sub(lambda m: _shift_date_str(m, offset_days), text)


# ---------------------------------------------------------------------------
# FHIR resource transform pipeline
# ---------------------------------------------------------------------------


def _transform_resource(resource: dict[str, Any], salt: str, offset_days: int) -> dict[str, Any]:
    """Apply all three privacy transforms to a FHIR resource dict."""
    # 1. Pseudonymise subject/patient reference
    subject = resource.get("subject") or resource.get("patient")
    if isinstance(subject, dict):
        ref = subject.get("reference", "")
        if ref:
            subject["reference"] = pseudonymise_patient_id(ref, salt)

    # 2. Date shifting — apply to the serialised form then re-parse
    raw_json = json.dumps(resource)
    shifted_json = shift_dates(raw_json, offset_days)

    # 3. PII masking on all string-valued leaves
    return _mask_strings_recursive(json.loads(shifted_json))  # type: ignore[no-any-return]


def _mask_strings_recursive(obj: Any) -> Any:  # noqa: ANN401
    if isinstance(obj, str):
        return mask_pii(obj)
    if isinstance(obj, dict):
        return {k: _mask_strings_recursive(v) for k, v in obj.items()}
    if isinstance(obj, list):
        return [_mask_strings_recursive(item) for item in obj]
    return obj


# ---------------------------------------------------------------------------
# FHIRDataset
# ---------------------------------------------------------------------------


class FHIRDataset(IterableDataset):  # type: ignore[type-arg]
    """Iterates over FHIR resource JSON files applying privacy transforms.

    Each file may contain a single resource dict or a FHIR Bundle (in which
    case each entry.resource is yielded separately).

    Args:
        data_dir: directory of .json FHIR files.
        salt: institution salt for pseudonymisation (defaults to env var).
        offset_days: days to shift dates (defaults to env var).
    """

    def __init__(
        self,
        data_dir: str | Path,
        salt: str | None = None,
        offset_days: int | None = None,
    ) -> None:
        self._data_dir = Path(data_dir)
        settings = get_settings()
        self._salt = salt if salt is not None else settings.institution_salt
        self._offset_days = offset_days if offset_days is not None else settings.date_offset_days

    def __iter__(self) -> Iterator[dict[str, Any]]:
        files = sorted(self._data_dir.glob("*.json"))
        if not files:
            logger.warning("fhir_dataset_no_files_found", data_dir=str(self._data_dir))
        for path in files:
            with path.open() as fh:
                raw: dict[str, Any] = json.load(fh)
            yield from self._yield_resources(raw)

    def _yield_resources(self, raw: dict[str, Any]) -> Iterator[dict[str, Any]]:
        if raw.get("resourceType") == "Bundle":
            for entry in raw.get("entry", []):
                resource = entry.get("resource")
                if isinstance(resource, dict):
                    yield _transform_resource(resource, self._salt, self._offset_days)
        else:
            yield _transform_resource(raw, self._salt, self._offset_days)
