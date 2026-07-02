import { Card, CardColor, CardValue, ChessGameState, PieceColor, PieceType } from './types';

// Map card colors to chess piece types
export const CARD_COLOR_TO_PIECE_TYPES: Record<CardColor, PieceType[]> = {
  red: ['rook'],
  blue: ['bishop'],
  yellow: ['queen', 'king'],
  green: ['knight', 'pawn'],
  wild: ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'], // Wilds don't restrict by color gate
};

// Map piece type to its corresponding card color gate
export function getPieceColorGate(pieceType: PieceType): CardColor {
  if (pieceType === 'rook') return 'red';
  if (pieceType === 'bishop') return 'blue';
  if (pieceType === 'queen' || pieceType === 'king') return 'yellow';
  if (pieceType === 'knight' || pieceType === 'pawn') return 'green';
  return 'wild';
}

// Generate standard deck
export function createInitialDeck(): Card[] {
  const deck: Card[] = [];
  const colors: CardColor[] = ['red', 'blue', 'yellow', 'green'];
  let idCounter = 0;

  // 1. Number cards (1-9): 2 copies of each per color
  for (const color of colors) {
    for (let val = 1; val <= 9; val++) {
      deck.push({ id: `c-${idCounter++}`, color, value: val as CardValue });
      deck.push({ id: `c-${idCounter++}`, color, value: val as CardValue });
    }
  }

  // 2. Action cards per color
  for (const color of colors) {
    // Reverse: 2 copies per color
    deck.push({ id: `c-${idCounter++}`, color, value: 'reverse' });
    deck.push({ id: `c-${idCounter++}`, color, value: 'reverse' });

    // Draw Two (+2): 2 copies per color
    deck.push({ id: `c-${idCounter++}`, color, value: 'draw_two' });
    deck.push({ id: `c-${idCounter++}`, color, value: 'draw_two' });
  }

  // 3. Skip: Only 2 copies in the entire deck (colorless or wild color)
  deck.push({ id: `c-${idCounter++}`, color: 'wild', value: 'skip' });
  deck.push({ id: `c-${idCounter++}`, color: 'wild', value: 'skip' });

  // 4. Wild cards (4 copies)
  for (let i = 0; i < 4; i++) {
    deck.push({ id: `c-${idCounter++}`, color: 'wild', value: 'wild' });
  }

  // 5. Wild Draw Four (4 copies)
  for (let i = 0; i < 4; i++) {
    deck.push({ id: `c-${idCounter++}`, color: 'wild', value: 'wild_draw_four' });
  }

  // 6. Wild Shuffle Hands (2 copies)
  deck.push({ id: `c-${idCounter++}`, color: 'wild', value: 'wild_shuffle_hands' });
  deck.push({ id: `c-${idCounter++}`, color: 'wild', value: 'wild_shuffle_hands' });

  return deck;
}

// Fisher-Yates shuffle algorithm
export function shuffleDeck(deck: Card[]): Card[] {
  const newDeck = [...deck];
  for (let i = newDeck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newDeck[i], newDeck[j]] = [newDeck[j], newDeck[i]];
  }
  return newDeck;
}

// Gating check for playing a card
export function canPlayCard(
  gameState: ChessGameState,
  card: Card,
  player: PieceColor
): boolean {
  // 1. Must be the player's turn (or they are reacting with Reverse, which is verified separately)
  if (gameState.turn !== player) {
    // If in reaction window, the target player can only play a Reverse card
    if (gameState.reverseReactionStack) {
      const rx = gameState.reverseReactionStack;
      return rx.targetPlayer === player && card.value === 'reverse';
    }
    return false;
  }

  // If there's an ongoing reaction window, the active turn player is locked out until resolution
  if (gameState.reverseReactionStack) {
    return false;
  }

  const isWild = card.color === 'wild';

  // 2. Scenario A: Chess move already occurred this turn
  if (gameState.chessMovedThisTurn) {
    // Cannot play more cards unless in Combo Window
    if (gameState.cardPlayedThisTurn && !gameState.comboWindowActive) {
      return false;
    }
    if (gameState.comboWindowActive && gameState.cardsPlayedInComboCount >= 3) {
      return false;
    }

    // Wild cards cannot be played inside a Combo Window
    if (gameState.comboWindowActive && isWild) {
      return false;
    }

    // Card must match the piece type that was moved this turn
    const movedPieceType = gameState.pieceTypeMovedThisTurn;
    if (!movedPieceType) return false;

    const allowedColorGate = getPieceColorGate(movedPieceType);
    return isWild || card.color === allowedColorGate;
  }

  // 3. Scenario B: Chess move has NOT occurred yet
  // Can only play one card before moving
  if (gameState.cardPlayedThisTurn) {
    return false;
  }

  // Any card (including Wild) can be played before chess move
  return true;
}
