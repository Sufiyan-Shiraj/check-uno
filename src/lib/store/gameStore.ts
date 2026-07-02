import { create } from 'zustand';
import { Card, CardColor, CardValue, ChessGameState, PieceColor, PieceType, Square } from '../chess/types';
import { createInitialGameState, getLegalMoves, makeMove, endTurn, isSquareOnBoard } from '../chess/engine';
import { canPlayCard, getPieceColorGate } from '../chess/cardEngine';

interface ColorMeters {
  red: number;
  blue: number;
  yellow: number;
  green: number;
}

interface GameStoreState {
  gameState: ChessGameState;
  selectedSquare: Square | null;
  legalMoves: Square[];
  
  // Start-of-turn drawing phase state
  hasDrawnThisTurn: boolean;
  
  // Color Charge Meters
  whiteMeters: ColorMeters;
  blackMeters: ColorMeters;
  
  // Pending turn skips
  turnSkipPending: {
    white: boolean;
    black: boolean;
  };

  // Actions
  selectSquare: (square: Square | null) => void;
  movePiece: (toSquare: Square) => void;
  drawCard: () => void;
  sacrificeDraw: (cardId: string) => void;
  playCard: (cardId: string, options?: { chosenColor?: CardColor; chosenPieceType?: PieceType }) => void;
  triggerReverse: () => void;
  resolveCardEffect: () => void;
  passTurn: () => void;
  resetGame: () => void;
}

