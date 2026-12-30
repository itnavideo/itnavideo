import type { CaptionChunk } from '@/video-components/captions/videocaptions';
import type { SceneBlueprintItem } from '@/services/ai/sceneBlueprintTypes';
import type { FacelessLongVideoProps } from '@/VideoTypes/FACELESS_LONG_VIDEO/VideoBuilder';

export type EditorTrackKind =
  | 'video-scene'
  | 'media'
  | 'text'
  | 'caption'
  | 'effects'
  | 'voiceover'
  | 'music'
  | 'sfx'
  | 'background';

export type EditorLayerKind =
  | 'background'
  | 'scene'
  | 'graphic'
  | 'webgl'
  | 'media'
  | 'text'
  | 'caption'
  | 'effect'
  | 'transition'
  | 'voiceover'
  | 'music'
  | 'sfx';

export interface EditorTrack {
  id: string;
  kind: EditorTrackKind;
  name: string;
  order: number;
  muted?: boolean;
  locked?: boolean;
  visible?: boolean;
}

export interface EditorTransform {
  x: number; // % offset from center (-50..50) or px depending on layer
  y: number;
  scale: number; // 1 = 100%
  rotation: number; // degrees
}

export interface EditorMediaConfig {
  src: string;
  storageKey?: string;
  mediaType: 'image' | 'video';
  objectFit: 'cover' | 'contain' | 'fill';
  crop: {
    zoom: number;
    panX: number; // -50..50 (%)
    panY: number; // -50..50 (%)
  };
}

export interface EditorTextConfig {
  content: string;
  supportingContent?: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  color: string;
  backgroundColor: string;
  textAlign: 'left' | 'center' | 'right';
  lineHeight: number;
  letterSpacing: number;
  inAnimation: string;
  outAnimation: string;
}

export interface EditorAnimationConfig {
  preset: string;
  transition: string;
  durationSec: number;
  speed: number;
}

export interface EditorAudioConfig {
  src: string;
  volume: number; // 0..1
  muted: boolean;
  trimStartSec: number;
  autoDucking?: boolean;
  duckingDb?: number;
}

export interface EditorLayerCapabilities {
  canEditText: boolean;
  canReplaceMedia: boolean;
  canTransform: boolean;
  canMove: boolean;
  canTrim: boolean;
  canDuplicate: boolean;
  canDelete: boolean;
  limitationNote?: string;
}

export interface EditorLayer {
  id: string;
  trackId: string;
  kind: EditorLayerKind;
  name: string;
  startSec: number;
  endSec: number;
  visible: boolean;
  locked: boolean;
  opacity: number; // 0..1
  zIndex: number;
  transform: EditorTransform;
  media?: EditorMediaConfig;
  text?: EditorTextConfig;
  animation?: EditorAnimationConfig;
  audio?: EditorAudioConfig;
  sceneNumber?: number;
  sceneLayoutType?: string;
  sceneData?: SceneBlueprintItem;
  effectType?: string;
  capabilities: EditorLayerCapabilities;
}

export interface FacelessEditorProject {
  version: 1;
  id: string;
  title: string;
  aspectRatio: '16:9';
  width: 1920;
  height: 1080;
  fps: 30;
  durationSeconds: number;
  background: {
    themeId: string;
    canvasTexture: string;
    customBgUrl?: string;
  };
  captions: {
    enabled: boolean;
    styleId: string;
    position: 'bottom' | 'center' | 'top';
    animationStyle: string;
    fontFamily: string;
    chunks: CaptionChunk[];
  };
  globalStyle: {
    headingFont: string;
    bodyFont: string;
    accentFont: string;
    transitionStyle: string;
    pacingStyle: 'clean' | 'cinematic' | 'documentary' | 'dynamic';
    motionBlurShutterAngle: number;
    visualTheme?: FacelessLongVideoProps['visualTheme'];
    brandColorLock?: FacelessLongVideoProps['brandColorLock'];
    creatorHandle?: string;
    watermark?: boolean;
  };
  tracks: EditorTrack[];
  layers: EditorLayer[];
  uploadedMedia?: Array<{
    name: string;
    url: string;
    key?: string;
    mediaType: 'image' | 'video';
  }>;
  updatedAt: string;
}

