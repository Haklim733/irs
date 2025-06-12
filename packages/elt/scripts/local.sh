#!/bin/bash

YEAR=2023

# Create ind_zipcode table in DuckDB
# uv run python scripts/create_tables.py \
#     --backend duckdb \
#     --table-name ind_zipcode \
#     --ddl ddl/ind_zipcode_${YEAR}.sql \
#     --duckdb-path db.db \
#     --recreate

# Create ind_county table in DuckDB
uv run python -m src.irs.create_tables \
    --backend duckdb \
    --table-name ind_county \
    --ddl ./ddl/individual_county.ddl \
    --duckdb-path db.db \
    --recreate