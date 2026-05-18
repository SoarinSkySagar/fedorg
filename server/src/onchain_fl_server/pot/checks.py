"""Individual Proof-of-Training statistical checks.

Each check is a pure function that returns (passed: bool, reason: str).
"""

import math
from typing import Any

import numpy as np
from scipy import stats

from onchain_fl_server.pot.constants import (
    CONCENTRATION_MAX_LAYER_FRACTION,
    DENSITY_MIN_DELTA,
    DENSITY_THRESHOLD,
    LOSS_THRESHOLD_BASE,
    LOSS_TREND_P_VALUE_THRESHOLD,
)
from onchain_fl_server.pot.schemas import TrainingLog


def check_loss_trend(log: TrainingLog) -> tuple[bool, str]:
    """Check that loss has a statistically significant decreasing trend.

    Uses Spearman rank correlation between batch index and loss.
    Requires correlation to be negative with p < LOSS_TREND_P_VALUE_THRESHOLD.
    """
    if len(log.entries) < 2:
        return False, "loss_trend: insufficient data points (< 2)"

    indices = np.array([e.batch_idx for e in log.entries], dtype=float)
    losses = np.array([e.loss for e in log.entries], dtype=float)

    corr_result = stats.spearmanr(indices, losses)
    corr: float = float(corr_result.statistic)
    pvalue: float = float(corr_result.pvalue)

    if corr >= 0 or pvalue >= LOSS_TREND_P_VALUE_THRESHOLD:
        return (
            False,
            f"loss_trend: correlation={corr:.4f} p={pvalue:.4f} "
            f"(need negative corr with p<{LOSS_TREND_P_VALUE_THRESHOLD})",
        )
    return True, ""


def check_final_loss(log: TrainingLog, dataset_size: int) -> tuple[bool, str]:
    """Check that the final loss is below a dataset-size-scaled threshold."""
    threshold = LOSS_THRESHOLD_BASE / math.log(max(dataset_size, 100))
    final_loss = log.entries[-1].loss
    if final_loss >= threshold:
        return (
            False,
            f"final_loss: {final_loss:.4f} >= threshold {threshold:.4f} "
            f"(dataset_size={dataset_size})",
        )
    return True, ""


def check_delta_density(delta: dict[str, Any]) -> tuple[bool, str]:
    """Check that at least DENSITY_THRESHOLD fraction of parameters changed.

    'Changed' means the absolute value exceeds DENSITY_MIN_DELTA.
    """
    total = 0
    changed = 0
    for arr in delta.values():
        flat: np.ndarray = np.asarray(arr, dtype=float).ravel()
        total += flat.size
        changed += int(np.sum(np.abs(flat) > DENSITY_MIN_DELTA))

    if total == 0:
        return False, "delta_density: empty delta"

    fraction = changed / total
    if fraction < DENSITY_THRESHOLD:
        return (
            False,
            f"delta_density: {fraction:.4f} < {DENSITY_THRESHOLD} "
            f"({changed}/{total} params changed)",
        )
    return True, ""


def check_delta_concentration(delta: dict[str, Any]) -> tuple[bool, str]:
    """Check that no single layer holds more than CONCENTRATION_MAX_LAYER_FRACTION of the norm.

    Prevents backdoor-poisoning attacks where updates are concentrated in
    the final classification layer.
    """
    layer_norms: list[float] = []
    for arr in delta.values():
        flat = np.asarray(arr, dtype=float).ravel()
        layer_norms.append(float(np.linalg.norm(flat)))

    total_norm = sum(layer_norms)
    if total_norm == 0:
        return False, "delta_concentration: total norm is zero"

    max_fraction = max(n / total_norm for n in layer_norms)
    if max_fraction >= CONCENTRATION_MAX_LAYER_FRACTION:
        return (
            False,
            f"delta_concentration: max_layer_fraction={max_fraction:.4f} "
            f">= {CONCENTRATION_MAX_LAYER_FRACTION}",
        )
    return True, ""
