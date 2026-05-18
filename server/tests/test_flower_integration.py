"""Integration test for the Flower server strategy.

Marked as @pytest.mark.slow — requires Anvil, deployed contracts, and runs up to 30s.
"""

import pytest


@pytest.mark.slow
@pytest.mark.integration
def test_flower_integration_placeholder() -> None:
    """Placeholder: full integration test requires Anvil + deployed contracts.

    This test is tracked as a deliverable for P3.5 but cannot run until
    Phase 2 contracts are deployed to a test Anvil instance.

    Caveats: Full end-to-end test deferred until P3.5 acceptance criteria
    can be validated with real contract artifacts.
    """
    pytest.skip("Requires Anvil + deployed contracts (P2 must be complete)")
