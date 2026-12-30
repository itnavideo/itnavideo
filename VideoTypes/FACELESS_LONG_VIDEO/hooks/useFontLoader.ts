import React from 'react';
import { useAssetReadiness } from '../engine/nativePrimitives';
import { loadGoogleFontStylesheet } from '../fonts/fontCatalog';

const SYSTEM_OR_GENERIC_FONTS = new Set([
  'sans-serif',
  'serif',
  'monospace',
  'cursive',
  'fantasy',
  'system-ui',
  'ui-sans-serif',
  'ui-serif',
  'ui-monospace',
  'georgia',
  'arial',
  'helvetica',
  'times new roman',
  'courier new',
  'menlo',
  'consolas',
]);

export function useFontLoader(
  headingFont: string,
  subheadingFont: string,
  typographyFont: string,
  resolvedAccentFont: string
): void {
  const { delayRender, continueRender, cancelRender } = useAssetReadiness();
  const readinessRef = React.useRef({ delayRender, continueRender, cancelRender });
  readinessRef.current = { delayRender, continueRender, cancelRender };

  const userSelectedFamilies = [
    ...new Set(
      [headingFont, subheadingFont, typographyFont, resolvedAccentFont]
        .map((value) => String(value || '').split(',')[0].trim().replace(/^['"]|['"]$/g, ''))
        .filter((family) => Boolean(family) && !SYSTEM_OR_GENERIC_FONTS.has(family.toLowerCase()))
    ),
  ];
  const fontKey = userSelectedFamilies.join('|');

  React.useEffect(() => {
    if (typeof window === 'undefined' || userSelectedFamilies.length === 0) return;

    let cancelled = false;
    const handle = readinessRef.current.delayRender('Loading selected Faceless fonts');

    const releaseHandle = () => {
      try {
        readinessRef.current.continueRender(handle);
      } catch {}
    };

    Promise.all([
      ...userSelectedFamilies.map((family) =>
        loadGoogleFontStylesheet(family, 8000).catch((err) => {
          console.warn('[FACELESS_FONT_LOAD_FALLBACK]', family, err instanceof Error ? err.message : String(err));
        })
      ),
      loadGoogleFontStylesheet('Noto Sans Devanagari', 8000).catch(() => {}),
      loadGoogleFontStylesheet('Noto Naskh Arabic', 8000).catch(() => {}),
    ])
      .then(() => {
        if (!cancelled) {
          releaseHandle();
        }
      })
      .catch((error) => {
        if (cancelled) return;
        const msg = error instanceof Error ? error.message : String(error);
        console.warn('[FACELESS_FONT_LOAD_WARNING]', msg);
        (window as unknown as { __fontLoadError?: string }).__fontLoadError = msg;
        releaseHandle();
      });

    return () => {
      cancelled = true;
      releaseHandle();
    };
    // Only re-run when the actual selected font families change, never on frame ticks
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fontKey]);
}
