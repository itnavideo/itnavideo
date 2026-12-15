/**
 * Safely converts any LLM/JSON value (string, number, object, array, null/undefined)
 * into a clean human-readable display string — never "[object Object]", "undefined", "null", or "NaN".
 */
export function toDisplayText(value: unknown): string {
  if (value === null || value === undefined || typeof value === 'boolean') {
    return '';
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (/^(\[object\s+Object\]|undefined|null|NaN)$/i.test(trimmed)) {
      return '';
    }
    return trimmed;
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return '';
    return Number.isInteger(value) ? value.toLocaleString('en-US') : String(value);
  }
  if (Array.isArray(value)) {
    return value.map(toDisplayText).filter(Boolean).join(', ');
  }
  if (typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    const priorityKeys = ['title', 'label', 'text', 'name', 'heading', 'step', 'value', 'description'];
    for (const key of priorityKeys) {
      if (key in obj && obj[key] !== undefined && obj[key] !== null) {
        const candidate = toDisplayText(obj[key]);
        if (candidate) return candidate;
      }
    }
    const fallbackParts = Object.values(obj)
      .map(toDisplayText)
      .filter(Boolean);
    return fallbackParts.join(' — ');
  }
  return '';
}

/**
 * Normalizes an unknown array-like input into clean non-empty display strings.
 */
export function toDisplayTextArray(values: unknown): string[] {
  if (!Array.isArray(values)) return [];
  return values.map(toDisplayText).filter(Boolean);
}

/**
 * Strips leading step/list markers like "Step one —", "Step 2:", "1.", "•", "First:"
 * from step/list strings so numbered cards never show redundant "Step 1" prefixes.
 */
export function stripLeadingStepLabel(raw: unknown): string {
  const str = toDisplayText(raw);
  if (!str) return '';
  return str
    .replace(/^(?:step|stage|phase|part)\s+(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s*[:.\-–—]*\s*/i, '')
    .replace(/^(?:first|second|third|fourth|fifth)\s*[:.,\-–—]+\s*/i, '')
    .replace(/^\d+\s*[.):\-–—]+\s*/, '')
    .replace(/^[•\-*–—]+\s*/, '')
    .trim();
}

