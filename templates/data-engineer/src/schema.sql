-- Tabelas que o grader lê (arquivo protegido). O `src/cli.py` cria as tabelas antes de cada execução.

-- Etapa 1: um pedido por `order_id`.
CREATE TABLE IF NOT EXISTS orders (
    order_id    VARCHAR PRIMARY KEY,
    customer_id VARCHAR NOT NULL,
    order_date  DATE NOT NULL,
    amount      DECIMAL(12, 2) NOT NULL,
    status      VARCHAR NOT NULL,
    updated_at  TIMESTAMP NOT NULL  -- em UTC
);

-- Etapa 2: cada linha recusada, com o motivo e o texto original da linha.
CREATE TABLE IF NOT EXISTS rejected_rows (
    source_file VARCHAR NOT NULL,  -- só o nome do arquivo, como orders_2027_03.csv
    line_number INTEGER NOT NULL,  -- o cabeçalho é a linha 1
    reason      VARCHAR NOT NULL,
    raw         VARCHAR NOT NULL,  -- a linha sem o fim de linha
    PRIMARY KEY (source_file, line_number)
);

-- Etapa 2: o relatório de qualidade, uma linha por arquivo lido.
CREATE TABLE IF NOT EXISTS load_report (
    source_file   VARCHAR PRIMARY KEY,
    rows_read     INTEGER NOT NULL,  -- linhas de dados, sem o cabeçalho
    rows_loaded   INTEGER NOT NULL,  -- linhas que passaram na validação
    rows_rejected INTEGER NOT NULL
);
