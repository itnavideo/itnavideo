import { VideoComposition } from '../FACELESS_LONG_VIDEO/engine/nativePrimitives';
import { DEFAULT_FPS, secondsToFrames } from '../constants';
import {
  FacelessLongVideoTemplate,
  type FacelessLongVideoProps,
} from '../FACELESS_LONG_VIDEO/VideoBuilder';

export type FacelessVideoProps = FacelessLongVideoProps;
export const FacelessVideoTemplate = FacelessLongVideoTemplate;

const MAX_FACELESS_VIDEO_SECONDS = 300; // Strictly up to 5 minutes (300s)
const MIN_FACELESS_VIDEO_SECONDS = 5;

function resolveValidDurationSeconds(props: FacelessVideoProps): number {
  const candidates = [
    props.durationSeconds,
    props.renderWindowSeconds,
    props.sourceDurationSeconds,
  ];
  for (const raw of candidates) {
    const num = Number(raw);
    if (Number.isFinite(num) && num > 0) {
      return Math.max(MIN_FACELESS_VIDEO_SECONDS, Math.min(MAX_FACELESS_VIDEO_SECONDS, num));
    }
  }
  return 60;
}

// Strictly 16:9 Widescreen YouTube format
export const FacelessVideoComposition = () => (
  <VideoComposition
    id="FACELESS-VIDEO"
    component={FacelessVideoTemplate}
    durationInFrames={secondsToFrames(60, DEFAULT_FPS)}
    fps={DEFAULT_FPS}
    width={1920}
    height={1080}
    defaultProps={{
      durationSeconds: 60,
      title: 'FACELESS VIDEO',
      backgroundTheme: 'solid-white',
      aspectRatio: '16:9',
      musicVolume: 0.12,
    }}
    calculateMetadata={({ props }) => {
      const durationSeconds = resolveValidDurationSeconds((props || {}) as FacelessVideoProps);
      return {
        durationInFrames: secondsToFrames(durationSeconds, DEFAULT_FPS),
        fps: DEFAULT_FPS,
        width: 1920,
        height: 1080,
      };
    }}
  />
);
