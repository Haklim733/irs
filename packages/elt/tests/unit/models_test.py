from pathlib import Path
from elt.src.irs.models import TableSchema, SchemaField

def test_parse_ddl_schema_individual_zipcode():
    # Path to the DDL file
    ddl_path = Path(__file__).parent.parent.parent / "ddl" / "individual_zipcode.ddl"
    # Create a TableSchema instance (dummy fields, we just want the method)
    schema = TableSchema(name="test", fields=[])
    # Parse the DDL
    fields = schema.parse_ddl_schema(str(ddl_path))
    # Check that some expected fields are present and have correct types
    expected_fields = {
        "STATEFIPS": "VARCHAR",
        "STATE": "VARCHAR",
        "ZIPCODE": "VARCHAR",
        "AGI_STUB": "INTEGER",
        "A00100": "DOUBLE"
    }
    for name, dtype in expected_fields.items():
        assert any(f.name == name and f.data_type == dtype for f in fields), f"Missing or incorrect field: {name} ({dtype})"

    print(schema.schema(EngineType.PYARROW))
