/**
 * Shared UI entry point for 9:16 caption preview helpers and the 32 caption presets.
 * Re-exports from Visual Library/engine/captions/captionStyles.tsx so 9:16 studios
 * never cross-import from 16:9 studio files (e.g. ImageToVideoStudio.tsx).
 */
export {
  THIRTY_TWO_CAPTION_STYLES,
  STYLE_PREVIEW_WORDS,
  renderPreviewCaptionWords,
} from '@/Visual Library/engine/captions/captionStyles';

