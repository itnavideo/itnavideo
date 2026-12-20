import {
  cleanCardName,
  isLikelyAntiBotGate,
  parseSrcsetBest,
  pickBestImageCandidate,
  resolveAbsoluteUrl,
} from '../utils.mjs';

const CARD_LINK_RE = /(credit-card|credit-cards|cards\/)/i;
const EXCLUDED_RE = /(login|netbanking|faq|terms|privacy|calculator|apply-online|offers|sitemap)/i;

export const genericAdapter = {
  id: 'generic',
  name: 'Generic Bank Credit-Card Adapter',

  async discoverAndExtract({ page, baseUrl, limit }) {
    const rootHost = new URL(baseUrl).hostname;
    await page.goto(baseUrl, { waitUntil: 'domcontentloaded', timeout: 35000 });
    await page.waitForTimeout(2000);

    const title = await page.title();
    const bodyText = await page.evaluate(() => document.body?.innerText?.slice(0, 4000) || '');
    if (isLikelyAntiBotGate(bodyText, title)) {
      throw new Error(`Blocked by anti-bot / CAPTCHA gate on ${baseUrl}. Stopping cleanly.`);
    }

    const candidateHubs = await page.evaluate(() =>
      Array.from(document.querySelectorAll('a[href]'))
        .map((a) => a.getAttribute('href') || '')
        .filter(Boolean)
    );

    const hubUrls = new Set([baseUrl]);
    for (const href of candidateHubs) {
      const abs = resolveAbsoluteUrl(href, baseUrl);
      if (!abs) continue;
      try {
        const u = new URL(abs);
        if (u.hostname === rootHost && CARD_LINK_RE.test(u.pathname) && !EXCLUDED_RE.test(u.pathname)) {
          hubUrls.add(abs);
        }
      } catch {
        // ignore invalid URL
      }
    }

    const byName = new Map();
    const visitList = Array.from(hubUrls).slice(0, 12);

    for (const url of visitList) {
      try {
        await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 25000 });
        await page.waitForTimeout(1200);

        const extracted = await page.evaluate(() => {
          const cards = [];
          const containers = document.querySelectorAll('article, [class*="card"], [class*="product"]');
          for (const el of containers) {
            const img = el.querySelector('img');
            const heading = el.querySelector('h1, h2, h3, h4, strong');
            const link = el.querySelector('a[href]');
            if (!img || !heading) continue;
            cards.push({
              name: (heading.textContent || '').replace(/\s+/g, ' ').trim(),
              href: link?.getAttribute('href') || '',
              src: img.getAttribute('src') || '',
              dataSrc: img.getAttribute('data-src') || '',
              srcset: img.getAttribute('srcset') || '',
            });
          }
          return cards;
        });

        for (const item of extracted) {
          const cardName = cleanCardName(item.name);
          const imageUrl = pickBestImageCandidate(
            [item.dataSrc, parseSrcsetBest(item.srcset), item.src],
            url
          );
          const sourcePageUrl = resolveAbsoluteUrl(item.href, url) || url;
          if (!cardName || !imageUrl) continue;
          const key = cardName.toLowerCase();
          if (!byName.has(key)) {
            byName.set(key, {
              cardName,
              imageUrl,
              sourcePageUrl,
              category: 'credit-cards',
              source: 'generic-container',
            });
          }
        }
      } catch {
        // Continue on individual hub failure
      }
      if (typeof limit === 'number' && limit > 0 && byName.size >= limit) break;
    }

    const results = Array.from(byName.values());
    return typeof limit === 'number' && limit > 0 ? results.slice(0, limit) : results;
  },
};

