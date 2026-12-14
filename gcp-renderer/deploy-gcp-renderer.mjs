import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const PROJECT = process.env.GCP_PROJECT_ID || 'geometric-hull-501707-m2';
const REGION = process.env.GCP_RENDER_REGION || 'us-central1';
const JOB_NAME = process.env.GCP_RENDER_JOB_NAME || 'itnavideo-16x9-renderer';
const IMAGE = `us-central1-docker.pkg.dev/${PROJECT}/cloud-run-source-deploy/${JOB_NAME}:latest`;

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) return {};
  const out = {};
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (m) out[m[1]] = m[2].trim().replace(/^['"]|['"]$/g, '');
  }
  return out;
}

const env = loadEnvLocal();
const awsKey = env.REMOTION_AWS_ACCESS_KEY_ID || env.AWS_ACCESS_KEY_ID || '';
const awsSecret = env.REMOTION_AWS_SECRET_ACCESS_KEY || env.AWS_SECRET_ACCESS_KEY || '';
const bucket = env.REMOTION_LAMBDA_BUCKET_NAME || env.AWS_ASSET_BUCKET || 'remotionlambda-useast1-2zq6twaok1';

if (!awsKey || !awsSecret) {
  console.error('Missing AWS credentials in .env.local');
  process.exit(1);
}

console.log(`1. Building ${IMAGE} via Cloud Build...`);
execSync(`gcloud builds submit --project ${PROJECT} --region ${REGION} --config gcp-renderer/cloudbuild.yaml .`, {
  stdio: 'inherit',
});

console.log(`2. Deploying Cloud Run Job ${JOB_NAME} (${REGION})...`);
const envFlags = `S3_BUCKET=${bucket},AWS_REGION=us-east-1,AWS_ACCESS_KEY_ID=${awsKey},AWS_SECRET_ACCESS_KEY=${awsSecret},REMOTION_CONCURRENCY=6`;
const cmd = [
  `gcloud run jobs deploy ${JOB_NAME}`,
  `--project ${PROJECT}`,
  `--region ${REGION}`,
  `--image ${IMAGE}`,
  `--cpu 8`,
  `--memory 16Gi`,
  `--task-timeout 3600s`,
  `--max-retries 0`,
  `--update-env-vars "${envFlags}"`,
].join(' ');

execSync(cmd, { stdio: 'inherit' });
console.log(`\nCloud Run Job ${JOB_NAME} deployed! Set GCP_RENDER_JOB_NAME=${JOB_NAME} on itnavideo-web.`);

