#!/usr/bin/env python
"""
Script to create the EOD (End of Day) table in AWS Glue using Iceberg format.
This script demonstrates how to use the GlueIceberg class to create a table
based on the predefined EOD schema.
"""

import argparse
import logging
import sys
from typing import Optional

import boto3
from irs.db import PyIceberg, CatalogType
from irs.models import StockSchemas

logging.basicConfig(
    level=logging.DEBUG,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)
logging.getLogger("botocore").setLevel(logging.WARNING)
logging.getLogger("boto3").setLevel(logging.WARNING)
logging.getLogger("urllib3").setLevel(logging.WARNING)


def assume_role(role_name: str, session_name="DataOpsSession") -> tuple[dict[str, str], str]:
    sts = boto3.client("sts")
    account_id = sts.get_caller_identity()["Account"]
    role_arn = f"arn:aws:iam::{account_id}:role/{role_name}"
    response = sts.assume_role(
        RoleArn=role_arn,
        RoleSessionName=session_name,
    )
    creds = response["Credentials"]
    return creds, account_id

    

def main():
    """Main entry point with argument parsing"""
    parser = argparse.ArgumentParser(description="Create EOD table in AWS Glue using Iceberg format")
    parser.add_argument("--catalog-type", default=CatalogType.AWS_REST, type=CatalogType, help="type of catalog")
    parser.add_argument("--namespace", default="stocks", help="AWS Glue database name (schema)")
    parser.add_argument("--role-name", default="bhsl-DataOps", help="AWS Glue role name")
    parser.add_argument("--table-name", default="eod", required=False, help="Optional custom table name")
    parser.add_argument("--bucket", required=True, help="S3 bucket name")
    parser.add_argument("--key", required=False, help="S3 key path")
    parser.add_argument("--recreate", action="store_true", required=False, help="set to True to recreate the table if it exists")
    
    args = parser.parse_args()

    #expects environment variables for pyiceberg and glue 
    
    success = create_eod_table(
        namespace=args.namespace,
        role_name=args.role_name,
        bucket=args.bucket,
        key=args.key,
        table_name=args.table_name,
        recreate=args.recreate,
        catalog_type=args.catalog_type
    )
    
    sys.exit(0 if success else 1)


if __name__ == "__main__":
    main()
