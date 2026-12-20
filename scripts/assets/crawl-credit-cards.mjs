import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';
import { sbiAdapter } from './card-crawlers/adapters/sbi.mjs';
import { genericAdapter } from './card-crawlers/adapters/generic.mjs';
import {
  detectBankFromUrl,
  inferExtFromUrlOrContentType,
  slugifyCardName,
  toCsv,
} from './card-crawlers/utils.mjs';

const ADAPTERS = {
  sbi: sbiAdapter,
  generic: genericAdapter,
};

function parseArgs(argv) {
  const args = {
    url: '',
    bank: '',
    dryRun: true,
    commit: false,
    out: '',
    limit: 0,
  };

  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === '--url' && argv[i + 1]) {
      args.url = argv[++i];
    } else if (token === '--bank' && argv[i + 1]) {
      args.bank = argv[++i].toLowerCase();
    } else if (token === '--out' && argv[i + 1]) {
      args.out = argv[++i];
    } else if (token === '--limit' && argv[i + 1]) {
      args.limit = Number.parseInt(argv[++i], 10) || 0;
    } else if (token === '--commit') {
      args.commit = true;
      args.dryRun = false;
    } else if (token === '--dry-run') {
      args.dryRun = true;
      args.commit = false;
    }
  }
  return args;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.url) {
    console.error(
      'Usage: node scripts/assets/crawl-credit-cards.mjs --url https://www.sbicard.com [--bank sbi] [--dry-run | --commit] [--out <dir>] [--limit <n>]'
    );
    process.exit(1);
  }

  const bank = args.bank || detectBankFromUrl(args.url);
  const adapter = ADAPTERS[bank] || ADAPTERS.generic;
  const modeLabel = args.commit ? 'COMMIT (download + manifest)' : 'DRY-RUN (no files written)';

  console.log(`\nCredit Card Crawler`);
  console.log(`  Base URL : ${args.url}`);
  console.log(`  Bank     : ${bank} (adapter: ${adapter.id})`);
  console.log(`  Mode     : ${modeLabel}\n`);

  const launchBrowser = async () => {
    try {
      return await chromium.launch({ headless: true });
    } catch {
      try {
        return await chromium.launch({ channel: 'chrome', headless: true });
      } catch {
        return await chromium.launch({ channel: 'msedge', headless: true });
      }
    }
  };

  const browser = await launchBrowser();
  try {
    const context = await browser.newContext({
      userAgent:
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      viewport: { width: 1440, height: 900 },
    });
    const page = await context.newPage();

    const rawCards = await adapter.discoverAndExtract({
      page,
      baseUrl: args.url,
      limit: args.limit > 0 ? args.limit : undefined,
    });

    // Deduplicate by slug so names and images remain 1:1
    const seenSlugs = new Set();
    const extractedAt = new Date().toISOString();
    const manifestRows = [];

    for (const item of rawCards) {
      const slug = slugifyCardName(bank, item.cardName);
      if (seenSlugs.has(slug)) continue;
      seenSlugs.add(slug);

      const ext = inferExtFromUrlOrContentType(item.imageUrl);
      manifestRows.push({
        id: `credit-card-${slug}`,
        bank,
        cardName: item.cardName,
        slug,
        category: item.category || 'credit-cards',
        localFile: `${slug}${ext}`,
        imageUrl: item.imageUrl,
        sourcePageUrl: item.sourcePageUrl,
        source: item.source || adapter.id,
        extractedAt,
      });
    }

    console.log(`Discovered ${manifestRows.length} unique credit card(s):\n`);
    manifestRows.forEach((row, idx) => {
      console.log(
        `${String(idx + 1).padStart(2, '0')}. ${row.cardName}\n` +
          `    slug : ${row.slug}\n` +
          `    img  : ${row.imageUrl}\n` +
          `    page : ${row.sourcePageUrl}\n` +
          `    via  : ${row.source}`
      );
    });

    if (!args.commit) {
      console.log(
        `\n[dry-run complete] No images downloaded and no manifests written. Re-run with --commit when ready.`
      );
      return;
    }

    const outDir = path.resolve(
      process.cwd(),
      args.out || path.join('public', 'assets', 'reusable', 'credit-cards', bank)
    );
    await mkdir(outDir, { recursive: true });

    const savedRows = [];
    for (const row of manifestRows) {
      try {
        const res = await page.request.get(row.imageUrl, { timeout: 20000 });
        if (!res.ok()) {
          console.warn(`  [skip] HTTP ${res.status()} for ${row.cardName} (${row.imageUrl})`);
          continue;
        }
        const contentType = res.headers()['content-type'] || '';
        const ext = inferExtFromUrlOrContentType(row.imageUrl, contentType);
        const fileName = `${row.slug}${ext}`;
        const buf = await res.body();
        await writeFile(path.join(outDir, fileName), buf);
        savedRows.push({ ...row, localFile: fileName });
      } catch (err) {
        console.warn(`  [skip] Failed downloading ${row.cardName}: ${err?.message || err}`);
      }
    }

    await writeFile(
      path.join(outDir, 'manifest.json'),
      JSON.stringify(
        {
          bank,
          baseUrl: args.url,
          generatedAt: extractedAt,
          count: savedRows.length,
          cards: savedRows,
        },
        null,
        2
      ),
      'utf8'
    );
    await writeFile(path.join(outDir, 'manifest.csv'), toCsv(savedRows), 'utf8');

    console.log(`\nSaved ${savedRows.length} image(s) + manifest.json + manifest.csv to:\n  ${outDir}`);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error('\n[crawl-credit-cards failed]', err?.message || err);
  process.exit(1);
});
