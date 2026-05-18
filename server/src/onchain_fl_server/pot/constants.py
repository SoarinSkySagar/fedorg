"""Proof-of-Training verification constants."""

# Base threshold for the final-loss check: threshold = LOSS_THRESHOLD_BASE / log(max(size, 100))
LOSS_THRESHOLD_BASE: float = 5.0

# Minimum fraction of parameters that must have changed meaningfully
DENSITY_THRESHOLD: float = 0.05

# Minimum absolute change to count as "changed" in the density check
DENSITY_MIN_DELTA: float = 1e-7

# Maximum allowed fraction of total norm in a single layer (for concentration check)
CONCENTRATION_MAX_LAYER_FRACTION: float = 0.5

# Spearman p-value threshold for the loss-trend check
LOSS_TREND_P_VALUE_THRESHOLD: float = 0.05
