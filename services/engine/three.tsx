import React from 'react';
import { Canvas } from '@react-three/fiber';

export const ThreeCanvas: React.FC<{
  width: number;
  height: number;
  children?: React.ReactNode;
  camera?: Record<string, unknown>;
  style?: React.CSSProperties;
  gl?: Record<string, unknown>;
}> = ({ width, height, children, camera, style, gl }) => {
  return (
    <div style={{ width, height, position: 'relative', ...style }}>
      <Canvas
        dpr={[1, 2]}
        camera={camera as never}
        gl={{ preserveDrawingBuffer: true, antialias: true, ...gl } as never}
        style={{ width: '100%', height: '100%' }}
      >
        {children}
      </Canvas>
    </div>
  );
};

