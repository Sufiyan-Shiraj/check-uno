'use client';

import React, { useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../../lib/store/gameStore';
import { PieceColor, PieceType } from '../../lib/chess/types';

interface IndividualPieceProps {
  id: string;
  type: PieceType;
  color: PieceColor;
  gridX: number;
  gridY: number;
}

function IndividualPiece({ id, type, color, gridX, gridY }: IndividualPieceProps) {
  const { selectedSquare, legalMoves, selectSquare, movePiece } = useGameStore();
  const groupRef = useRef<THREE.Group>(null);

  // Target XZ coordinates in 3D space
  const targetX = gridX - 3.5;
  const targetZ = gridY - 3.5;

  // Track if this piece's square is a valid capture target
  const isLegalTarget = legalMoves.some((m) => m.x === gridX && m.y === gridY);

  // Track if this piece is currently selected
  const isSelected = selectedSquare !== null && selectedSquare.x === gridX && selectedSquare.y === gridY;

  // Initialize position immediately on mount to prevent sliding from origin [0,0,0] on game start
  useEffect(() => {
    if (groupRef.current) {
      groupRef.current.position.x = targetX;
      groupRef.current.position.z = targetZ;
    }
  }, []);

  // Smooth position lerping
  useFrame((state, delta) => {
    if (groupRef.current) {
      // Frame-rate independent lerping
      const lerpFactor = 1 - Math.exp(-14 * delta);
      groupRef.current.position.x = THREE.MathUtils.lerp(groupRef.current.position.x, targetX, lerpFactor);
      groupRef.current.position.z = THREE.MathUtils.lerp(groupRef.current.position.z, targetZ, lerpFactor);
    }
  });

  const handlePieceClick = (e: any) => {
    e.stopPropagation();
    console.log("Piece clicked:", type, color, "at", gridX, gridY);
    if (isLegalTarget) {
      movePiece({ x: gridX, y: gridY });
    } else {
      selectSquare({ x: gridX, y: gridY });
    }
  };

  // Materials & Aesthetics (Inscryption Style: slate stone vs weathered light pine wood)
  // Black pieces color is lightened to a warm charcoal slate, and emissive color is boosted to lift them out of shadows
  const pieceColor = color === 'white' ? '#eae4d3' : '#5c5046';
  const emissiveColor = color === 'white' ? '#554433' : '#33221a';
  const roughVal = color === 'white' ? 0.7 : 0.6;

  // Procedural geometries based on type
  const renderGeometry = () => {
    switch (type) {
      case 'pawn':
        return (
          <group position={[0, 0.25, 0]}>
            {/* Base cylinder */}
            <mesh castShadow receiveShadow>
              <cylinderGeometry args={[0.2, 0.24, 0.3, 12]} />
              <meshStandardMaterial color={pieceColor} emissive={emissiveColor} roughness={roughVal} />
            </mesh>
            {/* Top head sphere */}
            <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
              <sphereGeometry args={[0.15, 12, 12]} />
              <meshStandardMaterial color={pieceColor} emissive={emissiveColor} roughness={roughVal} />
            </mesh>
          </group>
        );

      case 'rook':
        return (
          <mesh position={[0, 0.3, 0]} castShadow receiveShadow>
            {/* Castle Tower Box */}
            <boxGeometry args={[0.42, 0.5, 0.42]} />
            <meshStandardMaterial color={pieceColor} emissive={emissiveColor} roughness={roughVal} />
          </mesh>
        );

      case 'knight':
        return (
          <group position={[0, 0.32, 0]}>
            {/* Horse body cone */}
            <mesh castShadow receiveShadow>
              <coneGeometry args={[0.22, 0.5, 12]} />
              <meshStandardMaterial color={pieceColor} emissive={emissiveColor} roughness={roughVal} />
            </mesh>
            {/* Snout Box pointing forward (toward White or Black side) */}
            <mesh position={[0, 0.18, color === 'white' ? 0.1 : -0.1]} castShadow receiveShadow>
              <boxGeometry args={[0.18, 0.16, 0.24]} />
              <meshStandardMaterial color={pieceColor} emissive={emissiveColor} roughness={roughVal} />
            </mesh>
          </group>
        );

      case 'bishop':
        return (
          <group position={[0, 0.35, 0]}>
            {/* Miter spire */}
            <mesh castShadow receiveShadow>
              <coneGeometry args={[0.2, 0.6, 12]} />
              <meshStandardMaterial color={pieceColor} emissive={emissiveColor} roughness={roughVal} />
            </mesh>
            {/* Small top orb */}
            <mesh position={[0, 0.32, 0]} castShadow receiveShadow>
              <sphereGeometry args={[0.07, 8, 8]} />
              <meshStandardMaterial color={pieceColor} emissive={emissiveColor} roughness={roughVal} />
            </mesh>
          </group>
        );

      case 'queen':
        return (
          <group position={[0, 0.4, 0]}>
            {/* Elegant flared cylinder */}
            <mesh castShadow receiveShadow>
              <cylinderGeometry args={[0.22, 0.16, 0.7, 12]} />
              <meshStandardMaterial color={pieceColor} emissive={emissiveColor} roughness={roughVal} />
            </mesh>
            {/* Crown spheres */}
            <mesh position={[0, 0.38, 0]} castShadow receiveShadow>
              <sphereGeometry args={[0.14, 12, 12]} />
              <meshStandardMaterial color={pieceColor} emissive={emissiveColor} roughness={roughVal} />
            </mesh>
          </group>
        );

      case 'king':
        return (
          <group position={[0, 0.45, 0]}>
            {/* Tall cylinder shaft */}
            <mesh castShadow receiveShadow>
              <cylinderGeometry args={[0.24, 0.2, 0.8, 12]} />
              <meshStandardMaterial color={pieceColor} emissive={emissiveColor} roughness={roughVal} />
            </mesh>
            {/* Crown top block */}
            <mesh position={[0, 0.43, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.3, 0.1, 0.3]} />
              <meshStandardMaterial color={pieceColor} emissive={emissiveColor} roughness={roughVal} />
            </mesh>
          </group>
        );
    }
  };

  return (
    <group
      ref={groupRef}
      // Sit the base of the piece at Y = 0.1 (top surface of the board)
      position={[targetX, 0.1, targetZ]}
      onClick={handlePieceClick}
    >
      {renderGeometry()}

      {/* Selected Indicator Ring */}
      {isSelected && (
        <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.32, 0.38, 32]} />
          <meshBasicMaterial color="#e5a93b" side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* Capture Threat Indicator Ring */}
      {isLegalTarget && (
        <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.32, 0.38, 32]} />
          <meshBasicMaterial color="#8b1a1a" side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  );
}

export default function Piece3D() {
  const { gameState } = useGameStore();

  const activePiecesList: { piece: any; x: number; y: number }[] = [];

  // Parse grid to extract active pieces
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const piece = gameState.board[y][x];
      if (piece) {
        activePiecesList.push({ piece, x, y });
      }
    }
  }

  return (
    <group>
      {activePiecesList.map(({ piece, x, y }) => (
        <IndividualPiece
          key={piece.id}
          id={piece.id}
          type={piece.type}
          color={piece.color}
          gridX={x}
          gridY={y}
        />
      ))}
    </group>
  );
}
