import { google } from "googleapis";

type SubmitSitemapResult = {
  ok: boolean;
  siteUrl: string;
  sitemapUrl: string;
  submittedAt: string;
  message: string;
};

const normalizeSiteUrl = (value: string) => {
  const url = (value || "https://www.itnavideo.com").trim();
  return url.endsWith("/") ? url : `${url}/`;
};

const normalizePrivateKey = (value: string) =>
  value.replace(/\\n/g, "\n").replace(/^"|"$/g, "");

export async function submitSitemapToGoogleSearchConsole(): Promise<SubmitSitemapResult> {
  const clientEmail = process.env.GOOGLE_SEARCH_CONSOLE_CLIENT_EMAIL;
  const privateKey = process.env.GOOGLE_SEARCH_CONSOLE_PRIVATE_KEY;
  const siteUrl = normalizeSiteUrl(process.env.GOOGLE_SITE_URL || process.env.NEXT_PUBLIC_SITE_URL || "https://www.itnavideo.com");
  const sitemapUrl = process.env.GOOGLE_SITEMAP_URL || `${siteUrl.replace(/\/$/, "")}/sitemap.xml`;

  if (!clientEmail || !privateKey) {
    return {
      ok: false,
      siteUrl,
      sitemapUrl,
      submittedAt: new Date().toISOString(),
      message: "Missing GOOGLE_SEARCH_CONSOLE_CLIENT_EMAIL or GOOGLE_SEARCH_CONSOLE_PRIVATE_KEY",
    };
  }

  const auth = new google.auth.JWT({
    email: clientEmail,
    key: normalizePrivateKey(privateKey),
    scopes: ["https://www.googleapis.com/auth/webmasters"],
  });

  const searchconsole = google.searchconsole({
    version: "v1",
    auth,
  });

  await searchconsole.sitemaps.submit({
    siteUrl,
    feedpath: sitemapUrl,
  });

  return {
    ok: true,
    siteUrl,
    sitemapUrl,
    submittedAt: new Date().toISOString(),
    message: "Sitemap submitted to Google Search Console",
  };
}

export type SearchConsoleSummary = {
  configured: boolean;
  siteUrl: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
  topQueries: Array<{ query: string; clicks: number; impressions: number; ctr: number; position: number }>;
  error?: string;
};

export async function getSearchConsoleSummary(days = 28): Promise<SearchConsoleSummary> {
  const clientEmail = process.env.GOOGLE_SEARCH_CONSOLE_CLIENT_EMAIL;
  const privateKey = process.env.GOOGLE_SEARCH_CONSOLE_PRIVATE_KEY;
  const siteUrl = normalizeSiteUrl(
    process.env.GOOGLE_SITE_URL || process.env.NEXT_PUBLIC_SITE_URL || "https://www.itnavideo.com"
  );

  if (!clientEmail || !privateKey) {
    return {
      configured: false,
      siteUrl,
      clicks: 0,
      impressions: 0,
      ctr: 0,
      position: 0,
      topQueries: [],
      error: "Missing GOOGLE_SEARCH_CONSOLE_CLIENT_EMAIL or GOOGLE_SEARCH_CONSOLE_PRIVATE_KEY",
    };
  }

  try {
    const auth = new google.auth.JWT({
      email: clientEmail,
      key: normalizePrivateKey(privateKey),
      scopes: ["https://www.googleapis.com/auth/webmasters.readonly"],
    });

    const searchconsole = google.searchconsole({ version: "v1", auth });
    const end = new Date();
    const start = new Date(end.getTime() - days * 24 * 60 * 60 * 1000);
    const fmt = (d: Date) => d.toISOString().slice(0, 10);

    const [totalsRes, queriesRes] = await Promise.all([
      searchconsole.searchanalytics.query({
        siteUrl,
        requestBody: { startDate: fmt(start), endDate: fmt(end), rowLimit: 1 },
      }),
      searchconsole.searchanalytics.query({
        siteUrl,
        requestBody: { startDate: fmt(start), endDate: fmt(end), dimensions: ["query"], rowLimit: 5 },
      }),
    ]);

    const totalRow = totalsRes.data.rows?.[0];
    const topQueries = (queriesRes.data.rows || []).map((r) => ({
      query: String(r.keys?.[0] || ""),
      clicks: Number(r.clicks || 0),
      impressions: Number(r.impressions || 0),
      ctr: Number(((r.ctr || 0) * 100).toFixed(2)),
      position: Number((r.position || 0).toFixed(1)),
    }));

    return {
      configured: true,
      siteUrl,
      clicks: Number(totalRow?.clicks || 0),
      impressions: Number(totalRow?.impressions || 0),
      ctr: Number(((totalRow?.ctr || 0) * 100).toFixed(2)),
      position: Number((totalRow?.position || 0).toFixed(1)),
      topQueries,
    };
  } catch (err: unknown) {
    return {
      configured: true,
      siteUrl,
      clicks: 0,
      impressions: 0,
      ctr: 0,
      position: 0,
      topQueries: [],
      error: err instanceof Error ? err.message : "Search Console query failed",
    };
  }
}
