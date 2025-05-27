/// <reference path="./.sst/platform/config.d.ts" />

export default $config({
  app(input) {
    return {
      name: "irs",
      removal: input?.stage === "prod" ? "retain" : "remove",
      home: "aws",
      providers: {
        aws: {
          region: "us-west-1",
        },
      },
    };
  },
  async run() {
    // local dev env or prod only
    const storage = await import("./infra/storage");
    return {
      athenaWorkgroupName: storage.athenaWorkgroupName,
      tableBucketArn: storage.tableBucketArn,
      roleDataOps: storage.roleDataOps.name,
      dataOpsPolicyName: storage.dataOpsPolicyName,
      glueDbName: storage.glueDbName,
    }
  }
});
