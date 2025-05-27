import * as aws from "@pulumi/aws";
import * as pulumi from "@pulumi/pulumi";
// import * as awsNative from "@pulumi/aws-native";

const isProd = $app.stage === "prod";

const dataOpsRoleName = `${$app.name}-DataOps`;
const dataOpsPolicyName = `${$app.name}-DataOpsPolicy`;
console.log(dataOpsRoleName, dataOpsPolicyName)
const region  = $app.providers.aws.region;

const defaultTags = {
  env: $app.stage,
  service: "irs-dataops",
  owner: "hllee",
  repo: `irs`,
};

// export async function getOrCreateTableBucket(tableBucketArn: string) {
//   try {
//     const result = await awsNative.s3tables.getTableBucket({ tableBucketArn });
//     $resolve([result.tableBucketArn]).apply(([arn]) => console.log({ arn }));
//     return { arn: result.tableBucketArn };
//   } catch (e) {
//     const created = new aws.s3tables.TableBucket("irsBucket", {
//       name: bucketName,
//       maintenanceConfiguration: {
//         icebergUnreferencedFileRemoval: {
//           settings: {
//             nonCurrentDays: isProd ? 3 : 1,
//             unreferencedDays: isProd ? 10 : 1,
//           },
//           status: "ENABLED",
//         },
//       },
//     });
//     $resolve([created.arn]).apply(([arn]) => console.log({ arn }));
//     return { arn: created.arn };
//   }
// }

const bucketName = `${$app.name}-${$app.stage}`;
const tableBucketArn = $interpolate`arn:aws:s3tables:${region}:${aws.getCallerIdentityOutput({}).accountId}:bucket/${bucketName}`;
// const tableBucket = await getOrCreateTableBucket(tableBucketArn)

// const tableEOD = pulumi.all([tableNamespace, tableBucket]).apply(([ns, tb]) =>
//   new aws.s3tables.Table("irsTable", {
//     format: "ICEBERG", // Use Iceberg format
//     name: "eod",
//     namespace: ns.id,
//     tableBucketArn: tb.arn,
//     maintenanceConfiguration: {
//       icebergCompaction: {
//         settings: {
//           targetFileSizeMb: 256,
//         },
//         status: isProd ? "ENABLED" : "DISABLED"
//       },
//       icebergSnapshotManagement: {
//         settings: {
//             maxSnapshotAgeHours: 720, // 30 * 24
//             minSnapshotsToKeep: 5,
//         },
//         status: isProd ? "ENABLED" : "DISABLED"
//       }
//     }
//   })
// );

const roleDataOps = new aws.iam.Role("DataOpsRole", {
  name: dataOpsRoleName,
  description: "IAM Role for data ingestion and transformation",
  tags: defaultTags,
  assumeRolePolicy: {
    Version: "2012-10-17",
    Statement: [
      {
        Sid: "AllowAssumeRole",
        Effect: "Allow",
        Principal: {
          AWS: [
            $interpolate`arn:aws:iam::${aws.getCallerIdentityOutput({}).accountId}:user/mydev-admin`,
          ],
          Service: "lambda.amazonaws.com",
        },
        Action: "sts:AssumeRole",
      },
    ],
  },
});

new aws.iam.RolePolicyAttachment("DataOpsAthenaPolicy", {
  role: roleDataOps.name,
  policyArn: aws.iam.ManagedPolicies.AmazonAthenaFullAccess,
});
new aws.iam.RolePolicyAttachment("DataOpsLambdaPolicy", {
  role: roleDataOps.name,
  policyArn: aws.iam.ManagedPolicies.AWSLambdaBasicExecutionRole,
});

const managedPolicyLFArn = 'arn:aws:iam::aws:policy/AWSLakeFormationDataAdmin';

// Import the managed policy using its ARN
const importedPolicyLF = aws.iam.Policy.get("lFDLAdminPolicy", managedPolicyLFArn);

new aws.iam.RolePolicyAttachment("DataOpsLakeFormation", {
  role: roleDataOps.name,
policyArn: importedPolicyLF.arn
});

new aws.iam.RolePolicy("DataOpsS3Policy", {
  name: dataOpsPolicyName,
  role: $resolve(roleDataOps.name),
  policy: {
    Version: "2012-10-17",
        Statement: [
      {
        Sid: "AllowS3Access",
        Effect: "Allow",
        Action: ["s3:*"],
        Resource: [
          $resolve(tableBucketArn),
          $interpolate`${tableBucketArn}/`,
        ],
      },
      {
        Sid: "AllowS3TablesGetTableBucket",
        Effect: "Allow",
        Action: [
          "s3tables:GetTableBucket"
        ],
        Resource: "*"
      },
      {
        Sid: "AllowGlueCatalog",
        Effect: "Allow",
        Action: [
          "glue:GetDatabase",
          "glue:GetDatabases",
          "glue:CreateDatabase",
          "glue:UpdateDatabase",
          "glue:DeleteDatabase",
          "glue:GetTable",
          "glue:GetTables",
          "glue:CreateTable",
          "glue:UpdateTable",
          "glue:DeleteTable",
          "glue:GetPartition",
          "glue:GetPartitions",
          "glue:CreatePartition",
          "glue:UpdatePartition",
          "glue:DeletePartition",
          "glue:PassConnection"

        ],
        Resource: "*"
      },
      {
        Sid: "AllowGlueJobExecution",
        Effect: "Allow",
        Action: [
          "glue:StartJobRun",
          "glue:GetJobRun",
          "glue:GetJobRuns",
          "glue:BatchStopJobRun",
          "glue:GetJob",
          "glue:CreateJob",
          "glue:UpdateJob",
          "glue:DeleteJob",
          "glue:ListJobs"
        ],
        Resource: "*"
      },
      {
        Sid: "AllowCloudWatchLogs",
        Effect: "Allow",
        Action: [
          "logs:CreateLogGroup",
          "logs:CreateLogStream",
          "logs:PutLogEvents"
        ],
        Resource: $interpolate`arn:aws:logs:${region}:${aws.getCallerIdentityOutput({}).accountId}:*`
      },
      {
        Sid: "LakeFormation",
        Effect: "Allow",
        Action: [
          "lakeformation:RegisterResource",
          "lakeformation:RegisterResourceWithPrivilegedAccess"
        ],
        Resource: "*"
      },
      {
        Sid: "s3Tables",
        Effect: "Allow",
        Action: [
          "s3tables:*",
        ],
        Resource: [
          $resolve(tableBucketArn),
          $interpolate`${tableBucketArn}/*`
        ]
      }
    ],
  },
});

