import React from 'react';
import { useAssetReadiness } from '../engine/nativePrimitives';
import { loadGoogleFontStylesheet } from '../_vendor/video-components/fonts/fontCatalog';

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

  const [fontLoadError, setFontLoadError] = React.useState<Error | null>(null);

  if (fontLoadError) {
    throw fontLoadError;
  }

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
      ...userSelectedFamilies.map((family) => loadGoogleFontStylesheet(family, 8000)),
      loadGoogleFontStylesheet('Noto Sans Devanagari', 8000).catch(() => {}),
    ])
      .then(() => {
        if (!cancelled) {
          releaseHandle();
        }
      })
      .catch((error) => {
        if (cancelled) return;
        const err = error instanceof Error ? error : new Error(String(error));
        console.error('[FACELESS_FONT_LOAD_ERROR]', err.message);
        (window as unknown as { __fontLoadError?: string }).__fontLoadError = err.message;
        try {
          readinessRef.current.cancelRender(err);
        } catch {}
        setFontLoadError(err);
      });

    return () => {
      cancelled = true;
      releaseHandle();
    };
    // Only re-run when the actual selected font families change, never on frame ticks
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fontKey]);
}
