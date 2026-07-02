'use client';

import React from 'react';
import { useGameStore } from '../../lib/store/gameStore';

export default function ReactionOverlay() {
  const { gameState, triggerReverse } = useGameStore();

  const rx = gameState.reverseReactionStack;
  if (!rx) return null;

  const activeCard = rx.activeCard;
  const target = rx.targetPlayer;
  const timeLeftSec = (rx.timeLeft / 1000).toFixed(1);

  // Check if target player has a Reverse card in hand
  const targetHand = gameState.hands[target];
  const hasReverse = targetHand.some((c) => c.value === 'reverse');

  // Format card name for display
  const cardName = String(activeCard.value).replace(/_/g, ' ').toUpperCase();
  const playerDisplay = target.toUpperCase();

  return (
    <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-xs z-30 select-none">
      <div className="bg-[#0c0907] border-2 border-[#8b1a1a] p-6 max-w-sm w-full rounded text-center shadow-2xl flex flex-col gap-4 animate-pulse">
        {/* Warning Header */}
        <h3 className="text-xs font-bold uppercase tracking-widest text-[#8b1a1a]">
          Incoming Threat
        </h3>

        {/* Display Card Value & Target */}
        <div className="border-t border-b border-[#2d241e] py-4">
          <span className="text-lg font-black text-[#d4c9b0] uppercase tracking-wider block">
            {cardName} played
          </span>
          <span className="text-[10px] text-[#807261] uppercase tracking-wider block mt-1">
            Targeting: <span className="text-[#c8a97e] font-bold">{playerDisplay}</span>
          </span>
        </div>

        {/* Reaction options */}
        {hasReverse ? (
          <div className="flex flex-col gap-3">
            <p className="text-xs text-[#d4c9b0]">
              You have a <span className="text-[#c8a97e] font-bold">REVERSE</span> card in your hand!
            </p>
            <button
              onClick={triggerReverse}
              className="py-2.5 bg-[#8b1a1a] hover:bg-[#a82525] text-white font-bold uppercase tracking-widest text-xs border border-[#ff8888]/30 rounded transition-all shadow-md animate-bounce"
            >
              Play Reverse
            </button>
          </div>
        ) : (
          <p className="text-xs text-[#807261]">
            No Reverse card in hand. Resolving effect automatically...
          </p>
        )}

        {/* Countdown Ticker Bar */}
        <div className="flex flex-col gap-2 mt-2">
          <div className="w-full bg-[#1c1511] h-1 rounded-full overflow-hidden border border-[#221812]">
            <div
              className="h-full bg-[#8b1a1a] transition-all duration-100"
              style={{ width: `${(rx.timeLeft / 3000) * 100}%` }}
            />
          </div>
          <span className="text-[10px] uppercase font-bold text-[#807261] tracking-widest">
            {timeLeftSec}s remaining
          </span>
        </div>
      </div>
    </div>
  );
}
