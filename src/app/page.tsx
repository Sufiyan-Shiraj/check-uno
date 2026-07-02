'use client';

import React from 'react';
import GameCanvas from '../components/game/GameCanvas';
import CardHand from '../components/ui/CardHand';
import ReactionOverlay from '../components/ui/ReactionOverlay';
import { useGameStore } from '../lib/store/gameStore';

export default function Home() {
  const { gameState, resetGame } = useGameStore();

  const getStatusText = () => {
    if (gameState.isCheckmate) {
      // The losing player is in checkmate, so the other player won
      const winner = gameState.turn === 'white' ? 'BLACK' : 'WHITE';
      return `CHECKMATE — ${winner} WINS`;
    }
    if (gameState.isStalemate) {
      return 'STALEMATE — DRAW';
    }
    if (gameState.isCheck) {
      return `${gameState.turn.toUpperCase()} IN CHECK`;
    }
    return `${gameState.turn.toUpperCase()}'S TURN`;
  };

  const isGameOver = gameState.isCheckmate || gameState.isStalemate;

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#0a0705] font-sans text-[#d4c9b0]">
      {/* Top Header Panel */}
      <header className="flex items-center justify-between border-b border-[#2d241e] bg-[#0c0907] px-8 py-4 shadow-md z-10">
        <div className="flex flex-col">
          <h1 className="text-xl font-bold tracking-widest text-[#c8a97e]">CHECKUNO</h1>
          <p className="text-xs text-[#807261] uppercase tracking-wider">Phase 1.2 Standalone 3D Board</p>
        </div>

        {/* Turn & Check Status Banner */}
        <div className="flex items-center gap-6">
          <div className={`px-4 py-2 rounded text-sm font-semibold tracking-wider transition-all duration-300 border ${
            gameState.isCheckmate
              ? 'border-2 border-[#c8a97e] bg-[#8b1a1a] text-white shadow-md shadow-[#8b1a1a]/30'
              : gameState.isStalemate
              ? 'border-[#c8a97e] bg-[#221711] text-[#c8a97e]'
              : gameState.isCheck
              ? 'border-[#8b1a1a] bg-[#8b1a1a]/20 text-[#ff6666] animate-pulse'
              : 'border-[#c8a97e]/30 bg-[#c8a97e]/5 text-[#c8a97e]'
          }`}>
            {getStatusText()}
          </div>

          <button
            onClick={resetGame}
            className="px-5 py-2 text-xs font-semibold uppercase tracking-wider bg-[#221711] border border-[#c8a97e]/40 hover:bg-[#c8a97e] hover:text-[#100a07] transition-all duration-200 rounded shadow"
          >
            Reset Match
          </button>
        </div>
      </header>

      {/* Main Viewport Container */}
      <main className="flex-1 w-full h-full relative">
        <GameCanvas />

        {/* Dark Cabin Aesthetic UI Accents */}
        <div className="absolute top-4 left-4 pointer-events-none bg-[#0c0907]/90 border border-[#2d241e] px-4 py-3 rounded text-xs text-[#807261] flex flex-col gap-1 max-w-xs shadow-lg">
          <span className="font-semibold text-[#c8a97e] uppercase tracking-wider">Instructions:</span>
          <span>• Click a piece to view valid chess moves.</span>
          <span>• Click a highlighted cell (green) to move a piece.</span>
          <span>• Capturing pieces highlights them in red.</span>
        </div>

        {/* 2D HUD Card Hand Overlay */}
        <CardHand />

        {/* Reaction Timer Warning Overlay */}
        <ReactionOverlay />

        {/* Game Over Screen Overlay Modal */}
        {isGameOver && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/75 z-20 backdrop-blur-sm transition-all duration-500">
            <div className="bg-[#0c0907] border-2 border-[#c8a97e] p-8 max-w-sm w-full text-center rounded shadow-2xl flex flex-col gap-6 transform scale-100 transition-all duration-300">
              <h2 className="text-xs font-bold tracking-widest text-[#807261] uppercase">The Match Concluded</h2>
              <div className="border-t border-b border-[#2d241e] py-6 my-2">
                <span className="text-3xl font-black tracking-wider text-[#c8a97e] block uppercase">
                  {gameState.isCheckmate
                    ? `${gameState.turn === 'white' ? 'BLACK' : 'WHITE'} WINS`
                    : 'DRAW'}
                </span>
                <span className="text-xs text-[#807261] mt-2 block uppercase tracking-wider">
                  {gameState.isCheckmate ? 'By Checkmate' : 'By Stalemate'}
                </span>
              </div>
              <button
                onClick={resetGame}
                className="w-full py-3 bg-[#221711] border-2 border-[#c8a97e] text-[#c8a97e] font-bold uppercase tracking-widest text-sm hover:bg-[#c8a97e] hover:text-[#0a0705] transition-all duration-300 rounded shadow-lg"
              >
                Deal New Hand
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
