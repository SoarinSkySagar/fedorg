"""CLI entry point for the Flower server.

Usage:
    python -m onchain_fl_server.flower --model-id 0 --num-rounds 50
"""

import argparse

import flwr as flw

from onchain_fl_server.flower.strategy import PoTFedAvg


def main() -> None:
    parser = argparse.ArgumentParser(description="Onchain FL Flower aggregation server")
    parser.add_argument("--model-id", type=int, required=True, help="On-chain model ID")
    parser.add_argument("--num-rounds", type=int, default=10, help="Number of FL rounds")
    parser.add_argument("--min-clients", type=int, default=2, help="Minimum fit clients")
    parser.add_argument("--host", default="0.0.0.0", help="Server bind host")
    parser.add_argument("--port", type=int, default=8080, help="Server bind port")
    args = parser.parse_args()

    strategy = PoTFedAvg(
        model_id=args.model_id,
        min_fit_clients=args.min_clients,
        min_available_clients=args.min_clients,
        min_evaluate_clients=args.min_clients,
        fraction_fit=1.0,
        fraction_evaluate=1.0,
    )

    flw.server.start_server(
        server_address=f"{args.host}:{args.port}",
        config=flw.server.ServerConfig(num_rounds=args.num_rounds),
        strategy=strategy,
    )


if __name__ == "__main__":
    main()
