import {
  cleanCardName,
  isLikelyAntiBotGate,
  parseSrcsetBest,
  pickBestImageCandidate,
  resolveAbsoluteUrl,
} from '../utils.mjs';

const EXCLUDED_PATH_RE =
  /\/(compare|apply|faq|faqs|fees|charges|offers|rewards-catalogue|calculator|login|sitemap|personal-loan|encash|flexipay)\b/i;

function isSbiCardDetailUrl(urlStr) {
  try {
    const u = new URL(urlStr);
    if (!u.hostname.includes('sbicard.com')) return false;
    if (EXCLUDED_PATH_RE.test(u.pathname)) return false;
    return /\/en\/personal\/credit-cards\/[^/]+\/[^/]+\.page$/i.test(u.pathname);
  } catch {
    return false;
  }
}

function inferCategoryFromUrl(urlStr) {
  const m = urlStr.match(/\/en\/personal\/credit-cards\/([^/]+)\//i);
  return m ? m[1].toLowerCase() : 'credit-cards';
}

export const sbiAdapter = {
  id: 'sbi',
  name: 'SBI Card (sbicard.com)',

  async discoverAndExtract({ page, baseUrl, limit }) {
    const origin = new URL(baseUrl).origin;
    const hubUrl = `${origin}/en/personal/credit-cards.page`;

    // 1. Try sitemap.xml first for complete product URL discovery
    const sitemapUrls = new Set();
    try {
      const smRes = await page.request.get(`${origin}/sitemap.xml`, { timeout: 10000 });
      if (smRes.ok()) {
        const xml = await smRes.text();
        const matches = xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi);
        for (const m of matches) {
          if (isSbiCardDetailUrl(m[1])) {
            sitemapUrls.add(m[1]);
          }
        }
      }
    } catch {
      // Sitemap optional; continue with browser hub crawl
    }

    // 2. Load primary credit cards catalog hub
    await page.goto(hubUrl, { waitUntil: 'domcontentloaded', timeout: 35000 });
    await page.waitForTimeout(2500);

    const title = await page.title();
    const bodyText = await page.evaluate(() => document.body?.innerText?.slice(0, 4000) || '');
    if (isLikelyAntiBotGate(bodyText, title)) {
      throw new Error(`Blocked by anti-bot / CAPTCHA gate on ${hubUrl}. Stopping cleanly.`);
    }

    // Scroll down to trigger lazy-loaded card art & sections
    await page.evaluate(async () => {
      for (let y = 0; y <= document.body.scrollHeight; y += 600) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 120));
      }
      window.scrollTo(0, 0);
    });
    await page.waitForTimeout(1000);

    // 3. Extract same-container card tiles + discover all detail page links
    const hubData = await page.evaluate(() => {
      const links = Array.from(document.querySelectorAll('a[href]')).map((a) => ({
        href: a.getAttribute('href') || '',
        text: (a.textContent || '').replace(/\s+/g, ' ').trim(),
      }));

      const cards = [];
      const containers = document.querySelectorAll(
        '.card-item, .credit-card-item, .product-card, [class*="card-box"], [class*="cardList"] li, [class*="card-listing"] > div, article'
      );

      for (const el of containers) {
        const anchor =
          el.querySelector('a[href*="/credit-cards/"]') || el.querySelector('a[href]');
        const href = anchor?.getAttribute('href') || '';
        const headingEl = el.querySelector('h1, h2, h3, h4, .card-title, [class*="title"], strong');
        const imgEl = el.querySelector('img');
        if (!imgEl) continue;

        const name = (headingEl?.textContent || imgEl.getAttribute('alt') || anchor?.textContent || '')
          .replace(/\s+/g, ' ')
          .trim();

        const pictureSources = Array.from(el.querySelectorAll('picture source'))
          .map((s) => s.getAttribute('srcset') || s.getAttribute('data-srcset') || '')
          .filter(Boolean);

        cards.push({
          rawName: name,
          href,
          alt: imgEl.getAttribute('alt') || '',
          src: imgEl.getAttribute('src') || '',
          dataSrc: imgEl.getAttribute('data-src') || imgEl.getAttribute('data-lazy-src') || '',
          srcset: imgEl.getAttribute('srcset') || '',
          pictureSources,
          naturalWidth: imgEl.naturalWidth || 0,
        });
      }

      return { links, cards };
    });

    const detailUrls = new Set(sitemapUrls);
    for (const l of hubData.links) {
      const abs = resolveAbsoluteUrl(l.href, hubUrl);
      if (isSbiCardDetailUrl(abs)) {
        detailUrls.add(abs);
      }
    }

    // Map hub-extracted cards by normalized detail URL
    const byUrl = new Map();
    for (const c of hubData.cards) {
      const absUrl = resolveAbsoluteUrl(c.href, hubUrl);
      const srcsetUrl = parseSrcsetBest(c.srcset) || parseSrcsetBest(c.pictureSources[0] || '');
      const imageUrl = pickBestImageCandidate([c.dataSrc, srcsetUrl, c.src], hubUrl);
      const cardName = cleanCardName(c.rawName || c.alt);
      if (absUrl && isSbiCardDetailUrl(absUrl) && cardName && imageUrl) {
        if (!byUrl.has(absUrl)) {
          byUrl.set(absUrl, {
            cardName,
            imageUrl,
            sourcePageUrl: absUrl,
            category: inferCategoryFromUrl(absUrl),
            source: 'catalog-tile',
          });
        }
      }
    }

    // 4. Visit any discovered detail URLs not yet paired (or verify missing images)
    const allTargets = Array.from(detailUrls);
    const cappedTargets = typeof limit === 'number' && limit > 0 ? allTargets.slice(0, limit) : allTargets;

    for (const targetUrl of cappedTargets) {
      if (byUrl.has(targetUrl)) continue;
      try {
        await page.goto(targetUrl, { waitUntil: 'networkidle', timeout: 25000 }).catch(() =>
          page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 20000 })
        );
        await page
          .waitForSelector('img[src*="card-face-assets"]', { timeout: 3500 })
          .catch(() => page.waitForTimeout(800));

        const detail = await page.evaluate(() => {
          const h1 = (document.querySelector('h1')?.textContent || '').replace(/\s+/g, ' ').trim();
          const docTitle = document.title || '';
          const ogTitle = document.querySelector('meta[property="og:title"]')?.getAttribute('content') || '';
          const ogImage = document.querySelector('meta[property="og:image"]')?.getAttribute('content') || '';

          const faceAssets = Array.from(
            document.querySelectorAll('img[src*="card-face-assets"], img.card-face.front, img[alt*="front image" i]')
          ).map((img) => ({
            src: img.getAttribute('src') || '',
            dataSrc: img.getAttribute('data-src') || img.getAttribute('data-lazy-src') || '',
            srcset: img.getAttribute('srcset') || '',
            alt: img.getAttribute('alt') || '',
            width: img.naturalWidth || img.clientWidth || 0,
          }));

          const fallbackImgs = Array.from(document.querySelectorAll('main img, .banner img, [class*="card"] img'))
            .map((img) => ({
              src: img.getAttribute('src') || '',
              dataSrc: img.getAttribute('data-src') || img.getAttribute('data-lazy-src') || '',
              srcset: img.getAttribute('srcset') || '',
              alt: img.getAttribute('alt') || '',
              width: img.naturalWidth || img.clientWidth || 0,
            }))
            .filter((i) => i.width >= 160 || /card/i.test(i.alt) || /card/i.test(i.src));

          return { h1, docTitle, ogTitle, ogImage, imgs: [...faceAssets, ...fallbackImgs] };
        });

        const isGenericH1 = !detail.h1 || /designed around you|credit cards/i.test(detail.h1);
        const cardName = cleanCardName(isGenericH1 ? detail.docTitle || detail.ogTitle : detail.h1);

        const imageCandidates = [];
        for (const img of detail.imgs) {
          imageCandidates.push(img.dataSrc, parseSrcsetBest(img.srcset || ''), img.src);
        }
        imageCandidates.push(detail.ogImage);
        const imageUrl = pickBestImageCandidate(imageCandidates, targetUrl);

        if (cardName && imageUrl) {
          byUrl.set(targetUrl, {
            cardName,
            imageUrl,
            sourcePageUrl: targetUrl,
            category: inferCategoryFromUrl(targetUrl),
            source: 'detail-page',
          });
        }
      } catch {
        // Skip unreachable individual page without aborting whole run
      }
    }

    const results = Array.from(byUrl.values());
    return typeof limit === 'number' && limit > 0 ? results.slice(0, limit) : results;
  },
};

