# ---------- Étape 1 : installation des dépendances ----------
FROM python:3.13-slim AS builder
WORKDIR /app
RUN pip install --no-cache-dir uv
ENV UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy
COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev --no-install-project

# ---------- Étape 2 : image d'exécution minimale ----------
FROM python:3.13-slim

# Correctifs de sécurité des paquets système, retrait de pip (inutile à l'exécution,
# il embarque des copies vulnérables de urllib3/msgpack) + utilisateur non-root
RUN apt-get update \
    && apt-get upgrade -y --no-install-recommends \
    && rm -rf /var/lib/apt/lists/* \
    && python -m pip uninstall -y pip \
    && groupadd --system app \
    && useradd --system --gid app --home-dir /app --no-create-home app

WORKDIR /app
COPY --from=builder /app/.venv /app/.venv
COPY src ./src
RUN mkdir -p uploads/cvs uploads/logos && chown -R app:app /app/uploads

ENV PATH="/app/.venv/bin:$PATH" \
    PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

USER app
EXPOSE 8000

HEALTHCHECK --interval=10s --timeout=5s --start-period=20s --retries=5 \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:8000/')"

CMD ["sh", "-c", "python -m src.seed && uvicorn src.main:app --host 0.0.0.0 --port 8000"]
