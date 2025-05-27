import { test, describe, expect } from "vitest";
import { S3Client, ListBucketsCommand } from "@aws-sdk/client-s3";
import fs from "fs";
import { Database } from "duckdb-async";

const client = new S3Client({ region: "us-east-1" });

describe("aws", () => {
  test("list", async () => {
    const input = {};
    const command = new ListBucketsCommand(input);
    const response = await client.send(command);
    expect(response.$metadata.httpStatusCode).toStrictEqual(200);
  });
});

describe("connection", async () => {
  const db = await Database.create(":memory:", {
    access_mode: "READ_WRITE",
    max_memory: "512MB",
    threads: "4",
  });
  test("install", () => {
    db.exec("INSTALL aws;", "LOAD aws;", "INSTALL HTTPFS;", "LOAD HTTPFS;", function (err) {
      if (err) {
        throw err;
      }
    });
  });
  test("test aws", () => {
    db.all("CALL load_aws_credentials('mydev');", function (err, res) {
      if (err) {
        throw err;
      }
      console.log(res);
    });
  });
  test("select", () => {
    db.all("SELECT 42 AS fortytwo", function (err, res) {
      if (err) {
        throw err;
      }
      console.log(res[0].fortytwo);
    });
  });
  test.skip("s3", () => {
    let filepath =
      "s3://mytdameritrade/data/options/raw/year=2023/month=12/day=29/3dd7c640c0e34fa0afc0cb6d72e5ccf3.snappy.parquet";
    db.all(`SELECT count(*) AS count FROM ${filepath}`, function (err, res) {
      if (err) {
        throw err;
      }
      console.log(res[0].count);
    });
  });
  test("local", async () => {
    let filePath = "./tmp/listExp.csv";
    if (!fs.existsSync(filePath)) {
      throw new Error(`CSV file not found at path: ${filePath}`);
    }

    let stmt = `CREATE TABLE test (
            dates INTEGER,
          );
          COPY test FROM '${filePath}';`;
    db.run(stmt);
    const res = await db.all("SELECT dates FROM test ORDER BY dates LIMIT 10;");
    console.log(res);
  });
  test("close", () => {
    db.close();
  });
});
