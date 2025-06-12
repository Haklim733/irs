from enum import Enum
import io
import logging
from typing import Literal, Optional
import duckdb
import requests
import pyarrow as pa
import pyarrow.csv as csv

logger = logging.getLogger(__name__)

class IRSType(Enum):
    ZIPCODE = "zipcode"
    COUNTY = "county"


def download_irs_csv(year: int, data_type: IRSType) -> pa.Table:
    """
    Download IRS CSV file for the given year and data type, and return as a PyArrow Table.

    Args:
        year (int): The year to download (e.g., 2022).
        data_type (IRSType): The type of data to download (zipcode or county).

    Raises:
        Exception: If the file cannot be downloaded.
    """
    base_url = "https://www.irs.gov/pub/irs-soi/"
    yy = str(year)[-2:]

    if data_type == IRSType.ZIPCODE:
        filename = f"{yy}zpallagi.csv"
    elif data_type == IRSType.COUNTY:
        filename = f"{yy}incyallagi.csv"

    url = f"{base_url}{filename}"

    try:
        response = requests.get(url, stream=True)
        response.raise_for_status()
        table = csv.read_csv(io.BytesIO(response.content))
        return table
    except Exception as e:
        print(f"Failed to download {url}: {e}")
        raise


def insert_csv_to_table(
    table: pa.Table,
    table_name: str,
    backend: Literal["duckdb", "iceberg"],
    duckdb_path: Optional[str] = ":memory:",
    iceberg_table: Optional[object] = None,
    iceberg_append_args: Optional[dict] = None,
):
    """
    Insert a CSV file into a DuckDB or Iceberg table.

    Args:
        csv_path (str): Path to the CSV file.
        table_name (str): Name of the target table.
        backend (str): "duckdb" or "iceberg".
        duckdb_path (str, optional): Path to DuckDB database (default: ":memory:").
        iceberg_table (object, optional): PyIceberg Table object (required for Iceberg backend).
        iceberg_append_args (dict, optional): Extra arguments for Iceberg append (if needed).

    Raises:
        ValueError: If backend is not recognized or required arguments are missing.
    """
    if backend == "duckdb":
        con = duckdb.connect(duckdb_path)
        table_exists = con.execute(
            f"SELECT COUNT(*) FROM information_schema.tables WHERE table_name = '{table_name.lower()}'"
        ).fetchone()[0] > 0
        con.register("arrow_table", table)

        if not table_exists:
            con.execute(f"CREATE TABLE {table_name} AS SELECT * FROM arrow_table")
            logger.debug(f"Created DuckDB table {table_name} from CSV")
        else:
            con.execute(f"INSERT INTO {table_name} SELECT * FROM arrow_table")
            logger.debug(f"Inserted rows into existing DuckDB table {table_name}")
        return con
    elif backend == "iceberg":
        if iceberg_table is None:
            raise ValueError("You must provide a PyIceberg Table object for Iceberg backend.")
        iceberg_table.append(table, **(iceberg_append_args or {}))
        logger.debug(f"Inserted table into Iceberg table {table_name}")