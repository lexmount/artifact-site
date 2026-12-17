// What the S3 settings must look like, in one place so the boot check and the storage constructor
// cannot disagree (scripts/deploy/doctor.sh repeats the same rules in shell).

export type S3Settings = {
  endpoint: string; region: string; bucket: string; accessKeyId: string; secretAccessKey: string;
};

export type S3SettingsReport = {
  errors: string[];
  /** Where the SDK gets its credentials: the configured key pair, or the AWS default credential chain. */
  credentials: "static" | "aws-chain";
};

/**
 * The key pair is optional but never half set. Without it the AWS SDK's default credential chain
 * supplies credentials: EKS Pod Identity, IRSA (a web identity token), an ECS task role, an EC2
 * instance profile, or AWS_* environment variables. The endpoint is optional for AWS S3 itself, in
 * which case the SDK builds the regional endpoint from the region, so the region must then be set.
 */
export function describeS3Settings(s3: S3Settings): S3SettingsReport {
  const errors: string[] = [];
  if (!s3.bucket) errors.push("ARTIFACT_S3_BUCKET is missing.");
  if (Boolean(s3.accessKeyId) !== Boolean(s3.secretAccessKey)) {
    errors.push("ARTIFACT_S3_ACCESS_KEY_ID and ARTIFACT_S3_SECRET_ACCESS_KEY must be set together, or both left empty to use the AWS default credential chain (EKS Pod Identity, IRSA, an instance or task role).");
  }
  if (!s3.endpoint && !s3.region) {
    errors.push("ARTIFACT_S3_REGION is required when ARTIFACT_S3_ENDPOINT is empty (AWS S3): the SDK derives the regional endpoint from it.");
  }
  return { errors, credentials: s3.accessKeyId && s3.secretAccessKey ? "static" : "aws-chain" };
}
