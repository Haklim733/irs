from enum import Enum
import io
import logging
from typing import Literal, Optional, Union
import duckdb
import requests
import pyarrow as pa
import pyarrow.csv as csv

logger = logging.getLogger(__name__)

class IRSType(Enum):
    ZIPCODE = "zipcode"
    COUNTY = "county"


def download_irs_csv(year: int, dest_path: Union[str, io.BytesIO], data_type: IRSType):
    """
    Download IRS CSV file for the given year and data type, and save to dest_path.

    Args:
        year (int): The year to download (e.g., 2022).
        dest_path (str or BytesIO): The file path or file-like object to save the downloaded CSV.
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
    else:
        raise ValueError("Invalid data_type. Use IRSType.ZIPCODE or IRSType.COUNTY.")

    url = f"{base_url}{filename}"

    try:
        response = requests.get(url, stream=True)
        response.raise_for_status()
        if isinstance(dest_path, str):
            import os
            os.makedirs(os.path.dirname(dest_path), exist_ok=True)
            with open(dest_path, "wb") as f:
                for chunk in response.iter_content(chunk_size=8192):
                    if chunk:
                        f.write(chunk)
        elif hasattr(dest_path, "write"):
            for chunk in response.iter_content(chunk_size=8192):
                if chunk:
                    dest_path.write(chunk)
        else:
            raise ValueError("dest_path must be a file path or a file-like object with a write() method.")
        print(f"Downloaded {filename} to {dest_path}")
    except Exception as e:
        print(f"Failed to download {url}: {e}")
        raise


def insert_csv_to_table(
    csv_path: str,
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
        if not table_exists:
            con.execute(f"CREATE TABLE {table_name} AS SELECT * FROM read_csv_auto('{csv_path}', header=1, ignore_errors=true)")
            logger.debug(f"Created DuckDB table {table_name} from CSV")
        else:
            con.execute(f"INSERT INTO {table_name} SELECT * FROM read_csv_auto('{csv_path}')")
            logger.debug(f"Inserted rows into existing DuckDB table {table_name}")
        return con
    elif backend == "iceberg":
        if iceberg_table is None:
            raise ValueError("You must provide a PyIceberg Table object for Iceberg backend.")
        df = pa.csv.read_csv(csv_path)
        iceberg_table.append(df, **(iceberg_append_args or {}))
        logger.debug(f"Inserted CSV into Iceberg table {table_name}")