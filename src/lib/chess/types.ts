export type PieceType = 'pawn' | 'knight' | 'bishop' | 'rook' | 'queen' | 'king';
export type PieceColor = 'white' | 'black';

export interface Piece {
  id: string; // Unique identifier to track pieces in 3D animations and state transitions
  type: PieceType;
  color: PieceColor;
  hasMoved: boolean; // Tracks if the piece has moved (essential for castling / pawn double-steps)
}

export interface Square {
  x: number; // Column index (0 = A file, 7 = H file)
  y: number; // Row index (0 = 1st rank, 7 = 8th rank)
}

export type Board = (Piece | null)[][];

export interface Move {
  piece: Piece;
  from: Square;
  to: Square;
  capture: Piece | null;
  isCastling?: 'king' | 'queen' | null;
  isEnPassant?: boolean;
  promotion?: PieceType;
}

export type CardColor = 'red' | 'blue' | 'yellow' | 'green' | 'wild';
export type CardValue = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 'skip' | 'reverse' | 'draw_two' | 'wild' | 'wild_draw_four' | 'wild_shuffle_hands';

export interface Card {
  id: string;
  color: CardColor;
  value: CardValue;
}

export interface ChessGameState {
  board: Board;
  turn: PieceColor;
  enPassantTarget: Square | null; // Square behind a pawn that double-stepped (where a capture can happen)
  isCheck: boolean;
  isCheckmate: boolean;
  isStalemate: boolean;

  // --- CARD SYSTEM STATE ---
  deck: Card[];
  discardPile: Card[];
  hands: {
    white: Card[];
    black: Card[];
  };
  cardPlayedThisTurn: boolean;
  chessMovedThisTurn: boolean;
  activeColorGate: CardColor | null; // Restricts next chess move to this color (if card played first)
  pieceTypeMovedThisTurn: PieceType | null; // Restricts next card play color matching this piece (if chess moved first)
  frozenPieceTypes: {
    white: PieceType | null; // e.g. 'knight' if frozen by Wild
    black: PieceType | null;
  };
  comboWindowActive: boolean; // True if a capture was made this turn
  cardsPlayedInComboCount: number; // Tracker to allow up to 3 cards in Combo Window
  backwardMoveRequired: boolean; // True if player must move a piece backward this turn (+2 Draw effect)
  reverseReactionStack: {
    activeCard: Card;
    targetPlayer: PieceColor; // The player who will suffer the effect unless they Reverse
    timeLeft: number; // Remaining time in ms (e.g. 3000)
    chosenColor?: CardColor; // For wild choices
    chosenPieceType?: PieceType; // For wild freeze choice
  } | null;
}
