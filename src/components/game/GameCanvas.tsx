'use client';

import React from 'react';
import { Canvas } from '@react-three/fiber';
import Board3D from './Board3D';
import Piece3D from './Piece3D';

export default function GameCanvas() {
  return (
    <div className="w-full h-full relative" style={{ minHeight: '600px' }}>
      <Canvas
        shadows
        // Position camera to look down diagonally from the corner (isometric perspective)
        camera={{ position: [8.5, 10.5, 8.5], fov: 42 }}
        onCreated={({ gl, camera }) => {
          gl.setClearColor('#080605'); // Moody black background representing the dark cabin
          camera.lookAt(0.2, 0.1, 0.2); // Look slightly off-center to balance the board position
          camera.updateProjectionMatrix();
          camera.updateMatrixWorld(true);
        }}
      >
        {/* Ambient Light - Slightly brighter to ensure dark corners are visible */}
        <ambientLight color="#ffe8cc" intensity={0.35} />

        {/* Primary Spotlight - Positioned more centrally to light up the whole board */}
        <spotLight
          position={[1.5, 7.5, 1.5]}
          angle={0.85}
          penumbra={0.7}
          intensity={70}
          color="#ffc87c" // Warm, orange candlelight hue
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-bias={-0.001}
        />

        {/* Fill Spotlight - Warm fill light from opposite corner */}
        <spotLight
          position={[-2.5, 5, -2.5]}
          angle={0.9}
          penumbra={0.6}
          intensity={15}
          color="#ffa660"
          castShadow
        />

        {/* Subtle point light at the bottom-right corner to lift it out of total darkness */}
        <pointLight
          position={[3.5, 1.5, 3.5]}
          intensity={4.5}
          color="#ffdfa9"
          distance={8}
        />

        {/* Dynamic Board & Pieces */}
        <Board3D />
        <Piece3D />

        {/* Dark wooden table surface on which the board rests */}
        <mesh position={[0, -0.16, 0]} receiveShadow>
          <boxGeometry args={[30, 0.1, 30]} />
          <meshStandardMaterial
            color="#0d0a08" // Dark wooden table surface
            roughness={0.9}
            metalness={0.05}
          />
        </mesh>
      </Canvas>
    </div>
  );
}
