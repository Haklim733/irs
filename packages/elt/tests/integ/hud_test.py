import os
import tempfile
import pytest
import logging
from irs.hud import download_hud_crosswalk, load_crosswalk_to_duckdb

logger = logging.getLogger(__name__)

@pytest.mark.parametrize("crosswalk_type", ["tract", "county"])
def test_download_and_load_crosswalk(crosswalk_type):
    state = "VA"
    year = 2021

    with tempfile.NamedTemporaryFile(suffix=".csv", delete=False) as tmp:
        csv_path = tmp.name

    # Download the crosswalk
    download_hud_crosswalk(state=state, year=year, out_csv_path=csv_path, crosswalk_type=crosswalk_type)
    assert os.path.exists(csv_path), "CSV file should be created"

    # Load into DuckDB and check contents
    con = load_crosswalk_to_duckdb(table_name="crosswalk", csv_path=csv_path)
    # Check table exists and has rows
    result = con.execute("SELECT COUNT(*) FROM crosswalk").fetchone()
    assert result[0] > 0, f"Crosswalk table should have rows for {crosswalk_type}"

    con.sql("PRAGMA table_info('crosswalk')").show()
    columns = [desc[1] for desc in con.execute("PRAGMA table_info('crosswalk')").fetchall()]
    if crosswalk_type == "tract":
        expected = {'zip', 'geoid', 'res_ratio', 'bus_ratio', 'oth_ratio', 'tot_ratio', 'city', 'state'}
        assert expected.issubset(set(columns)), f"Missing columns in tract crosswalk: {set(expected) - set(columns)}"
    elif crosswalk_type == "county":
        expected = {'zip', 'geoid', 'res_ratio', 'bus_ratio', 'oth_ratio', 'tot_ratio', 'city', 'state'}
        assert expected.issubset(set(columns)), f"Missing columns in county crosswalk: {set(expected) - set(columns)}"

    con.close()