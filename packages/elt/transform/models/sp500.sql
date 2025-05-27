MODEL (
  name stocks.sp500,
  kind SEED (
    path '../seeds/sp500.csv'
  ),
  columns (
    exchange VARCHAR(10) NOT NULL,
    symbol VARCHAR(10) NOT NULL PRIMARY KEY,
    short_name VARCHAR(100) NOT NULL,
    long_name VARCHAR(100) NOT NULL,
    sector VARCHAR(100) NOT NULL,
    industry VARCHAR(100) NOT NULL,
    current_price DECIMAL(13,6) NOT NULL,
    marketcap BIGINT NOT NULL,
    ebitda DECIMAL(22, 2) NOT NULL,
    revenue_growth DECIMAL(13,6) NOT NULL,
    city VARCHAR(100) NOT NULL,
    state VARCHAR(100) NOT NULL,
    country VARCHAR(100) NOT NULL,
    full_time_employees INT NOT NULL,
    description VARCHAR(1000) NOT NULL,
    weight DECIMAL(13,6) NOT NULL
  ),
  grain (symbol)
);
  