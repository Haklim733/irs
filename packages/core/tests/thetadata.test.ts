import { expect, test } from "bun:test";
import fs from "fs";
import path from "path";
import { ThetaData, ThetaDataResponse } from "../src/thetadata";
import { Csv } from "../src/thetadata.types";

function getCsvFileSize(filePath: string): number {
  try {
    const stats = fs.statSync(filePath);
    return stats.size; // size in bytes
  } catch (error) {
    //@ts-ignore
    console.error(`Error getting file size: ${error.message}`);
    throw error;
  }
}

function getTodayAsInteger(): number {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0"); // Months are zero-based
  const day = String(today.getDate()).padStart(2, "0");
  return parseInt(`${year}${month}${day}`, 10);
}

test("list Exp - no csv", async () => {
  const response = await ThetaData.listExp("AAPL");
  expect(response).toBeDefined();
  const res = (await response.json()) as ThetaDataResponse;
  expect(res.response).toBeDefined();
});

test.skip("list Exp - csv", async () => {
  const res = await ThetaData.listExp("AAPL", Csv.True);
  expect(res).toBeDefined();
  const csvData = await res.text();
  const filePath = "./tmp/listExp.csv";
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, csvData);
});

test.skip("list Eod - csv", async () => {
  const start_date = "20230101";
  const end_date = getTodayAsInteger().toString();
  const res = await ThetaData.eod("AAPL", start_date, end_date, Csv.True);
  expect(res).toBeDefined();
  console.log(res.headers);
  expect(res.ok).toBeTruthy();
  // console.log(res);
  const csvData = await res.text();
  const filePath = "./tmp/eod.csv";
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, csvData);
  const fileSize = await getCsvFileSize(filePath);
  console.log(fileSize);
});
