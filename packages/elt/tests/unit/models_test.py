import logging
from pathlib import Path
from elt.src.irs.models import TableSchema

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def test_parse_ddl_schema_individual_zipcode():
    ddl_path = Path(__file__).parent.parent.parent / "ddl" / "individual_zipcode.ddl"
    schema = TableSchema(name="test", ddl_path=str(ddl_path))
    expected_fields = {
        "statefips": "VARCHAR",
        "state": "VARCHAR",
        "zipcode": "VARCHAR",
        "agi_stub": "BIGINT",
        "a00100": "DOUBLE"
    }
    for name, dtype in expected_fields.items():
        assert any(f.name == name and f.data_type == dtype for f in schema.fields), f"Missing or incorrect field: {name} ({dtype})"

