const loadedFonts = new Set<string>();

function toCssFamilyName(rawName: string): string {
  return rawName
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .trim();
}

export function createGoogleFontLoader(fontIdentifier: string) {
  const fontFamily = toCssFamilyName(fontIdentifier);

  return function loadFont(_variant?: string, _options?: Record<string, unknown>) {
    if (typeof document !== 'undefined' && !loadedFonts.has(fontFamily)) {
      loadedFonts.add(fontFamily);
      const id = `itna-gfont-${fontFamily.toLowerCase().replace(/\s+/g, '-')}`;
      if (!document.getElementById(id)) {
        const link = document.createElement('link');
        link.id = id;
        link.rel = 'stylesheet';
        link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(fontFamily).replace(/%20/g, '+')}:wght@400;500;600;700;800;900&display=swap`;
        document.head.appendChild(link);
      }
    }

    return {
      fontFamily,
      waitUntilDone: async () => {
        if (typeof document !== 'undefined' && document.fonts) {
          await document.fonts.ready;
        }
      },
    };
  };
}

export const loadFont = createGoogleFontLoader('Inter');

