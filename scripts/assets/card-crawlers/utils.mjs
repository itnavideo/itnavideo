/**
 * Shared helpers for modular credit-card website discovery and extraction.
 */

export function detectBankFromUrl(urlString) {
  const host = new URL(urlString).hostname.toLowerCase();
  if (host.includes('sbicard.com') || host.includes('sbi.co.in')) return 'sbi';
  if (host.includes('hdfcbank.com')) return 'hdfc';
  if (host.includes('icicibank.com')) return 'icici';
  if (host.includes('axisbank.com')) return 'axis';
  if (host.includes('kotak.com')) return 'kotak';
  return host.replace(/^www\./, '').split('.')[0] || 'bank';
}

export function cleanCardName(raw) {
  if (!raw || typeof raw !== 'string') return '';
  return raw
    .replace(/\s+/g, ' ')
    .replace(/[®™©]/g, '')
    .replace(/\s*[-|–]\s*(Benefits|Features|Apply Now|SBI Card).*$/i, '')
    .replace(/\s*Apply Now$/i, '')
    .replace(/\s*Know More$/i, '')
    .trim();
}

export function slugifyCardName(bank, cardName) {
  const clean = cleanCardName(cardName)
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (!clean) return `${bank}-card`;
  return clean.startsWith(`${bank}-`) ? clean : `${bank}-${clean}`;
}

export function resolveAbsoluteUrl(maybeRelative, baseUrl) {
  if (!maybeRelative || typeof maybeRelative !== 'string') return '';
  const trimmed = maybeRelative.trim();
  if (!trimmed || trimmed.startsWith('data:') || trimmed.startsWith('javascript:')) return '';
  try {
    return new URL(trimmed, baseUrl).toString();
  } catch {
    return '';
  }
}

export function pickBestImageCandidate(candidates, baseUrl) {
  const valid = candidates
    .map((c) => resolveAbsoluteUrl(c, baseUrl))
    .filter(Boolean)
    .filter((u) => {
      const lower = u.toLowerCase();
      if (lower.endsWith('.svg')) return false;
      if (/logo|favicon|sprite|icon-|arrow|chevron|close|menu|search|social|loader-|placeholder|spinner|side-shadow|google-play|app-store|scanner/i.test(lower)) return false;
      return true;
    });
  return valid[0] || '';
}

export function parseSrcsetBest(srcset) {
  if (!srcset || typeof srcset !== 'string') return '';
  const entries = srcset
    .split(',')
    .map((part) => {
      const [url, desc] = part.trim().split(/\s+/);
      const weight = desc?.endsWith('w')
        ? Number.parseInt(desc, 10)
        : desc?.endsWith('x')
          ? Number.parseFloat(desc) * 1000
          : 1;
      return { url, weight: Number.isFinite(weight) ? weight : 1 };
    })
    .filter((e) => Boolean(e.url));
  entries.sort((a, b) => b.weight - a.weight);
  return entries[0]?.url || '';
}

export function isLikelyAntiBotGate(html, title = '') {
  const combined = `${title}\n${html.slice(0, 8000)}`.toLowerCase();
  return (
    combined.includes('verify you are human') ||
    combined.includes('cf-turnstile') ||
    combined.includes('g-recaptcha') ||
    combined.includes('hcaptcha') ||
    combined.includes('access denied') && combined.includes('akamai')
  );
}

export function inferExtFromUrlOrContentType(imageUrl, contentType = '') {
  const ct = contentType.toLowerCase();
  if (ct.includes('png')) return '.png';
  if (ct.includes('webp')) return '.webp';
  if (ct.includes('jpeg') || ct.includes('jpg')) return '.jpg';
  const cleanPath = imageUrl.split('?')[0].toLowerCase();
  if (cleanPath.endsWith('.png')) return '.png';
  if (cleanPath.endsWith('.webp')) return '.webp';
  if (cleanPath.endsWith('.jpeg')) return '.jpeg';
  if (cleanPath.endsWith('.jpg')) return '.jpg';
  return '.png';
}

export function toCsv(rows) {
  const headers = [
    'id',
    'bank',
    'cardName',
    'slug',
    'category',
    'localFile',
    'imageUrl',
    'sourcePageUrl',
    'extractedAt',
  ];
  const esc = (val) => {
    const s = val == null ? '' : String(val);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [
    headers.join(','),
    ...rows.map((r) => headers.map((h) => esc(r[h])).join(',')),
  ].join('\n');
}

