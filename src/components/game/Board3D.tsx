'use client';

import React from 'react';
import { useGameStore } from '../../lib/store/gameStore';
import { Square } from '../../lib/chess/types';
import { findKing } from '../../lib/chess/engine';

export default function Board3D() {
  const { gameState, selectedSquare, legalMoves, selectSquare, movePiece } = useGameStore();

  const darkTileColor = '#241a13'; // Dark wood
  const lightTileColor = '#dcd4c0'; // Aged parchment
  const borderWoodColor = '#150f0b'; // Heavy boundary frame

  // Determine if a square is in the legal moves list
  const isSquareLegal = (x: number, y: number): boolean => {
    return legalMoves.some((m) => m.x === x && m.y === y);
  };

  // Determine if a square is currently selected
  const isSquareSelected = (x: number, y: number): boolean => {
    return selectedSquare !== null && selectedSquare.x === x && selectedSquare.y === y;
  };

  // Find the active checked King's position
  const checkedKingSquare = (): Square | null => {
    if (!gameState.isCheck) return null;
    return findKing(gameState.board, gameState.turn);
  };

  const checkKingSquare = checkedKingSquare();
  const isKingCheckedSquare = (x: number, y: number): boolean => {
    return checkKingSquare !== null && checkKingSquare.x === x && checkKingSquare.y === y;
  };

  const handleSquareClick = (x: number, y: number) => {
    console.log("Square clicked:", x, y);
    if (isSquareLegal(x, y)) {
      movePiece({ x, y });
    } else {
      selectSquare({ x, y });
    }
  };

  const tiles: React.ReactNode[] = [];

  // Generate 8x8 squares
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const isDark = (x + y) % 2 === 0;
      const tileColor = isDark ? darkTileColor : lightTileColor;
      const posX = x - 3.5;
      const posZ = y - 3.5;

      const selected = isSquareSelected(x, y);
      const legal = isSquareLegal(x, y);
      const checked = isKingCheckedSquare(x, y);

      tiles.push(
        <group key={`tile-${x}-${y}`}>
          {/* Main Tile Mesh */}
          <mesh
            position={[posX, 0, posZ]}
            receiveShadow
            castShadow
            onClick={(e) => {
              e.stopPropagation();
              handleSquareClick(x, y);
            }}
          >
            <boxGeometry args={[0.95, 0.2, 0.95]} />
            <meshStandardMaterial
              color={tileColor}
              roughness={0.8}
              metalness={0.1}
            />
          </mesh>

          {/* Highlight Layers to prevent Z-fighting */}
          {selected && (
            <mesh position={[posX, 0.101, posZ]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.9, 0.9]} />
              <meshStandardMaterial
                color="#e5a93b" // Amber/Candlelight gold
                transparent
                opacity={0.4}
                roughness={0.5}
                emissive="#e5a93b"
                emissiveIntensity={0.2}
              />
            </mesh>
          )}

          {legal && (
            <mesh position={[posX, 0.101, posZ]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.9, 0.9]} />
              <meshStandardMaterial
                color="#527c4d" // Mossy dark green for legal moves
                transparent
                opacity={0.5}
                roughness={0.5}
                emissive="#527c4d"
                emissiveIntensity={0.1}
              />
            </mesh>
          )}

          {checked && (
            <group>
              {/* Red overlay on King's square */}
              <mesh position={[posX, 0.102, posZ]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[0.9, 0.9]} />
                <meshStandardMaterial
                  color={gameState.isCheckmate ? '#b31515' : '#8b1a1a'}
                  transparent
                  opacity={gameState.isCheckmate ? 0.8 : 0.6}
                  roughness={0.5}
                  emissive={gameState.isCheckmate ? '#b31515' : '#8b1a1a'}
                  emissiveIntensity={gameState.isCheckmate ? 0.6 : 0.3}
                />
              </mesh>
              {/* Distinguishing Gold Ring for Checkmate */}
              {gameState.isCheckmate && (
                <mesh position={[posX, 0.103, posZ]} rotation={[-Math.PI / 2, 0, 0]}>
                  <ringGeometry args={[0.38, 0.44, 32]} />
                  <meshStandardMaterial
                    color="#c8a97e"
                    emissive="#c8a97e"
                    emissiveIntensity={0.6}
                    roughness={0.3}
                  />
                </mesh>
              )}
            </group>
          )}
        </group>
      );
    }
  }

  return (
    <group position={[0, 0, 0]}>
      {/* Board Frame Border */}
      <mesh position={[0, -0.05, 0]} receiveShadow>
        <boxGeometry args={[8.4, 0.25, 8.4]} />
        <meshStandardMaterial
          color={borderWoodColor}
          roughness={0.9}
          metalness={0.05}
        />
      </mesh>
      {tiles}
    </group>
  );
}
