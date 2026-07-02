'use client';

import React, { useState } from 'react';
import { useGameStore } from '../../lib/store/gameStore';
import { Card, CardColor, CardValue } from '../../lib/chess/types';
import { canPlayCard } from '../../lib/chess/cardEngine';

export default function CardHand() {
  const {
    gameState,
    hasDrawnThisTurn,
    whiteMeters,
    blackMeters,
    drawCard,
    sacrificeDraw,
    playCard,
    passTurn,
  } = useGameStore();

  const player = gameState.turn;
  const hand = gameState.hands[player];
  const oppColor = player === 'white' ? 'black' : 'white';
  const oppHand = gameState.hands[oppColor];

  // For Wild card selection
  const [showWildOptions, setShowWildOptions] = useState<string | null>(null);

  // Map card colors to styles
  const cardColorStyles: Record<CardColor, string> = {
    red: 'from-[#6e1616] to-[#a82525] border-[#c8a97e]/30 text-[#f6eeee]',
    blue: 'from-[#1b314e] to-[#2c4e7c] border-[#c8a97e]/30 text-[#eef3f8]',
    yellow: 'from-[#73561a] to-[#ab812c] border-[#c8a97e]/30 text-[#fdf8ee]',
    green: 'from-[#193a1c] to-[#295e2d] border-[#c8a97e]/30 text-[#eef6f0]',
    wild: 'from-[#181310] to-[#2b221d] border-[#c8a97e] text-[#ffe8c8]',
  };

  // Tallies color counts of opponent's hand
  const getOpponentColorTallies = () => {
    const counts = { red: 0, blue: 0, yellow: 0, green: 0, wild: 0 };
    for (const c of oppHand) {
      counts[c.color] = (counts[c.color] || 0) + 1;
    }
    return counts;
  };

  const oppTallies = getOpponentColorTallies();
  const playerMeters = player === 'white' ? whiteMeters : blackMeters;

  const handleCardClick = (card: Card) => {
    if (!canPlayCard(gameState, card, player)) return;

    if (card.color === 'wild' || card.value === 'wild_draw_four') {
      setShowWildOptions(card.id);
    } else {
      playCard(card.id);
    }
  };

  const handlePlayWild = (cardId: string, color: CardColor) => {
    playCard(cardId, { chosenColor: color, chosenPieceType: 'knight' }); // knight as freeze default for now
    setShowWildOptions(null);
  };

  return (
    <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-[#060403] via-[#0b0806]/95 to-transparent border-t border-[#221a15]/30 z-10 flex flex-col gap-3 pointer-events-auto">
      {/* HUD Top Bar: Opponent Tally & Player Ability Meters */}
      <div className="flex items-center justify-between px-6 py-1">
        {/* Opponent Card Count / Tally */}
        <div className="flex items-center gap-2 bg-[#0c0907] border border-[#2d241e] px-4 py-2 rounded shadow-lg text-xs">
          <span className="text-[#807261] uppercase tracking-wider font-bold">Opponent Hand:</span>
          <div className="flex items-center gap-3">
            <span className="text-[#ff7777] font-bold">🔴 {oppTallies.red}</span>
            <span className="text-[#77aaff] font-bold">🔵 {oppTallies.blue}</span>
            <span className="text-[#ffcc55] font-bold">🟡 {oppTallies.yellow}</span>
            <span className="text-[#77dd77] font-bold">🟢 {oppTallies.green}</span>
            <span className="text-[#ffe8c8] font-bold">⚫ {oppTallies.wild}</span>
            <span className="text-[#807261] border-l border-[#2d241e] pl-3">Total: {oppHand.length}</span>
          </div>
        </div>

        {/* Player Ability Charge Meters */}
        <div className="flex items-center gap-6 bg-[#0c0907]/90 border border-[#2d241e] px-6 py-2 rounded shadow-lg">
          <span className="text-[#807261] text-xs uppercase tracking-wider font-bold">Ability Charge:</span>
          <div className="flex gap-4">
            {(['red', 'blue', 'yellow', 'green'] as CardColor[]).map((color) => {
              const val = playerMeters[color as keyof typeof playerMeters];
              const progressColor =
                color === 'red'
                  ? 'bg-[#a82525]'
                  : color === 'blue'
                  ? 'bg-[#2c4e7c]'
                  : color === 'yellow'
                  ? 'bg-[#ab812c]'
                  : 'bg-[#295e2d]';

              return (
                <div key={color} className="flex flex-col gap-1 w-20">
                  <div className="flex justify-between text-[10px] uppercase font-bold text-[#807261]">
                    <span>{color}</span>
                    <span>{val}%</span>
                  </div>
                  <div className="w-full bg-[#1c1511] h-1.5 rounded-full overflow-hidden border border-[#221812]">
                    <div
                      className={`h-full transition-all duration-500 ${progressColor}`}
                      style={{ width: `${val}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* End Turn Trigger */}
        <button
          onClick={passTurn}
          disabled={!gameState.chessMovedThisTurn && !gameState.isCheckmate && !gameState.isStalemate}
          className={`px-6 py-2 text-xs font-bold uppercase tracking-widest border transition-all duration-300 rounded shadow-md ${
            gameState.chessMovedThisTurn
              ? 'bg-[#ab812c] text-[#0a0705] border-[#c8a97e] hover:brightness-110'
              : 'bg-[#15100c] text-[#554433] border-[#221812] cursor-not-allowed'
          }`}
        >
          End Turn
        </button>
      </div>

      {/* Start-of-Turn Card Drawing Phase Option */}
      {!hasDrawnThisTurn ? (
        <div className="flex items-center justify-center p-6 gap-6 bg-[#080605]/50 rounded-lg border border-[#2d241e]/20 max-w-2xl mx-auto z-10 w-full animate-fade-in">
          <div className="flex flex-col text-center gap-1">
            <h3 className="text-sm font-bold text-[#c8a97e] uppercase tracking-wider">Draw Phase</h3>
            <p className="text-xs text-[#807261]">Draw a card from the deck, or sacrifice a number card to charge your meter instead.</p>
          </div>
          <button
            onClick={drawCard}
            className="px-8 py-3 bg-[#a82525] border border-[#ff8888]/30 hover:brightness-110 text-white font-bold uppercase tracking-wider text-xs rounded transition-all shadow-md"
          >
            Draw Card
          </button>
        </div>
      ) : (
        /* Render Hand Cards Fan Layout */
        <div className="flex items-center justify-center gap-4 px-8 min-h-[140px] select-none">
          {hand.map((card) => {
            const playable = canPlayCard(gameState, card, player);
            const colorClass = cardColorStyles[card.color];
            const isWildSelection = showWildOptions === card.id;

            return (
              <div
                key={card.id}
                className="relative group transition-all duration-300 transform hover:-translate-y-6 hover:scale-105"
              >
                {/* Standard Card Geometry Layout */}
                {!isWildSelection ? (
                  <button
                    onClick={() => handleCardClick(card)}
                    disabled={!playable}
                    className={`flex flex-col justify-between w-24 h-36 bg-gradient-to-br border rounded-lg p-3 text-left shadow-lg transition-all duration-300 ${colorClass} ${
                      playable
                        ? 'cursor-pointer hover:border-[#c8a97e] hover:shadow-[#c8a97e]/20 hover:shadow-xl'
                        : 'opacity-40 cursor-not-allowed border-[#15100c]'
                    }`}
                  >
                    {/* Top corner color/value tag */}
                    <div className="text-[10px] font-bold uppercase tracking-widest">
                      {card.color}
                    </div>

                    {/* Middle Card value */}
                    <div className="text-center font-black text-lg tracking-tighter w-full uppercase py-2">
                      {typeof card.value === 'number' ? card.value : card.value.replace(/_/g, ' ')}
                    </div>

                    {/* Play Indicator status */}
                    <div className="flex justify-between items-center text-[8px] font-extrabold uppercase tracking-widest text-[#807261]">
                      <span>{playable ? 'Ready' : 'Locked'}</span>
                    </div>

                    {/* Playable Gold Pulse Border */}
                    {playable && (
                      <div className="absolute inset-0 rounded-lg border border-[#c8a97e] animate-ping opacity-25 pointer-events-none" />
                    )}
                  </button>
                ) : (
                  /* Wild Choice popout selector overlay */
                  <div className="flex flex-col justify-between w-24 h-36 bg-[#0c0907] border-2 border-[#c8a97e] rounded-lg p-2 shadow-2xl z-20 text-xs">
                    <span className="text-[9px] text-[#807261] font-bold uppercase text-center block tracking-wider">Choose Color:</span>
                    <div className="grid grid-cols-2 gap-1 my-1">
                      <button
                        onClick={() => handlePlayWild(card.id, 'red')}
                        className="py-1.5 bg-[#a82525] rounded font-bold text-white text-[10px] hover:brightness-110"
                      >
                        Red
                      </button>
                      <button
                        onClick={() => handlePlayWild(card.id, 'blue')}
                        className="py-1.5 bg-[#2c4e7c] rounded font-bold text-white text-[10px] hover:brightness-110"
                      >
                        Blue
                      </button>
                      <button
                        onClick={() => handlePlayWild(card.id, 'yellow')}
                        className="py-1.5 bg-[#ab812c] rounded font-bold text-white text-[10px] hover:brightness-110"
                      >
                        Yel
                      </button>
                      <button
                        onClick={() => handlePlayWild(card.id, 'green')}
                        className="py-1.5 bg-[#295e2d] rounded font-bold text-white text-[10px] hover:brightness-110"
                      >
                        Grn
                      </button>
                    </div>
                    <button
                      onClick={() => setShowWildOptions(null)}
                      className="text-[9px] uppercase tracking-wider font-bold text-center text-[#ff6666] hover:brightness-110"
                    >
                      Cancel
                    </button>
                  </div>
                )}

                {/* Sacrificial draw-charge option (rendered if draw phase hasn't completed) */}
                {!hasDrawnThisTurn && typeof card.value === 'number' && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      sacrificeDraw(card.id);
                    }}
                    className="absolute -top-3 left-1 right-1 py-1 bg-[#ab812c] text-[#0a0705] text-[9px] font-bold uppercase tracking-wider rounded border border-[#c8a97e] shadow-md text-center opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    Sacrifice
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
