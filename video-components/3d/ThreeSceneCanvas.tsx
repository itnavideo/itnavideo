'use client';

import React, { useEffect, useRef } from 'react';
import { continueRender, delayRender } from '@/services/engine/runtime';
import {
  evaluate3DCameraPreset,
  evaluate3DCardTransform,
  evaluate3DMockupTransform,
} from './threePresets';
import type { ThreeSceneProps } from './types';

function createCardFaceCanvas(params: {
  width: number;
  height: number;
  title: string;
  subtitle: string;
  bgColor: string;
  textColor: string;
  accentColor: string;
  headingFont: string;
}): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = params.width;
  canvas.height = params.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.fillStyle = params.bgColor;
  ctx.fillRect(0, 0, params.width, params.height);

  ctx.fillStyle = params.accentColor;
  ctx.fillRect(0, 0, params.width, 14);

  ctx.fillStyle = params.textColor;
  ctx.font = `700 54px ${params.headingFont || 'sans-serif'}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(params.title || 'Itnavideo 3D', params.width / 2, params.height * 0.44, params.width - 80);

  if (params.subtitle) {
    ctx.globalAlpha = 0.78;
    ctx.font = `500 30px ${params.headingFont || 'sans-serif'}`;
    ctx.fillText(params.subtitle, params.width / 2, params.height * 0.58, params.width - 100);
  }

  return canvas;
}

/**
 * Opt-in WebGL / Three.js scene canvas.
 * Dynamically imports `three` only when mounted so 2D studios incur zero bundle overhead.
 */
export function ThreeSceneCanvas({
  primitive,
  timeSeconds,
  durationSeconds = 5,
  visualContext,
  cameraPreset = 'gentle-orbit',
  mockupKind = 'laptop',
  title = 'Itnavideo Studio',
  subtitle = '',
  className = '',
}: ThreeSceneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const renderFrameRef = useRef<(() => void) | null>(null);
  const latestPropsRef = useRef({
    primitive,
    timeSeconds,
    durationSeconds,
    visualContext,
    cameraPreset,
    mockupKind,
  });

  useEffect(() => {
    latestPropsRef.current = {
      primitive,
      timeSeconds,
      durationSeconds,
      visualContext,
      cameraPreset,
      mockupKind,
    };
    renderFrameRef.current?.();
  }, [primitive, timeSeconds, durationSeconds, visualContext, cameraPreset, mockupKind]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let cleanup: (() => void) | undefined;
    let renderHandle: number | null = null;
    try {
      renderHandle = delayRender('ThreeSceneCanvas init');
    } catch {
      renderHandle = null;
    }
    const finishHandle = () => {
      if (renderHandle !== null) {
        const h = renderHandle;
        renderHandle = null;
        try {
          continueRender(h);
        } catch {
          // ignore if outside Remotion render context
        }
      }
    };
    const timeoutId = window.setTimeout(finishHandle, 8000);

    (async () => {
      try {
        const THREE = await import('three');
        if (disposed || !container) return;

        const width = container.clientWidth || visualContext.canvasSize.width;
        const height = container.clientHeight || visualContext.canvasSize.height;

        const renderer = new THREE.WebGLRenderer({
          antialias: true,
          alpha: true,
          preserveDrawingBuffer: true,
        });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(42, width / Math.max(1, height), 0.1, 100);

      const ambient = new THREE.AmbientLight(0xffffff, 0.85);
      const keyLight = new THREE.DirectionalLight(0xffffff, 1.25);
      keyLight.position.set(3, 5, 4);
      scene.add(ambient, keyLight);

      const faceCanvas = createCardFaceCanvas({
        width: 1024,
        height: primitive === '3d-mockup' && mockupKind === 'phone' ? 1792 : 640,
        title,
        subtitle,
        bgColor: visualContext.palette.bg,
        textColor: visualContext.palette.text,
        accentColor: visualContext.palette.accent,
        headingFont: visualContext.headingFont,
      });
      const faceTexture = new THREE.CanvasTexture(faceCanvas);

      const group = new THREE.Group();
      const bodyGeo =
        primitive === '3d-mockup'
          ? new THREE.BoxGeometry(
              mockupKind === 'phone' ? 1.25 : mockupKind === 'tablet' ? 2.0 : 3.1,
              mockupKind === 'phone' ? 2.35 : mockupKind === 'tablet' ? 2.6 : 1.9,
              0.12
            )
          : new THREE.BoxGeometry(2.8, 1.7, 0.08);

      const frameMat = new THREE.MeshStandardMaterial({
        color: visualContext.palette.isDark ? 0x1e293b : 0x0f172a,
        roughness: 0.35,
        metalness: 0.25,
      });
      const screenMat = new THREE.MeshBasicMaterial({ map: faceTexture });

      const mesh = new THREE.Mesh(bodyGeo, [
        frameMat,
        frameMat,
        frameMat,
        frameMat,
        screenMat,
        frameMat,
      ]);
      group.add(mesh);
      scene.add(group);

      const renderCurrentFrame = () => {
        const cur = latestPropsRef.current;
        const pose = evaluate3DCameraPreset(
          cur.cameraPreset,
          cur.timeSeconds,
          cur.durationSeconds,
          cur.visualContext.aspectRatio
        );
        camera.fov = pose.fov;
        camera.position.set(pose.position.x, pose.position.y, pose.position.z);
        camera.lookAt(pose.lookAt.x, pose.lookAt.y, pose.lookAt.z);
        camera.updateProjectionMatrix();

        const transform =
          cur.primitive === '3d-mockup'
            ? evaluate3DMockupTransform(
                cur.mockupKind,
                cur.timeSeconds,
                cur.durationSeconds,
                cur.visualContext.aspectRatio
              ).transform
            : evaluate3DCardTransform(cur.timeSeconds, 0, cur.durationSeconds);

        group.position.set(transform.position.x, transform.position.y, transform.position.z);
        group.rotation.set(transform.rotation.x, transform.rotation.y, transform.rotation.z);
        group.scale.setScalar(transform.scale);

        renderer.render(scene, camera);
      };

      renderFrameRef.current = renderCurrentFrame;
      renderCurrentFrame();

      cleanup = () => {
        renderFrameRef.current = null;
        bodyGeo.dispose();
        frameMat.dispose();
        screenMat.dispose();
        faceTexture.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
      } finally {
        window.clearTimeout(timeoutId);
        finishHandle();
      }
    })();

    return () => {
      disposed = true;
      window.clearTimeout(timeoutId);
      finishHandle();
      cleanup?.();
    };
  }, [primitive, mockupKind, title, subtitle, visualContext]);

  return (
    <div
      ref={containerRef}
      className={className || 'w-full h-full'}
      aria-label={`3D ${primitive} canvas`}
    />
  );
}

export default ThreeSceneCanvas;
