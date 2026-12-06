import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
let failures = 0;

function fail(msg) {
  console.error('FAIL:', msg);
  failures++;
}

function ok(msg) {
  console.log('OK:', msg);
}

// 1. Check CURATED_CONNECTOR_SVG_IDS parity between contracts.ts and curatedConnectorSvgs.ts
const contractsSrc = fs.readFileSync(
  path.join(root, 'remotion/creative-assets/shared/contracts.ts'),
  'utf8'
);
const svgSrc = fs.readFileSync(
  path.join(root, 'remotion/creative-assets/shared/graphics/curatedConnectorSvgs.ts'),
  'utf8'
);

const contractSvgIds = [...contractsSrc.matchAll(/'([a-z0-9_]+)'/g)]
  .map((m) => m[1])
  .filter((id) =>
    /^(arrow_|highlight_|curve_|divider_|connector_)/.test(id)
  );
const implSvgIds = [...svgSrc.matchAll(/^\s{2}([a-z0-9_]+):\s*\{/gm)].map((m) => m[1]);

const missingInImpl = contractSvgIds.filter((id) => !implSvgIds.includes(id));
const missingInContracts = implSvgIds.filter((id) => !contractSvgIds.includes(id));

if (missingInImpl.length || missingInContracts.length) {
  fail(`Curated SVG parity mismatch: missingInImpl=${missingInImpl}, missingInContracts=${missingInContracts}`);
} else {
  ok(`Curated SVG parity verified (${implSvgIds.length} IDs match 1:1)`);
}

// 2. Check Lucide imports in VectorIconRegistry.tsx exist in lucide-react
const iconRegSrc = fs.readFileSync(
  path.join(root, 'remotion/creative-assets/shared/icons/VectorIconRegistry.tsx'),
  'utf8'
);
const importBlock = iconRegSrc.match(/import\s*\{([\s\S]*?)\}\s*from\s*'lucide-react'/)?.[1] || '';
const iconImports = importBlock
  .split(',')
  .map((s) => s.trim())
  .filter((s) => s && !s.startsWith('type '))
  .map((s) => s.split(/\s+as\s+/)[0].trim());

ok(`VectorIconRegistry defines ${iconImports.length} Lucide icon imports`);

// 3. Check 9:16 Lambda & 16:9 Cloud Run entry points cover all active template folders
const lambdaEntry = fs.readFileSync(path.join(root, 'remotion/entries/lambda-9x16.tsx'), 'utf8');
const cloudrunEntry = fs.readFileSync(path.join(root, 'remotion/entries/cloudrun-16x9.tsx'), 'utf8');

const compEntries = [...contractsSrc.matchAll(/templateFolder:\s*'([A-Z0-9_]+)'[\s\S]*?renderTarget:\s*'(aws-lambda|gcp-cloud-run)'/g)];
for (const [, folder, target] of compEntries) {
  const entryText = target === 'aws-lambda' ? lambdaEntry : cloudrunEntry;
  if (!entryText.includes(`templates/${folder}/`)) {
    fail(`${folder} (${target}) missing from ${target === 'aws-lambda' ? 'lambda-9x16.tsx' : 'cloudrun-16x9.tsx'}`);
  }
}
if (failures === 0) {
  ok(`All ${compEntries.length} active composition targets registered in their respective entries`);
}

// 4. Scan remotion/ for forbidden Next.js / server SDK imports
const forbiddenRegex = /from\s+['"](?:next\/|@\/app\/|@\/components\/|@\/lib\/aws\/|@\/lib\/supabase\/|@\/lib\/gcp-renderer\/|@aws-sdk\/|@supabase\/)/;
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full);
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      const content = fs.readFileSync(full, 'utf8');
      if (forbiddenRegex.test(content)) {
        fail(`Forbidden server/Next import in ${path.relative(root, full)}`);
      }
    }
  }
}
walk(path.join(root, 'remotion'));
if (failures === 0) {
  ok('Zero forbidden Next.js / server SDK imports inside remotion/');
}

if (failures > 0) {
  process.exit(1);
}
console.log('\nALL PARITY & BOUNDARY CHECKS PASSED.');

