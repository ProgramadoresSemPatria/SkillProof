FROM python:3.12-slim

WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY skillproof.config.json .
COPY src ./src

RUN useradd --create-home app
USER app

# A plataforma monta o lote em /input (só leitura) e a pasta do banco em /output.
CMD ["python", "-m", "src.cli", "--input", "/input", "--db", "/output/warehouse.duckdb"]
