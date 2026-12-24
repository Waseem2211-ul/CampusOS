FROM node:22-bookworm-slim AS client
WORKDIR /web
COPY web/package*.json ./
RUN npm ci --no-audit --no-fund
COPY web/ ./
RUN npm run build

FROM python:3.12-slim
WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 DEMO_MODE=false COOKIE_SECURE=true
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt "psycopg[binary]>=3.2,<4" && useradd --create-home campus && chown campus /app
COPY server/ server/
COPY --from=client /web/dist web/dist
USER campus
EXPOSE 8000
CMD ["sh","-c","exec python -m uvicorn server.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
