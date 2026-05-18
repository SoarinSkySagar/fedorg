"""Flower ServerApp using PoTFedAvg strategy."""

import os

import flwr as flw
from flwr.common import Context
from flwr.server import ServerAppComponents, ServerConfig

from onchain_fl_server.flower.strategy import PoTFedAvg


def server_fn(context: Context) -> ServerAppComponents:
    """Construct and return the Flower server components."""
    num_rounds = int(os.environ.get("NUM_ROUNDS", "10"))
    min_fit_clients = int(os.environ.get("MIN_FIT_CLIENTS", "2"))
    min_available_clients = int(os.environ.get("MIN_AVAILABLE_CLIENTS", "2"))
    model_id = int(os.environ.get("MODEL_ID", "0"))

    strategy = PoTFedAvg(
        model_id=model_id,
        min_fit_clients=min_fit_clients,
        min_available_clients=min_available_clients,
        min_evaluate_clients=min_fit_clients,
        fraction_fit=1.0,
        fraction_evaluate=1.0,
    )
    config = ServerConfig(num_rounds=num_rounds)
    return ServerAppComponents(strategy=strategy, config=config)


app = flw.server.ServerApp(server_fn=server_fn)
