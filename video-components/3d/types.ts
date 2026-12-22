import type { MainPipelineVisualContext } from '../core/mainPipelineBridge';

export type ThreePrimitiveKind = '3d-card' | '3d-camera' | '3d-mockup';

export type ThreeCameraPreset =
  | 'gentle-orbit'
  | 'dolly-push'
  | 'pan-sweep'
  | 'hero-tilt';

export type ThreeDeviceMockupKind = 'phone' | 'laptop' | 'tablet';

export interface ThreeVector3 {
  x: number;
  y: number;
  z: number;
}

export interface ThreeCameraPose {
  position: ThreeVector3;
  lookAt: ThreeVector3;
  fov: number;
}

export interface ThreeTransformState {
  position: ThreeVector3;
  rotation: ThreeVector3;
  scale: number;
  opacity: number;
}

export interface ThreeSceneProps {
  primitive: ThreePrimitiveKind;
  timeSeconds: number;
  durationSeconds?: number;
  visualContext: MainPipelineVisualContext;
  cameraPreset?: ThreeCameraPreset;
  mockupKind?: ThreeDeviceMockupKind;
  title?: string;
  subtitle?: string;
  mediaImageUrl?: string;
  className?: string;
}

