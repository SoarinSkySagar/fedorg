"""FastAPI application entry point for the Onchain FL Aggregator."""

import importlib.metadata
import logging
from collections.abc import Awaitable, Callable

import structlog
from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from onchain_fl_server.api.routes import models as models_router
from onchain_fl_server.api.routes import rounds as rounds_router
from onchain_fl_server.api.routes import submissions as submissions_router
from onchain_fl_server.chain.config import get_settings
from onchain_fl_server.models.schemas import ErrorResponse, HealthResponse

# ---------------------------------------------------------------------------
# Version
# ---------------------------------------------------------------------------

try:
    _VERSION = importlib.metadata.version("onchain_fl_server")
except importlib.metadata.PackageNotFoundError:
    _VERSION = "0.0.0-dev"

# ---------------------------------------------------------------------------
# Logging setup
# ---------------------------------------------------------------------------

structlog.configure(
    processors=[
        structlog.contextvars.merge_contextvars,
        structlog.processors.add_log_level,
        structlog.processors.TimeStamper(fmt="iso"),
        structlog.dev.ConsoleRenderer(),
    ],
    wrapper_class=structlog.make_filtering_bound_logger(logging.DEBUG),
    logger_factory=structlog.PrintLoggerFactory(),
    cache_logger_on_first_use=True,
)

logger: structlog.BoundLogger = structlog.get_logger(__name__)


# ---------------------------------------------------------------------------
# App factory
# ---------------------------------------------------------------------------


def create_app() -> FastAPI:
    settings = get_settings()

    application = FastAPI(
        title="Onchain FL Aggregator",
        version=_VERSION,
        description="Off-chain aggregation server for the Onchain Federated Learning Framework.",
    )

    # CORS
    origins = ["http://localhost:3000", settings.frontend_url]
    application.add_middleware(
        CORSMiddleware,
        allow_origins=list(set(origins)),
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Structured request logging middleware
    @application.middleware("http")
    async def log_requests(
        request: Request,
        call_next: Callable[[Request], Awaitable[Response]],
    ) -> Response:
        structlog.contextvars.clear_contextvars()
        structlog.contextvars.bind_contextvars(
            method=request.method,
            path=str(request.url.path),
        )
        response = await call_next(request)
        logger.info("http_request", status_code=response.status_code)
        return response

    # Custom exception handlers
    @application.exception_handler(ValueError)
    async def value_error_handler(_: Request, exc: ValueError) -> JSONResponse:
        return JSONResponse(
            status_code=422,
            content=ErrorResponse(error="validation_error", detail=str(exc)).model_dump(),
        )

    @application.exception_handler(PermissionError)
    async def permission_error_handler(_: Request, exc: PermissionError) -> JSONResponse:
        return JSONResponse(
            status_code=403,
            content=ErrorResponse(error="forbidden", detail=str(exc)).model_dump(),
        )

    @application.exception_handler(Exception)
    async def generic_error_handler(_: Request, exc: Exception) -> JSONResponse:
        logger.exception("unhandled_exception", exc_info=exc)
        return JSONResponse(
            status_code=500,
            content=ErrorResponse(
                error="internal_server_error", detail="An unexpected error occurred."
            ).model_dump(),
        )

    # Health endpoint
    @application.get("/health", response_model=HealthResponse, tags=["meta"])
    async def health() -> HealthResponse:
        return HealthResponse(status="ok", version=_VERSION)

    # Routers
    application.include_router(rounds_router.router, prefix="/api/v1")
    application.include_router(submissions_router.router, prefix="/api/v1")
    application.include_router(models_router.router, prefix="/api/v1")

    return application


app = create_app()
