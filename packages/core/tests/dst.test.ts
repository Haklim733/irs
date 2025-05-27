import { test, describe, expect } from "vitest"
import { S3Client, ListBucketsCommand } from "@aws-sdk/client-s3"
import * as dotenv from "dotenv"
dotenv.config()

const client = new S3Client({ region: "us-east-1" })

describe("datetime", () => {
  test("local", async () => {
    console.log(new Date())
    // expect(response.$metadata.httpStatusCode).toStrictEqual(200)
  })
})
