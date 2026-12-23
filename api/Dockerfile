# The API image that Render builds and runs (see render.yaml at the repo root).
FROM python:3.14-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    UV_PYTHON_DOWNLOADS=never \
    UV_PROJECT_ENVIRONMENT=/app/.venv \
    PATH=/app/.venv/bin:$PATH

RUN pip install --no-cache-dir uv==0.13.6 \
    && useradd --create-home --uid 10001 whence

WORKDIR /app

# Dependencies come from the lockfile only, and sit in their own layer so a
# code change does not reinstall them.
COPY pyproject.toml uv.lock ./
RUN uv sync --locked --no-dev --no-install-project

COPY alembic.ini ./
COPY migrations ./migrations
COPY app ./app

USER whence

# Render's free plan has no pre-deploy step, so migrations run here, before the
# server starts. The plan runs one instance, so two migrations never overlap.
CMD ["sh", "-c", "alembic upgrade head && exec uvicorn app.main:create_app --factory --host 0.0.0.0 --port ${PORT:-10000}"]
