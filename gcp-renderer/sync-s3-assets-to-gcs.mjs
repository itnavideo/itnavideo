import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { GetObjectCommand, ListObjectsV2Command, S3Client } from '@aws-sdk/client-s3';

const ROOT = process.cwd();
const BUCKET_S3 = process.env.AWS_ASSET_BUCKET || 'remotionlambda-useast1-2zq6twaok1';
const BUCKET_GCS = process.env.GCP_ASSET_BUCKET || 'itnavideo-assets';
const PREFIX = 'assets/reusable/';

function loadEnvLocal() {
  const envPath = path.join(ROOT, '.env.local');
  if (!fs.existsSync(envPath)) return {};
  const out = {};
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (m) out[m[1]] = m[2].trim().replace(/^['"]|['"]$/g, '');
  }
  return out;
}

async function getGcsToken() {
  const cred = JSON.parse(fs.readFileSync(path.join(ROOT, 'local-private/gcp-credentials.json'), 'utf8'));
  const now = Math.floor(Date.now() / 1000);
  const b64 = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url');
  const unsigned = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({
    iss: cred.client_email,
    scope: 'https://www.googleapis.com/auth/devstorage.read_write',
    aud: 'https://oauth2.googleapis.com/token',
    exp: now + 3600,
    iat: now,
  })}`;
  const sign = crypto.createSign('RSA-SHA256').update(unsigned).sign(cred.private_key, 'base64url');
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${unsigned}.${sign}`,
  });
  const data = await res.json();
  if (!data.access_token) throw new Error(`GCS token failed: ${JSON.stringify(data)}`);
  return data.access_token;
}

async function listGcsKeys(token) {
  const existing = new Set();
  let pageToken = '';
  do {
    const url = `https://storage.googleapis.com/storage/v1/b/${BUCKET_GCS}/o?prefix=${encodeURIComponent(PREFIX)}&maxResults=1000${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ''}`;
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) throw new Error(`GCS list failed (${res.status}): ${await res.text()}`);
    const data = await res.json();
    for (const item of data.items || []) existing.add(item.name);
    pageToken = data.nextPageToken || '';
  } while (pageToken);
  return existing;
}

async function listS3Objects(s3) {
  const items = [];
  let token;
  do {
    const res = await s3.send(new ListObjectsV2Command({ Bucket: BUCKET_S3, Prefix: PREFIX, ContinuationToken: token }));
    for (const obj of res.Contents || []) {
      if (obj.Key && !obj.Key.endsWith('/')) items.push(obj.Key);
    }
    token = res.IsTruncated ? res.NextContinuationToken : undefined;
  } while (token);
  return items;
}

async function main() {
  const env = loadEnvLocal();
  const s3 = new S3Client({
    region: 'us-east-1',
    credentials: {
      accessKeyId: env.REMOTION_AWS_ACCESS_KEY_ID || env.AWS_ACCESS_KEY_ID,
      secretAccessKey: env.REMOTION_AWS_SECRET_ACCESS_KEY || env.AWS_SECRET_ACCESS_KEY,
    },
  });

  const token = await getGcsToken();
  const [s3Keys, gcsExisting] = await Promise.all([listS3Objects(s3), listGcsKeys(token)]);
  const missing = s3Keys.filter((k) => !gcsExisting.has(k));
  console.log(`S3 total: ${s3Keys.length} | GCS existing: ${gcsExisting.size} | To sync: ${missing.length}`);

  let uploaded = 0;
  let failed = 0;
  const CONCURRENCY = 12;

  for (let i = 0; i < missing.length; i += CONCURRENCY) {
    const batch = missing.slice(i, i + CONCURRENCY);
    await Promise.all(
      batch.map(async (key) => {
        try {
          const obj = await s3.send(new GetObjectCommand({ Bucket: BUCKET_S3, Key: key }));
          const bytes = Buffer.from(await obj.Body.transformToByteArray());
          const contentType = obj.ContentType || 'application/octet-stream';
          const upUrl = `https://storage.googleapis.com/upload/storage/v1/b/${BUCKET_GCS}/o?uploadType=media&name=${encodeURIComponent(key)}`;
          const upRes = await fetch(upUrl, {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': contentType,
            },
            body: bytes,
          });
          if (!upRes.ok) {
            throw new Error(`${upRes.status}: ${await upRes.text()}`);
          }
          uploaded++;
        } catch (err) {
          failed++;
          console.warn(`Failed ${key}:`, err.message);
        }
      })
    );
    if ((i + CONCURRENCY) % 120 === 0 || i + CONCURRENCY >= missing.length) {
      console.log(`Progress: ${uploaded}/${missing.length} uploaded (${failed} failed)`);
    }
  }
  console.log(`SYNC DONE: uploaded=${uploaded}, failed=${failed}, totalInGcs=${gcsExisting.size + uploaded}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

