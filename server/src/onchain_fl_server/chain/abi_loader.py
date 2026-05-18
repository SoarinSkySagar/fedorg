"""Utility to load contract ABIs from shared/abis/."""

import json
from pathlib import Path
from typing import Any

# Resolve the monorepo root relative to this file's location:
# server/src/onchain_fl_server/chain/abi_loader.py  →  ../../../../shared/abis/
_DEFAULT_ABI_DIR = Path(__file__).resolve().parents[5] / "shared" / "abis"


def load_abi(contract_name: str, abi_dir: Path | None = None) -> list[dict[str, Any]]:
    """Return the ABI for *contract_name* as a list of dicts.

    Looks for ``{contract_name}.json`` inside *abi_dir* (defaults to
    ``shared/abis/`` at the monorepo root).
    """
    directory = abi_dir or _DEFAULT_ABI_DIR
    abi_path = directory / f"{contract_name}.json"
    if not abi_path.exists():
        raise FileNotFoundError(f"ABI file not found: {abi_path}")
    with abi_path.open() as fh:
        data: list[dict[str, Any]] = json.load(fh)
    return data