export const useGameStore = create<GameStoreState>((set, get) => {
  let reactionInterval: NodeJS.Timeout | null = null;

  const startReactionTimer = () => {
    if (reactionInterval) clearInterval(reactionInterval);

    reactionInterval = setInterval(() => {
      const { gameState } = get();
      const rx = gameState.reverseReactionStack;

      if (!rx) {
        if (reactionInterval) clearInterval(reactionInterval);
        return;
      }

      const nextTimeLeft = rx.timeLeft - 100;
      if (nextTimeLeft <= 0) {
        if (reactionInterval) clearInterval(reactionInterval);
        get().resolveCardEffect();
      } else {
        set({
          gameState: {
            ...gameState,
            reverseReactionStack: {
              ...rx,
              timeLeft: nextTimeLeft,
            },
          },
        });
      }
    }, 100);
  };

  return {
    gameState: createInitialGameState(),
    selectedSquare: null,
    legalMoves: [],
    hasDrawnThisTurn: true, // First turn White starts pre-drawn

    whiteMeters: { red: 0, blue: 0, yellow: 0, green: 0 },
    blackMeters: { red: 0, blue: 0, yellow: 0, green: 0 },
    
    turnSkipPending: { white: false, black: false },

    selectSquare: (square: Square | null) => {
      const { gameState, hasDrawnThisTurn } = get();
      
      // Must draw a card (or sacrifice) before making chess moves
      if (!hasDrawnThisTurn) return;

      if (!square) {
        set({ selectedSquare: null, legalMoves: [] });
        return;
      }

      const piece = gameState.board[square.y][square.x];

      if (piece && piece.color === gameState.turn) {
        const legal = getLegalMoves(gameState, square);
        set({ selectedSquare: square, legalMoves: legal });
      } else {
        set({ selectedSquare: null, legalMoves: [] });
      }
    },

    movePiece: (toSquare: Square) => {
      const { gameState, selectedSquare, legalMoves } = get();
      if (!selectedSquare) return;

      const isLegal = legalMoves.some((m) => m.x === toSquare.x && m.y === toSquare.y);

      if (isLegal) {
        const nextState = makeMove(gameState, selectedSquare, toSquare);
        
        // Clear active color gate after the move is completed
        nextState.activeColorGate = null;

        set({
          gameState: nextState,
          selectedSquare: null,
          legalMoves: [],
        });
      }
    },

    drawCard: () => {
      const { gameState, hasDrawnThisTurn } = get();
      if (hasDrawnThisTurn) return;

      const player = gameState.turn;
      let currentDeck = [...gameState.deck];
      let currentDiscard = [...gameState.discardPile];
      let drawn: Card | null = null;

      if (currentDeck.length === 0 && currentDiscard.length > 0) {
        // Reshuffle discard
        currentDeck = [...currentDiscard];
        // Fisher-Yates inline shuffle
        for (let i = currentDeck.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [currentDeck[i], currentDeck[j]] = [currentDeck[j], currentDeck[i]];
        }
        currentDiscard = [];
      }

      if (currentDeck.length > 0) {
        drawn = currentDeck[0];
        currentDeck = currentDeck.slice(1);
      }

      const hand = gameState.hands[player];
      const newHand = drawn && hand.length < 7 ? [...hand, drawn] : hand;

      set({
        hasDrawnThisTurn: true,
        gameState: {
          ...gameState,
          deck: currentDeck,
          discardPile: currentDiscard,
          hands: {
            ...gameState.hands,
            [player]: newHand,
          },
        },
      });
    },

    sacrificeDraw: (cardId: string) => {
      const { gameState, hasDrawnThisTurn, whiteMeters, blackMeters } = get();
      if (hasDrawnThisTurn) return;

      const player = gameState.turn;
      const hand = gameState.hands[player];
      const card = hand.find((c) => c.id === cardId);

      // Only number cards can be sacrificed to charge meters
      if (!card || typeof card.value !== 'number') return;

      // Remove card from hand
      const newHand = hand.filter((c) => c.id !== cardId);

      // Increment color charge meter
      const meterColor = card.color === 'wild' ? 'yellow' : card.color; // wild fallback
      const targetMeters = player === 'white' ? { ...whiteMeters } : { ...blackMeters };
      targetMeters[meterColor as keyof ColorMeters] = Math.min(
        100,
        targetMeters[meterColor as keyof ColorMeters] + 35 // Boost by 35%
      );

      set({
        hasDrawnThisTurn: true,
        whiteMeters: player === 'white' ? targetMeters : whiteMeters,
        blackMeters: player === 'black' ? targetMeters : blackMeters,
        gameState: {
          ...gameState,
          hands: {
            ...gameState.hands,
            [player]: newHand,
          },
          discardPile: [...gameState.discardPile, card],
        },
      });
    },

    playCard: (cardId: string, options) => {
      const { gameState } = get();
      const player = gameState.turn;
      const hand = gameState.hands[player];
      const card = hand.find((c) => c.id === cardId);

      if (!card || !canPlayCard(gameState, card, player)) return;

      // 1. Remove card from player hand & add to discard pile
      const newHand = hand.filter((c) => c.id !== cardId);
      const nextDiscard = [...gameState.discardPile, card];

      // Update counters
      const isCombo = gameState.comboWindowActive;
      const nextComboCount = isCombo ? gameState.cardsPlayedInComboCount + 1 : 0;

      // Update basic fields
      const updatedState: ChessGameState = {
        ...gameState,
        hands: {
          ...gameState.hands,
          [player]: newHand,
        },
        discardPile: nextDiscard,
        cardPlayedThisTurn: true,
        cardsPlayedInComboCount: nextComboCount,
      };

      // 2. Set color gate if played BEFORE the chess move
      if (!gameState.chessMovedThisTurn) {
        updatedState.activeColorGate = card.color === 'wild' ? (options?.chosenColor || 'yellow') : card.color;
      }

      const oppColor = player === 'white' ? 'black' : 'white';

      // 3. Check for reaction stack (Reverse opportunities)
      const negativeCards: CardValue[] = ['skip', 'draw_two', 'wild_draw_four'];
      const isNegativePlay = negativeCards.includes(card.value);

      if (isNegativePlay) {
        updatedState.reverseReactionStack = {
          activeCard: card,
          targetPlayer: oppColor,
          timeLeft: 3000, // 3 seconds window
          chosenColor: options?.chosenColor,
          chosenPieceType: options?.chosenPieceType,
        };

        set({ gameState: updatedState });
        startReactionTimer();
      } else {
        // Apply card effect immediately
        set({ gameState: updatedState });
        get().resolveCardEffect();
      }
    },

    triggerReverse: () => {
      const { gameState } = get();
      const rx = gameState.reverseReactionStack;
      if (!rx) return;

      const defender = rx.targetPlayer;
      const defenderHand = gameState.hands[defender];
      const reverseCard = defenderHand.find((c) => c.value === 'reverse');

      if (!reverseCard) return;

      // Defender plays Reverse card
      const newDefenderHand = defenderHand.filter((c) => c.id !== reverseCard.id);
      const nextDiscard = [...gameState.discardPile, reverseCard];

      if (reactionInterval) clearInterval(reactionInterval);

      // Bounce effect back to the initial player
      const initialPlayer = defender === 'white' ? 'black' : 'white';

      // Re-trigger reaction stack with bounced target
      const bouncedState: ChessGameState = {
        ...gameState,
        hands: {
          ...gameState.hands,
          [defender]: newDefenderHand,
        },
        discardPile: nextDiscard,
        reverseReactionStack: null, // Clear the current stack
      };

      // Apply Reverse action resolution:
      // In CheckUno, reversing a negative effect bounces it immediately back to the sender
      const cardType = rx.activeCard.value;
      if (cardType === 'skip') {
        // Senders turn skipped, defender gets another turn immediately
        set({
          turnSkipPending: {
            ...get().turnSkipPending,
            [initialPlayer]: true,
          },
          gameState: bouncedState,
        });
      } else if (cardType === 'draw_two') {
        // Sender draws 2 cards & must move backward
        let currentDeck = [...bouncedState.deck];
        let currentDiscard = [...bouncedState.discardPile];
        const drawnCards: Card[] = [];

        for (let i = 0; i < 2; i++) {
          if (currentDeck.length === 0 && currentDiscard.length > 0) {
            currentDeck = [...currentDiscard];
            // shuffle
            for (let k = currentDeck.length - 1; k > 0; k--) {
              const j = Math.floor(Math.random() * (k + 1));
              [currentDeck[k], currentDeck[j]] = [currentDeck[j], currentDeck[k]];
            }
            currentDiscard = [];
          }
          if (currentDeck.length > 0) {
            drawnCards.push(currentDeck[0]);
            currentDeck = currentDeck.slice(1);
          }
        }

        const senderHand = bouncedState.hands[initialPlayer];
        const finalSenderHand = [...senderHand, ...drawnCards].slice(0, 7);

        set({
          gameState: {
            ...bouncedState,
            deck: currentDeck,
            discardPile: currentDiscard,
            hands: {
              ...bouncedState.hands,
              [initialPlayer]: finalSenderHand,
            },
            backwardMoveRequired: true, // Applies backward move to the sender
          },
        });
      } else if (cardType === 'wild_draw_four') {
        // Sender draws 4 & piece type frozen
        let currentDeck = [...bouncedState.deck];
        let currentDiscard = [...bouncedState.discardPile];
        const drawnCards: Card[] = [];

        for (let i = 0; i < 4; i++) {
          if (currentDeck.length === 0 && currentDiscard.length > 0) {
            currentDeck = [...currentDiscard];
            for (let k = currentDeck.length - 1; k > 0; k--) {
              const j = Math.floor(Math.random() * (k + 1));
              [currentDeck[k], currentDeck[j]] = [currentDeck[j], currentDeck[k]];
            }
            currentDiscard = [];
          }
          if (currentDeck.length > 0) {
            drawnCards.push(currentDeck[0]);
            currentDeck = currentDeck.slice(1);
          }
        }

        const senderHand = bouncedState.hands[initialPlayer];
        const finalSenderHand = [...senderHand, ...drawnCards].slice(0, 7);

        const freezePiece = rx.chosenPieceType || 'pawn';

        set({
          gameState: {
            ...bouncedState,
            deck: currentDeck,
            discardPile: currentDiscard,
            hands: {
              ...bouncedState.hands,
              [initialPlayer]: finalSenderHand,
            },
            frozenPieceTypes: {
              white: freezePiece,
              black: freezePiece,
            },
          },
        });
      }
    },

    resolveCardEffect: () => {
      const { gameState, whiteMeters, blackMeters, turnSkipPending } = get();
      const rx = gameState.reverseReactionStack;

      // If we resolved via reactionStack timer expiry
      if (rx) {
        const card = rx.activeCard;
        const target = rx.targetPlayer;
        const stateWithoutStack = { ...gameState, reverseReactionStack: null };

        if (card.value === 'skip') {
          // Skip opponent's turn
          set({
            turnSkipPending: {
              ...turnSkipPending,
              [target]: true,
            },
            gameState: stateWithoutStack,
          });
        } else if (card.value === 'draw_two') {
          // Target draws 2 & must move backward
          let currentDeck = [...stateWithoutStack.deck];
          let currentDiscard = [...stateWithoutStack.discardPile];
          const drawnCards: Card[] = [];

          for (let i = 0; i < 2; i++) {
            if (currentDeck.length === 0 && currentDiscard.length > 0) {
              currentDeck = [...currentDiscard];
              for (let k = currentDeck.length - 1; k > 0; k--) {
                const j = Math.floor(Math.random() * (k + 1));
                [currentDeck[k], currentDeck[j]] = [currentDeck[j], currentDeck[k]];
              }
              currentDiscard = [];
            }
            if (currentDeck.length > 0) {
              drawnCards.push(currentDeck[0]);
              currentDeck = currentDeck.slice(1);
            }
          }

          const targetHand = stateWithoutStack.hands[target];
          const finalTargetHand = [...targetHand, ...drawnCards].slice(0, 7);

          set({
            gameState: {
              ...stateWithoutStack,
              deck: currentDeck,
              discardPile: currentDiscard,
              hands: {
                ...stateWithoutStack.hands,
                [target]: finalTargetHand,
              },
              backwardMoveRequired: true,
            },
          });
        } else if (card.value === 'wild_draw_four') {
          // Target draws 4 & piece type frozen
          let currentDeck = [...stateWithoutStack.deck];
          let currentDiscard = [...stateWithoutStack.discardPile];
          const drawnCards: Card[] = [];

          for (let i = 0; i < 4; i++) {
            if (currentDeck.length === 0 && currentDiscard.length > 0) {
              currentDeck = [...currentDiscard];
              for (let k = currentDeck.length - 1; k > 0; k--) {
                const j = Math.floor(Math.random() * (k + 1));
                [currentDeck[k], currentDeck[j]] = [currentDeck[j], currentDeck[k]];
              }
              currentDiscard = [];
            }
            if (currentDeck.length > 0) {
              drawnCards.push(currentDeck[0]);
              currentDeck = currentDeck.slice(1);
            }
          }

          const targetHand = stateWithoutStack.hands[target];
          const finalTargetHand = [...targetHand, ...drawnCards].slice(0, 7);

          const freezePiece = rx.chosenPieceType || 'pawn';

          set({
            gameState: {
              ...stateWithoutStack,
              deck: currentDeck,
              discardPile: currentDiscard,
              hands: {
                ...stateWithoutStack.hands,
                [target]: finalTargetHand,
              },
              frozenPieceTypes: {
                white: freezePiece,
                black: freezePiece,
              },
            },
          });
        }
        return;
      }

      // Check last played card in discard pile for immediate actions
      const lastCard = gameState.discardPile[gameState.discardPile.length - 1];
      if (!lastCard) return;

      const player = gameState.turn;

      // 1. Number cards (1-9) Played normally -> charge active meters
      if (typeof lastCard.value === 'number') {
        const meterColor = lastCard.color === 'wild' ? 'yellow' : lastCard.color;
        const targetMeters = player === 'white' ? { ...whiteMeters } : { ...blackMeters };
        targetMeters[meterColor as keyof ColorMeters] = Math.min(
          100,
          targetMeters[meterColor as keyof ColorMeters] + 20 // Standard action play fills +20%
        );

        set({
          whiteMeters: player === 'white' ? targetMeters : whiteMeters,
          blackMeters: player === 'black' ? targetMeters : blackMeters,
        });
      }

      // 2. Wild card (freeze piece type)
      else if (lastCard.value === 'wild') {
        // Implement simple random freeze or let it use choices
        const lastDiscard = gameState.discardPile[gameState.discardPile.length - 1];
        // For local mode, we frozen a piece type (e.g. Knight by default if not specified)
        const freezePiece = 'knight'; // fallback default
        set({
          gameState: {
            ...gameState,
            frozenPieceTypes: {
              white: freezePiece,
              black: freezePiece,
            },
          },
        });
      }

      // 3. Wild Shuffle Hands
      else if (lastCard.value === 'wild_shuffle_hands') {
        // Return both hands to deck, shuffle, and redraw 5 each
        const whiteHand = gameState.hands.white;
        const blackHand = gameState.hands.black;
        const deckToReshuffle = [...gameState.deck, ...whiteHand, ...blackHand];
        
        // Fisher-Yates shuffle
        for (let i = deckToReshuffle.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [deckToReshuffle[i], deckToReshuffle[j]] = [deckToReshuffle[j], deckToReshuffle[i]];
        }

        const newWhiteHand = deckToReshuffle.slice(0, 5);
        const newBlackHand = deckToReshuffle.slice(5, 10);
        const nextDeck = deckToReshuffle.slice(10);

        set({
          gameState: {
            ...gameState,
            deck: nextDeck,
            hands: {
              white: newWhiteHand,
              black: newBlackHand,
            },
          },
        });
      }
    },

    passTurn: () => {
      const { gameState, turnSkipPending } = get();
      
      // Must make a chess move before ending turn (unless skipped or checkmated)
      if (!gameState.chessMovedThisTurn && !gameState.isCheckmate && !gameState.isStalemate) return;

      const oppColor = gameState.turn === 'white' ? 'black' : 'white';

      // Check if opponent's turn is pending skip
      if (turnSkipPending[oppColor]) {
        // Clear the skip pending flag
        const updatedSkips = {
          ...turnSkipPending,
          [oppColor]: false,
        };

        // Turn stays as current player! Reset turn state flags for another round
        const stateDoubleSwitched: ChessGameState = {
          ...gameState,
          cardPlayedThisTurn: false,
          chessMovedThisTurn: false,
          activeColorGate: null,
          pieceTypeMovedThisTurn: null,
          comboWindowActive: false,
          cardsPlayedInComboCount: 0,
        };

        set({
          turnSkipPending: updatedSkips,
          hasDrawnThisTurn: false, // Player can draw again for their new turn
          gameState: stateDoubleSwitched,
        });

        // Trigger manual draw indicator
        return;
      }

      // Normal turn pass
      const nextState = endTurn(gameState);
      set({
        gameState: nextState,
        hasDrawnThisTurn: false, // Opponent must draw at the start of their turn
        selectedSquare: null,
        legalMoves: [],
      });
    },

    resetGame: () => {
      if (reactionInterval) clearInterval(reactionInterval);
      set({
        gameState: createInitialGameState(),
        selectedSquare: null,
        legalMoves: [],
        hasDrawnThisTurn: true,
        whiteMeters: { red: 0, blue: 0, yellow: 0, green: 0 },
        blackMeters: { red: 0, blue: 0, yellow: 0, green: 0 },
        turnSkipPending: { white: false, black: false },
      });
    },
  };
});
