import os
import tempfile
import pytest
from irs.irs import download_irs_csv, IRSType, insert_csv_to_table

def test_download_zipcode():
    with tempfile.NamedTemporaryFile(suffix=".csv", delete=False) as tmp:
        csv_path = tmp.name
    download_irs_csv(2022, csv_path, IRSType.ZIPCODE)
    assert os.path.exists(csv_path), "CSV file should be created"
    con = insert_csv_to_table(
        csv_path=csv_path,
        table_name="zipcode_table",
        backend="duckdb"
    )
    result = con.execute("SELECT COUNT(*) FROM zipcode_table").fetchone()
    assert result[0] > 0, "DuckDB zipcode_table should have rows"
    con.close()

def test_download_county():
    with tempfile.NamedTemporaryFile(suffix=".csv", delete=False) as tmp:
        csv_path = tmp.name
    download_irs_csv(2022, csv_path, IRSType.COUNTY)
    assert os.path.exists(csv_path), "CSV file should be created"
    con = insert_csv_to_table(
        csv_path=csv_path,
        table_name="county_table",
        backend="duckdb"
    )
    result = con.execute("SELECT COUNT(*) FROM county_table").fetchone()
    assert result[0] > 0, "DuckDB county_table should have rows"
    con.close()

if __name__ == "__main__":
    pytest.main([__file__])