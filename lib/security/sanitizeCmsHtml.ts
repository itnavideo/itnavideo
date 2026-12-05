/**
 * Sanitizes CMS HTML before rendering with dangerouslySetInnerHTML.
 * Strips <script> blocks, inline event handlers (on*=), and javascript: URIs.
 */
export function sanitizeCmsHtml(html: string): string {
  if (!html) return '';
  return html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/href\s*=\s*(["'])\s*javascript:[^"']*\1/gi, 'href="#"');
}
