import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();

function normalizeKey(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function titleFromId(id) {
  return String(id || '')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

function main() {
  const entries = [];
  const seenIds = new Set();
  const seenPathMap = new Map();
  const seenNameCatMap = new Map();
  const duplicates = [];

  const pushAsset = (item) => {
    let uniqueId = item.assetId;
    if (seenIds.has(uniqueId)) {
      duplicates.push({ type: 'duplicate_id', assetId: uniqueId, englishName: item.englishName, filePath: item.filePath });
      uniqueId = `${uniqueId}__dup_${entries.length}`;
    }
    seenIds.add(uniqueId);

    if (item.filePath) {
      const normPath = item.filePath.toLowerCase().replace(/^\/+/, '');
      if (seenPathMap.has(normPath)) {
        duplicates.push({
          type: 'duplicate_path',
          assetId: uniqueId,
          existingAssetId: seenPathMap.get(normPath),
          filePath: item.filePath,
        });
      } else {
        seenPathMap.set(normPath, uniqueId);
      }
    }

    const nameCatKey = `${item.category}:${normalizeKey(item.englishName)}`;
    if (seenNameCatMap.has(nameCatKey)) {
      duplicates.push({
        type: 'duplicate_name',
        assetId: uniqueId,
        existingAssetId: seenNameCatMap.get(nameCatKey),
        englishName: item.englishName,
        category: item.category,
      });
    } else {
      seenNameCatMap.set(nameCatKey, uniqueId);
    }

    entries.push({
      assetId: uniqueId,
      englishName: item.englishName,
      romanHindi: item.romanHindi || '',
      hindi: item.hindi || '',
      translations: {
        romanHindi: item.romanHindi || '',
        hindi: item.hindi || '',
      },
      category: item.category,
      keywords: Array.isArray(item.keywords) ? item.keywords : [],
      description: item.description || '',
      filePath: item.filePath || '',
    });
  };

  // Preserve any existing translations if master-metadata.json already exists
  const outPath = path.join(root, 'remotion', 'creative-assets', 'master-metadata.json');
  const existingTranslations = new Map();
  if (fs.existsSync(outPath)) {
    try {
      const prev = JSON.parse(fs.readFileSync(outPath, 'utf8'));
      for (const a of prev.assets || []) {
        if (a.assetId && (a.romanHindi || a.hindi || a.translations)) {
          existingTranslations.set(a.assetId, {
            romanHindi: a.romanHindi || a.translations?.romanHindi || '',
            hindi: a.hindi || a.translations?.hindi || '',
            translations: a.translations || {},
          });
        }
      }
    } catch {
      // Ignore corrupt previous file
    }
  }

  // 1. Images & Visual Assets from public/assets/assets.json
  const assetsJsonPath = path.join(root, 'public', 'assets', 'assets.json');
  if (fs.existsSync(assetsJsonPath)) {
    const doc = JSON.parse(fs.readFileSync(assetsJsonPath, 'utf8'));
    for (const a of doc.assets || []) {
      if (a.type === 'audio' || a.type === 'font') continue;
      const prevTr = existingTranslations.get(a.id);
      const isSvg = a.kind === 'svg' || String(a.src || '').endsWith('.svg');
      pushAsset({
        assetId: a.id,
        englishName: a.title || a.id,
        romanHindi: prevTr?.romanHindi || '',
        hindi: prevTr?.hindi || '',
        category: isSvg ? 'SVG' : 'Image',
        keywords: [...(a.tags || []), ...(a.keywords || [])].slice(0, 20),
        description: a.detailedDescription || a.description || '',
        filePath: a.src || a.file || '',
      });
    }
  }

  // 2. Curated Connector SVGs (remotion/creative-assets/shared/contracts.ts)
  const contractsSrc = fs.readFileSync(
    path.join(root, 'remotion', 'creative-assets', 'shared', 'contracts.ts'),
    'utf8'
  );
  const svgIds = [...contractsSrc.matchAll(/'((?:arrow|highlight|curve|divider|connector)_[a-z0-9_]+)'/g)].map(
    (m) => m[1]
  );
  for (const svgId of Array.from(new Set(svgIds))) {
    const assetId = `SVG_${svgId.toUpperCase()}`;
    const prevTr = existingTranslations.get(assetId);
    pushAsset({
      assetId,
      englishName: titleFromId(svgId),
      romanHindi: prevTr?.romanHindi || '',
      hindi: prevTr?.hindi || '',
      category: 'SVG',
      keywords: svgId.split('_'),
      description: `Curated vector connector/highlight graphic (${svgId}).`,
      filePath: `remotion/creative-assets/shared/graphics/curatedConnectorSvgs.ts#${svgId}`,
    });
  }

  // 3. Vector Icons (remotion/creative-assets/shared/icons/VectorIconRegistry.tsx)
  const iconSrc = fs.readFileSync(
    path.join(root, 'remotion', 'creative-assets', 'shared', 'icons', 'VectorIconRegistry.tsx'),
    'utf8'
  );
  const iconMatches = [...iconSrc.matchAll(/^\s*(?:'([a-z0-9-]+)'|([a-z0-9]+)):\s*([A-Za-z0-9_()]+),/gm)];
  for (const m of iconMatches) {
    const key = m[1] || m[2];
    const assetId = `ICON_${key.toUpperCase().replace(/[^A-Z0-9]+/g, '_')}`;
    const prevTr = existingTranslations.get(assetId);
    pushAsset({
      assetId,
      englishName: titleFromId(key),
      romanHindi: prevTr?.romanHindi || '',
      hindi: prevTr?.hindi || '',
      category: 'Icon',
      keywords: key.split('-'),
      description: `Crisp Lucide vector icon (${m[3]}).`,
      filePath: `remotion/creative-assets/shared/icons/VectorIconRegistry.tsx#${key}`,
    });
  }

  // 4. Audio (SFX & BGM from remotion/creative-assets/audio/s3AudioCatalog.ts)
  const audioSrc = fs.readFileSync(
    path.join(root, 'remotion', 'creative-assets', 'audio', 's3AudioCatalog.ts'),
    'utf8'
  );
  const audioMatches = [
    ...audioSrc.matchAll(/\{\s*id:\s*'([^']+)',\s*title:\s*'([^']+)',\s*url:\s*([^,]+),\s*kind:\s*'(sound-effect|background-music)',\s*tags:\s*\[([^\]]*)\]/g),
  ];
  for (const m of audioMatches) {
    const [, id, title, , kind, rawTags] = m;
    const assetId = `${kind === 'sound-effect' ? 'SFX' : 'BGM'}_${id.toUpperCase().replace(/[^A-Z0-9]+/g, '_')}`;
    const prevTr = existingTranslations.get(assetId);
    const tags = [...rawTags.matchAll(/'([^']+)'/g)].map((t) => t[1]);
    pushAsset({
      assetId,
      englishName: title,
      romanHindi: prevTr?.romanHindi || '',
      hindi: prevTr?.hindi || '',
      category: 'Audio',
      keywords: [kind, ...tags],
      description: `${kind === 'sound-effect' ? 'Sound effect' : 'Background music track'}: ${title}.`,
      filePath: `remotion/creative-assets/audio/s3AudioCatalog.ts#${id}`,
    });
  }

  // 5. Fonts (remotion/creative-assets/fonts/fontCatalog.ts)
  const fontSrc = fs.readFileSync(
    path.join(root, 'remotion', 'creative-assets', 'fonts', 'fontCatalog.ts'),
    'utf8'
  );
  const fontMatches = [...fontSrc.matchAll(/id:\s*'([^']+)',\s*name:\s*'([^']+)'/g)];
  const seenFontIds = new Set();
  for (const m of fontMatches) {
    const [, id, name] = m;
    if (seenFontIds.has(id)) continue;
    seenFontIds.add(id);
    const assetId = `FONT_${id.toUpperCase().replace(/[^A-Z0-9]+/g, '_')}`;
    const prevTr = existingTranslations.get(assetId);
    pushAsset({
      assetId,
      englishName: name,
      romanHindi: prevTr?.romanHindi || '',
      hindi: prevTr?.hindi || '',
      category: 'Font',
      keywords: ['font', 'typography', id.toLowerCase()],
      description: `Studio typography font family: ${name}.`,
      filePath: `remotion/creative-assets/fonts/fontCatalog.ts#${id}`,
    });
  }

  const byCategory = {};
  let missingRoman = 0;
  let missingHindi = 0;
  for (const e of entries) {
    byCategory[e.category] = (byCategory[e.category] || 0) + 1;
    if (!e.romanHindi) missingRoman++;
    if (!e.hindi) missingHindi++;
  }

  const output = {
    version: 1,
    generatedAt: new Date().toISOString(),
    counts: {
      total: entries.length,
      byCategory,
      duplicatesDetected: duplicates.length,
      missingTranslations: {
        romanHindi: missingRoman,
        hindi: missingHindi,
      },
    },
    duplicates,
    assets: entries,
  };

  fs.writeFileSync(outPath, JSON.stringify(output, null, 2));
  console.log('MASTER METADATA INVENTORY GENERATED:', outPath);
  console.log(JSON.stringify(output.counts, null, 2));
}

main();

