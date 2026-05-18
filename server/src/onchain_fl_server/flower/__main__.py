"""CLI entry point for the Flower server.

Usage:
    python -m onchain_fl_server.flower --model-id 1 --num-rounds 10
"""

import argparse
import os

import flwr as flw


def main() -> None:
    parser = argparse.ArgumentParser(description="Onchain FL Flower aggregation server")
    parser.add_argument("--model-id", type=int, required=True, help="On-chain model ID")
    parser.add_argument("--num-rounds", type=int, default=10, help="Number of FL rounds")
    parser.add_argument("--min-clients", type=int, default=2, help="Minimum fit clients")
    parser.add_argument("--host", default="0.0.0.0", help="Server bind host")
    parser.add_argument("--port", type=int, default=8080, help="Server bind port")
    args = parser.parse_args()

    os.environ["MODEL_ID"] = str(args.model_id)
    os.environ["NUM_ROUNDS"] = str(args.num_rounds)
    os.environ["MIN_FIT_CLIENTS"] = str(args.min_clients)
    os.environ["MIN_AVAILABLE_CLIENTS"] = str(args.min_clients)

    server_address = f"{args.host}:{args.port}"
    flw.server.start_server(
        server_address=server_address,
        config=flw.server.ServerConfig(num_rounds=args.num_rounds),
    )


if __name__ == "__main__":
    main()
