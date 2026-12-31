import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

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
const awsKey = (env.REMOTION_AWS_ACCESS_KEY_ID || env.AWS_ACCESS_KEY_ID || '').trim();
const awsSecret = (env.REMOTION_AWS_SECRET_ACCESS_KEY || env.AWS_SECRET_ACCESS_KEY || '').trim();
const region = (env.AWS_REGION || env.REMOTION_AWS_REGION || 'us-east-1').trim();
const functionName = (env.AWS_NATIVE_LAMBDA_FUNCTION_NAME || 'itnavideo-shorts-export').trim();
const repoName = functionName;

if (!awsKey || !awsSecret) {
  console.error('Missing AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY in .env.local');
  process.exit(1);
}

const awsEnv = {
  ...process.env,
  AWS_ACCESS_KEY_ID: awsKey,
  AWS_SECRET_ACCESS_KEY: awsSecret,
  AWS_REGION: region,
};

function run(cmd) {
  console.log(`\n> ${cmd}`);
  return execSync(cmd, { env: awsEnv, stdio: 'inherit' });
}

function runOut(cmd) {
  return execSync(cmd, { env: awsEnv, encoding: 'utf8' }).trim();
}

const accountId = runOut('aws sts get-caller-identity --query Account --output text');
const ecrUri = `${accountId}.dkr.ecr.${region}.amazonaws.com/${repoName}`;
const imageUri = `${ecrUri}:latest`;

console.log(`Deploying AWS Lambda "${functionName}" in ${region} (account ${accountId})...`);

try {
  runOut(`aws ecr describe-repositories --repository-names ${repoName} --region ${region}`);
} catch {
  run(`aws ecr create-repository --repository-name ${repoName} --region ${region}`);
}

const ecrPwd = runOut(`aws ecr get-login-password --region ${region}`);
execSync(`docker login --username AWS --password-stdin ${accountId}.dkr.ecr.${region}.amazonaws.com`, {
  input: ecrPwd,
  stdio: ['pipe', 'inherit', 'inherit'],
});

run(`docker build -f aws-renderer/Dockerfile -t ${imageUri} .`);
run(`docker push ${imageUri}`);

const lambdaEnvVars = {
  R2_ENDPOINT: env.R2_ENDPOINT || '',
  R2_ACCESS_KEY_ID: env.R2_ACCESS_KEY_ID || '',
  R2_SECRET_ACCESS_KEY: env.R2_SECRET_ACCESS_KEY || '',
  R2_BUCKET: env.R2_BUCKET || 'itnavideo-media-assets',
  R2_PUBLIC_BASE_URL: env.R2_PUBLIC_BASE_URL || 'https://media.itnavideo.com',
  AWS_ASSET_BUCKET: env.REMOTION_LAMBDA_BUCKET_NAME || 'remotionlambda-useast1-2zq6twaok1',
};

const envJson = JSON.stringify({ Variables: lambdaEnvVars });

let exists = false;
try {
  runOut(`aws lambda get-function --function-name ${functionName} --region ${region}`);
  exists = true;
} catch {
  exists = false;
}

if (exists) {
  run(`aws lambda update-function-code --function-name ${functionName} --image-uri ${imageUri} --region ${region}`);
  run(`aws lambda wait function-updated-v2 --function-name ${functionName} --region ${region}`);
  run(`aws lambda update-function-configuration --function-name ${functionName} --timeout 300 --memory-size 3008 --ephemeral-storage Size=2048 --environment '${envJson}' --region ${region}`);
} else {
  const roleArn = (env.AWS_LAMBDA_EXECUTION_ROLE_ARN || `arn:aws:iam::${accountId}:role/remotion-lambda-role`).trim();
  run(
    `aws lambda create-function --function-name ${functionName} --package-type Image --code ImageUri=${imageUri} --role ${roleArn} --timeout 300 --memory-size 3008 --ephemeral-storage Size=2048 --environment '${envJson}' --region ${region}`
  );
}

console.log(`\nAWS Lambda "${functionName}" deployed! Set AWS_NATIVE_LAMBDA_FUNCTION_NAME=${functionName} in .env.local and Cloud Run.`);

