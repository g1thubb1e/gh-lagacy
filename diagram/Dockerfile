FROM oven/bun:1.3.11 AS bun-runtime
FROM python:3.14-slim

WORKDIR /app

COPY --from=bun-runtime /usr/local/bin/bun /usr/local/bin/bun

# Install pinned uv from PyPI to avoid depending on GHCR availability during deploys.
RUN pip install --no-cache-dir uv==0.11.2

# Copy dependency manifests first for better layer caching
COPY pyproject.toml uv.lock ./
COPY package.json ./
COPY bun.lock ./

# Install pinned runtime dependencies from uv lockfile
RUN uv sync --frozen --no-dev --no-install-project
RUN bun install --production --frozen-lockfile

# Copy application code
COPY . .

EXPOSE 8000

CMD ["uv", "run", "--no-dev", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--timeout-keep-alive", "300", "--loop", "uvloop", "--http", "httptools"]
