#!/usr/bin/env node
/**
 * Ensures sequential 01..NN numbering for all video-type .md specs in docs/video-types/
 * and generates the concise central index at VIDEO_TYPES.md.
 *
 * Run: npm run video-types:sync
 */

import fs from 'node:fs';
import path from 'node:path';

const cwd = process.cwd();
const dir = path.join(cwd, 'docs', 'video-types');
const indexPath = path.join(cwd, 'docs', 'product', 'VIDEO_TYPES.md');

if (!fs.existsSync(dir)) {
  console.error('Directory not found:', dir);
  process.exit(1);
}

// Remove any legacy VIDEO_TYPES.md inside docs/video-types/ so the folder only holds 01..NN specs
const innerIndex = path.join(dir, 'VIDEO_TYPES.md');
if (fs.existsSync(innerIndex)) {
  fs.rmSync(innerIndex, { force: true });
}

const files = fs
  .readdirSync(dir, { withFileTypes: true })
  .filter((e) => e.isFile() && e.name.endsWith('.md'))
  .map((e) => e.name)
  .sort((a, b) => a.localeCompare(b));

const entries = [];
for (let i = 0; i < files.length; i++) {
  const num = String(i + 1).padStart(2, '0');
  const current = files[i];
  const base = current.replace(/^\d{2}_/, '');
  const expected = `${num}_${base}`;
  if (current !== expected) {
    fs.renameSync(path.join(dir, current), path.join(dir, expected));
  }

  const content = fs.readFileSync(path.join(dir, expected), 'utf8');
  const headingLine = content.split(/\r?\n/).find((l) => l.startsWith('# ')) || expected;
  const title = headingLine
    .replace(/^#+\s*/, '')
    .replace(/^🎬\s*/, '')
    .replace(/\s*[—–-]\s*(?:Studio Specification|Master Technical.*|Technical.*)$/i, '')
    .trim();

  entries.push({
    num,
    title,
    filename: expected,
    relPath: `docs/video-types/${expected}`,
  });
}

const md = `# 🎬 Video Types Index

**Total Video Types:** ${entries.length}  
**Folder Location:** \`docs/video-types/\`  
**Auto-Sync:** \`npm run video-types:sync\`

---

## All Video Types (${entries.length})

${entries
  .map((e, idx) => `${idx + 1}. 🎬 **${e.title}** — [\`${e.filename}\`](./${e.relPath})`)
  .join('\n')}
`;

fs.writeFileSync(indexPath, md);
console.log(`Synced ${entries.length} video types to VIDEO_TYPES.md.`);
