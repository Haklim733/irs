import { expect, test } from "bun:test";
import fs from "fs";
import { Database } from "duckdb-async";
import { initDb, insertEod, main } from "../src/eod";

const records = [[12345], [100], [1], [150.0], [0], [200], [1], [151.0], [0], [20230101], []];

// test("testMain", async () => {
//   const db = await initDb();
//   await insertEod("AAPL", records);
//   const res = await db.run("SELECT * FROM Eod LIMIT 10;");
//   console.log(res);
//   db.close();
// });
const dbFilePath = "./tmp/stocks-db";
const csvFilePath = "./tmp/eod.csv";

test("testInitDb", async () => {
  const db = await initDb(dbFilePath);
  expect(db).toBeDefined();
  let res = await db.all("SHOW TABLES;");
  console.log(await res);
  db.close();
});

test("testInsertCsv", async () => {
  let db = await initDb(dbFilePath);
  const csvFilePath = "./tmp/eod.csv";

  if (!fs.existsSync(csvFilePath)) {
    throw new Error(`CSV file not found at path: ${csvFilePath}`);
  }

  // Copy CSV data into DuckDB
  let stmt = `
    DROP TABLE IF EXISTS Eod;
    CREATE TABLE Eod AS
      SELECT * FROM '${csvFilePath}';
    `;
  const res = await db.run(stmt);
  expect(res).toBeDefined();
  const res2 = await db.all("SELECT * FROM Eod LIMIT 10;");
  expect(res2).toBeDefined();
  const res3 = await db.run(`EXPORT DATABASE ${dbFilePath} (FORMAT PARQUET);`);
  expect(res3).toBeDefined();
  console.log(res3);
  db.close();
});

test.skip("testAsyncCall", async () => {
  const db = await initDb(dbFilePath);
  const res = await db.all("SHOW DATABASES;");
  console.log(await res);
  const res2 = await db.all("SHOW TABLES FROM stocks;");
  console.log(await res2);
  // const res = await db.all("SELECT SUM(bid_size) FROM stocks.Eod LIMIT 10;");
  console.log(await res);
  db.close();
});
