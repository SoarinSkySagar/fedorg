"""Canonical JSON serialisation for Proof-of-Training hash computation.

Must produce byte-identical output to the server's pot/canonical.py for the
same logical input.  Rules:
  - Keys sorted recursively
  - No whitespace (separators=(',', ':'))
  - UTF-8 encoded bytes
"""

import json
from typing import Any


def _sort_keys_recursive(obj: Any) -> Any:  # noqa: ANN401
    if isinstance(obj, dict):
        return {k: _sort_keys_recursive(v) for k, v in sorted(obj.items())}
    if isinstance(obj, list):
        return [_sort_keys_recursive(item) for item in obj]
    return obj


def canonical_json(obj: Any) -> bytes:  # noqa: ANN401
    """Serialise *obj* to canonical JSON bytes (sorted keys, no whitespace)."""
    normalised = _sort_keys_recursive(obj)
    return json.dumps(normalised, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
