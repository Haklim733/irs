import os
import requests
import duckdb
import tempfile
import logging
logger = logging.getLogger(__name__)

def download_hud_crosswalk(state: str, year: int, out_csv_path: str, crosswalk_type: str = "tract"):
    """
    Download HUD ZIP-TRACT or ZIP-COUNTY crosswalk for a given state and year, and save as CSV.
    crosswalk_type: "tract" or "county"
    """
    # HUD API types: 1 = ZIP-TRACT, 2 = ZIP-COUNTY
    type_map = {"tract": 1, "county": 2}
    if crosswalk_type not in type_map:
        raise ValueError("crosswalk_type must be 'tract' or 'county'")
    api_type = type_map[crosswalk_type]

    url = f"https://www.huduser.gov/hudapi/public/usps?type={api_type}&year={year}&query={state}"
    token = os.getenv("HUD_API_KEY")
    if not token:
        raise RuntimeError("HUD_API_KEY not found in environment variables")
    headers = {"Authorization": f"Bearer {token}"}

    response = requests.get(url, headers=headers)
    if response.status_code != 200:
        raise RuntimeError(f"HUD API error: {response.status_code} - {response.text}")

    results = response.json()["data"]["results"]
    if not results:
        raise RuntimeError(f"No results returned from HUD API for {state} {year} ({crosswalk_type})")

    import csv
    with open(out_csv_path, "w", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=results[0].keys())
        writer.writeheader()
        writer.writerows(results)

def load_crosswalk_to_duckdb(csv_path: str, db_path: str = ":memory:"):
    """
    Load the HUD crosswalk CSV into DuckDB and return the connection.
    """
    con = duckdb.connect(database=db_path)
    con.execute(f"""
        CREATE TABLE crosswalk AS
        SELECT * FROM read_csv_auto('{csv_path}')
    """)
    return con

def main():
    state = "VA"
    year = 2021

    with tempfile.NamedTemporaryFile(suffix=".csv", delete=False) as tmp:
        csv_path = tmp.name

    # Download ZIP-COUNTY crosswalk (use "tract" for ZIP-TRACT)
    download_hud_crosswalk(state, year, csv_path, crosswalk_type="county")
    con = load_crosswalk_to_duckdb(csv_path)

    return con


if __name__ == "__main__":
    main()