let glueDbName = `${$app.name}_${$app.stage}`;
let athenaWorkGroupName = `${$app.name}-dataops`;

const athenaWorkgroup = new aws.athena.Workgroup("iceberg-maintenance-wg", {
  name: athenaWorkGroupName,
  configuration: {
    enforceWorkgroupConfiguration: true,
    engineVersion: {
      selectedEngineVersion: "Athena engine version 3", // supports SQL + Spark
    },
    resultConfiguration: {
      outputLocation: $interpolate`s3://aws-athena-query-results-${region}-${aws.getCallerIdentityOutput({}).accountId}/${$app.name}/${$app.stage}/`,
    },
    bytesScannedCutoffPerQuery: isProd ? 250 * 1024 * 1024 : 50 * 1024 * 1024, // 250 MB in bytes for PROD
  },
  description: "Workgroup for Iceberg maintenance, supports SQL and Spark",
  tags: defaultTags,
});

const icebergVacuumQuery = new aws.athena.NamedQuery("icebergVacuum", {
  name: `${$app.name}-vacuum-${glueDbName}-eod`,
  workgroup: athenaWorkgroup.name,
  database: glueDbName,
  query: `VACUUM ${glueDbName}.eod`,
  description: "VACUUM Iceberg table for snapshot and orphan file cleanup",
});

const athenaMaintenanceLambda = new aws.lambda.Function("athenaMaintenanceLambda", {
  runtime: "python3.12",
  role: roleDataOps.arn,
  handler: "iceberg_maintenance.lambda_handler",
  code: new pulumi.asset.AssetArchive({
    ".": $asset("packages/elt/scripts/iceberg_maintenance.py")
  }),
  timeout: 300,
  environment: {
    variables: {
      WORKGROUP: athenaWorkgroup.name,
      DATABASE: glueDbName,
      VACUUM_QUERY: `VACUUM ${glueDbName}.eod`,
      OUTPUT_LOCATION: `s3://aws-athena-query-results-${region}-${aws.getCallerIdentityOutput({}).accountId}/${$app.name}/${$app.stage}/`,
    },
  },
});

const athenaMaintenanceRule = new aws.cloudwatch.EventRule("athenaMaintenanceDailyRule", {
  scheduleExpression: "cron(0 2 * * ? *)",
  description: "Run Athena VACUUM query daily",
  tags: defaultTags,
});

const athenaMaintenanceTarget = new aws.cloudwatch.EventTarget("athenaMaintenanceTarget", {
  rule: athenaMaintenanceRule.name,
  arn: athenaMaintenanceLambda.arn,
});

const athenaMaintenancePermission = new aws.lambda.Permission("allowEventBridgeInvokeAthenaMaintenance", {
  action: "lambda:InvokeFunction",
  function: athenaMaintenanceLambda.name,
  principal: "events.amazonaws.com",
  sourceArn: athenaMaintenanceRule.arn,
});

// new aws.lakeformation.Resource("irsLFDataLocation", {
//   arn: tableBucketArn,
//   roleArn: roleDataOps.arn,
// });

// const lfDataLocationPermission = new aws.lakeformation.Permissions("irsLFDataLocationPermission", {
//   principal: roleDataOps.arn,
//   permissions: ["DATA_LOCATION_ACCESS"],
//   dataLocation: {
//     arn: tableBucketArn,
//     catalogId: aws.getCallerIdentityOutput({}).accountId,
//   },
// });

// const lfDbPermission = new aws.lakeformation.Permissions("irsLFDbPermission", {
//   principal: roleDataOps.arn,
//   permissions: ["CREATE_TABLE", "ALTER", "DROP", "DESCRIBE", "CREATE_DATABASE", "INSERT", "SELECT", "CREATE_LF_TAG", "ASSOCIATE", "CREATE_LF_TAG_EXPRESSION"],
//   database: {
//     name: glueDbName,
//     catalogId: aws.getCallerIdentityOutput({}).accountId,
//   },
// });


export const glueDatabaseName = glueDbName;
export const athenaWorkgroupName = athenaWorkgroup.name;
export {
  tableBucketArn,
  roleDataOps,
  dataOpsPolicyName,
  glueDbName,
  athenaWorkgroup,
};
