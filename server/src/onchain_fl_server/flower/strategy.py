"""PoTFedAvg — FedAvg strategy with Proof-of-Training verification."""

import io
import json
from typing import Any

import structlog
import torch
from flwr.common import FitIns, FitRes, Parameters, Scalar
from flwr.server.client_proxy import ClientProxy
from flwr.server.strategy import FedAvg

from onchain_fl_server.chain.contracts import get_verification_oracle
from onchain_fl_server.chain.operations import confirm_pot_valid, report_pot_invalid
from onchain_fl_server.ipfs.pinata import IPFSManager
from onchain_fl_server.pot.schemas import TrainingLog
from onchain_fl_server.pot.verifier import verify as pot_verify

logger: structlog.BoundLogger = structlog.get_logger(__name__)


def _deserialize_parameters(params: Parameters) -> list[Any]:
    """Convert Flower Parameters to a list of numpy arrays."""

    arrays = []
    for tensor_bytes in params.tensors:
        buf = io.BytesIO(tensor_bytes)
        tensor = torch.load(buf, weights_only=True)
        arrays.append(tensor.numpy())
    return arrays


def _compute_delta(old_params: list[Any], new_params: list[Any]) -> dict[str, Any]:

    delta: dict[str, Any] = {}
    for i, (old, new) in enumerate(zip(old_params, new_params, strict=False)):
        delta[f"layer_{i}"] = (
            new.astype(float) - old.astype(float)
            if hasattr(new, "astype")
            else float(new) - float(old)
        )
    return delta


class PoTFedAvg(FedAvg):
    """FedAvg strategy that verifies Proof-of-Training commitments before aggregation."""

    def __init__(self, model_id: int, **kwargs: Any) -> None:
        super().__init__(**kwargs)
        self._model_id = model_id
        self._ipfs = IPFSManager()
        self._current_global_params: list[Any] | None = None

    def aggregate_fit(
        self,
        server_round: int,
        results: list[tuple[ClientProxy, FitRes]],
        failures: list[tuple[ClientProxy, FitRes] | BaseException],
    ) -> tuple[Parameters | None, dict[str, Scalar]]:
        import asyncio

        loop = asyncio.new_event_loop()
        try:
            surviving_results = loop.run_until_complete(
                self._verify_and_filter(server_round, results)
            )
        finally:
            loop.close()

        if not surviving_results:
            logger.warning("no_surviving_results", server_round=server_round)
            return None, {}

        aggregated, metrics = super().aggregate_fit(server_round, surviving_results, failures)

        if aggregated is not None:
            loop = asyncio.new_event_loop()
            try:
                loop.run_until_complete(
                    self._upload_and_commit(server_round, aggregated, surviving_results)
                )
            finally:
                loop.close()

        return aggregated, metrics

    def configure_fit(
        self,
        server_round: int,
        parameters: Parameters,
        client_manager: Any,
    ) -> list[tuple[ClientProxy, FitIns]]:
        instructions = super().configure_fit(server_round, parameters, client_manager)
        configured: list[tuple[ClientProxy, FitIns]] = []
        for client, fit_ins in instructions:
            config = dict(fit_ins.config)
            config["model_id"] = self._model_id
            config["round_id"] = server_round
            configured.append((client, FitIns(fit_ins.parameters, config)))
        return configured

    async def _verify_and_filter(
        self,
        server_round: int,
        results: list[tuple[ClientProxy, FitRes]],
    ) -> list[tuple[ClientProxy, FitRes]]:
        surviving = []
        oracle = get_verification_oracle()

        for client_proxy, fit_res in results:
            client_address = fit_res.metrics.get("client_address", "")
            if not isinstance(client_address, str):
                client_address = str(client_address)

            pot_hash_hex = fit_res.metrics.get("pot_hash", "")
            nonce_hex = fit_res.metrics.get("nonce", "")
            log_json = fit_res.metrics.get("training_log", fit_res.metrics.get("log_json", "{}"))

            if not isinstance(pot_hash_hex, str):
                pot_hash_hex = str(pot_hash_hex)
            if not isinstance(nonce_hex, str):
                nonce_hex = str(nonce_hex)
            if not isinstance(log_json, str):
                log_json = str(log_json)

            try:
                commitment = bytes.fromhex(pot_hash_hex)
                nonce = bytes.fromhex(nonce_hex)
                log_dict = json.loads(log_json)
                training_log = TrainingLog(**log_dict)
            except Exception as exc:
                logger.warning(
                    "pot_metadata_parse_error",
                    client=client_address,
                    error=str(exc),
                )
                await report_pot_invalid(self._model_id, server_round, client_address, "metadata_parse_error")
                continue

            # Verify on-chain commitment matches
            on_chain_hash: bytes = oracle.functions.potHashes(self._model_id, server_round, client_address).call()
            if on_chain_hash != commitment:
                logger.warning(
                    "pot_commitment_mismatch",
                    client=client_address,
                    round=server_round,
                )
                await report_pot_invalid(self._model_id, server_round, client_address, "commitment_mismatch")
                continue

            # Compute delta from submitted vs current global params
            new_params = _deserialize_parameters(fit_res.parameters)
            delta = (
                _compute_delta(self._current_global_params, new_params)
                if self._current_global_params
                else {f"layer_{i}": p for i, p in enumerate(new_params)}
            )

            dataset_size = fit_res.num_examples
            result = pot_verify(commitment, training_log, nonce, delta, dataset_size)

            if not result.passed:
                reason = "; ".join(result.failures)
                logger.warning(
                    "pot_verification_failed",
                    client=client_address,
                    failures=result.failures,
                )
                await report_pot_invalid(self._model_id, server_round, client_address, reason)
                continue

            await confirm_pot_valid(self._model_id, server_round, client_address)
            surviving.append((client_proxy, fit_res))

        return surviving

    async def _upload_and_commit(
        self,
        server_round: int,
        aggregated: Parameters,
        surviving_results: list[tuple[ClientProxy, FitRes]],
    ) -> None:
        import numpy as np

        from onchain_fl_server.chain.operations import commit_round

        buf = io.BytesIO()
        tensors = [torch.from_numpy(np.asarray(t)) for t in _deserialize_parameters(aggregated)]
        torch.save(tensors, buf)
        cid = await self._ipfs.upload(buf.getvalue(), name=f"round_{server_round}.pt")

        participants = []
        sizes = []
        for _, fit_res in surviving_results:
            addr = fit_res.metrics.get("client_address", "")
            participants.append(str(addr))
            sizes.append(int(fit_res.num_examples))

        await commit_round(self._model_id, server_round, cid, participants, sizes)
        logger.info("round_committed", server_round=server_round, cid=cid)
