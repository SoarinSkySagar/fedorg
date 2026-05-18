FROM python:3.11-slim AS builder

WORKDIR /app

RUN pip install --no-cache-dir build

COPY pyproject.toml ./
COPY src/ ./src/

RUN pip install --no-cache-dir ".[dev]" --target /app/deps


FROM python:3.11-slim

WORKDIR /app

COPY --from=builder /app/deps /app/deps
COPY --from=builder /app/src /app/src

ENV PYTHONPATH=/app/deps:/app/src
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

EXPOSE 8000

CMD ["python", "-m", "uvicorn", "onchain_fl_server.api.app:app", "--host", "0.0.0.0", "--port", "8000"]
