import { describe, it, expect } from 'vitest';
import {
  createInitialGameState,
  getLegalMoves as rawGetLegalMoves,
  makeMove as rawMakeMove,
  isKingInCheck,
  findKing,
  endTurn,
} from './engine';

const DEFAULT_CARD_STATE = {
  deck: [],
  discardPile: [],
  hands: { white: [], black: [] },
  cardPlayedThisTurn: false,
  chessMovedThisTurn: false,
  activeColorGate: null,
  pieceTypeMovedThisTurn: null,
  frozenPieceTypes: { white: null, black: null },
  comboWindowActive: false,
  cardsPlayedInComboCount: 0,
  backwardMoveRequired: false,
  reverseReactionStack: null,
};

function getLegalMoves(state: ChessGameState, from: Square): Square[] {
  return rawGetLegalMoves({ ...DEFAULT_CARD_STATE, ...state }, from);
}

function makeMove(state: ChessGameState, from: Square, to: Square, promo?: any): ChessGameState {
  const next = rawMakeMove({ ...DEFAULT_CARD_STATE, ...state }, from, to, promo);
  return endTurn(next);
}
import { Board, ChessGameState, Square } from './types';

// Helper to construct a custom empty board with a King of each color
function createEmptyBoard(): Board {
  return Array(8)
    .fill(null)
    .map(() => Array(8).fill(null));
}

describe('CheckUno Chess Engine Core', () => {
  describe('Initial Board Setup', () => {
    it('should initialize the board coordinates properly', () => {
      const state = createInitialGameState();
      expect(state.board.length).toBe(8);
      expect(state.board[0].length).toBe(8);

      // Verify bottom-left corner is White Rook, top-right is Black Rook
      expect(state.board[0][0]?.type).toBe('rook');
      expect(state.board[0][0]?.color).toBe('white');
      expect(state.board[7][7]?.type).toBe('rook');
      expect(state.board[7][7]?.color).toBe('black');

      // Verify turn is White
      expect(state.turn).toBe('white');
      expect(state.isCheck).toBe(false);
      expect(state.isCheckmate).toBe(false);
    });
  });

  describe('Pawn Moves & En Passant', () => {
    it('should allow double step from start rank but only single step after', () => {
      let state = createInitialGameState();
      const pawnStart: Square = { x: 4, y: 1 }; // e2

      // Check legal moves from e2 (should include e3 and e4)
      const moves = getLegalMoves(state, pawnStart);
      expect(moves).toContainEqual({ x: 4, y: 2 });
      expect(moves).toContainEqual({ x: 4, y: 3 });

      // Move pawn e2 to e4
      state = makeMove(state, pawnStart, { x: 4, y: 3 });
      expect(state.board[3][4]?.type).toBe('pawn');
      expect(state.board[1][4]).toBeNull();

      // Check next moves for e4 (should only be e5, turn is black though, so switch turn back to test)
      state.turn = 'white';
      const movesAfter = getLegalMoves(state, { x: 4, y: 3 });
      expect(movesAfter).toContainEqual({ x: 4, y: 4 });
      expect(movesAfter).not.toContainEqual({ x: 4, y: 5 }); // no double step
    });

    it('should handle en passant capture correctly', () => {
      let state = createInitialGameState();
      // White moves e2 -> e4
      state = makeMove(state, { x: 4, y: 1 }, { x: 4, y: 3 });
      // Black moves d7 -> d5
      state = makeMove(state, { x: 3, y: 6 }, { x: 3, y: 4 });
      // White moves e4 -> e5
      state = makeMove(state, { x: 4, y: 3 }, { x: 4, y: 4 });

      // Black double-steps f7 -> f5 (creates en passant target at f6)
      state = makeMove(state, { x: 5, y: 6 }, { x: 5, y: 4 });
      expect(state.enPassantTarget).toEqual({ x: 5, y: 5 });

      // White captures en passant (e5 captures f5 via landing on f6)
      const whitePawn: Square = { x: 4, y: 4 };
      const epMoves = getLegalMoves(state, whitePawn);
      expect(epMoves).toContainEqual({ x: 5, y: 5 }); // f6 is legal

      state = makeMove(state, whitePawn, { x: 5, y: 5 });
      // Verify black pawn at f5 (x: 5, y: 4) is removed
      expect(state.board[4][5]).toBeNull();
      // Verify white pawn is at f6 (x: 5, y: 5)
      expect(state.board[5][5]?.type).toBe('pawn');
      expect(state.board[5][5]?.color).toBe('white');
    });
  });

  describe('Knight & Sliding Pieces', () => {
    it('should generate standard L-shapes for Knight and avoid landing on self', () => {
      const state = createInitialGameState();
      // White Knight at b1 (x: 1, y: 0)
      const knightSquare: Square = { x: 1, y: 0 };
      const moves = getLegalMoves(state, knightSquare);

      // Should be able to jump to a3 (0, 2) and c3 (2, 2)
      expect(moves).toContainEqual({ x: 0, y: 2 });
      expect(moves).toContainEqual({ x: 2, y: 2 });
      // Cannot land on own pawn at d2 (3, 1) or start square
      expect(moves).not.toContainEqual({ x: 3, y: 1 });
    });

    it('should block sliding pieces (Rook) by own and opponent pieces', () => {
      // Create custom board to isolate Rook
      const board = createEmptyBoard();
      // White King (required to avoid engine finding null king)
      board[0][4] = { id: 'w-king', type: 'king', color: 'white', hasMoved: false };
      // Black King
      board[7][4] = { id: 'b-king', type: 'king', color: 'black', hasMoved: false };
      // Rook at d4 (x:3, y:3)
      board[3][3] = { id: 'w-rook', type: 'rook', color: 'white', hasMoved: false };
      // Block same color at d6 (x:3, y:5)
      board[5][3] = { id: 'w-pawn', type: 'pawn', color: 'white', hasMoved: false };
      // Opponent piece at b4 (x:1, y:3)
      board[3][1] = { id: 'b-pawn', type: 'pawn', color: 'black', hasMoved: false };

      const state: ChessGameState = {
        ...DEFAULT_CARD_STATE,
        board,
        turn: 'white',
        enPassantTarget: null,
        isCheck: false,
        isCheckmate: false,
        isStalemate: false,
      };

      const rookMoves = getLegalMoves(state, { x: 3, y: 3 });

      // Can move along unoccupied path
      expect(rookMoves).toContainEqual({ x: 3, y: 4 }); // d5
      expect(rookMoves).not.toContainEqual({ x: 3, y: 6 }); // blocked by own pawn at d6
      expect(rookMoves).not.toContainEqual({ x: 3, y: 5 }); // landing on own pawn at d6 is illegal

      // Can capture opponent at b4 (1, 3)
      expect(rookMoves).toContainEqual({ x: 1, y: 3 });
      expect(rookMoves).not.toContainEqual({ x: 0, y: 3 }); // blocked by opponent at b4
    });
  });

  describe('Pins & Self-Checks', () => {
    it('should restrict moving pinned pieces', () => {
      const board = createEmptyBoard();
      // White King at e1
      board[0][4] = { id: 'w-king', type: 'king', color: 'white', hasMoved: false };
      // White Bishop at e2 (pinned)
      board[1][4] = { id: 'w-bishop', type: 'bishop', color: 'white', hasMoved: false };
      // Black Rook at e8 (pinning Bishop to King)
      board[7][4] = { id: 'b-rook', type: 'rook', color: 'black', hasMoved: false };
      // Black King at h8
      board[7][7] = { id: 'b-king', type: 'king', color: 'black', hasMoved: false };

      const state: ChessGameState = {
        ...DEFAULT_CARD_STATE,
        board,
        turn: 'white',
        enPassantTarget: null,
        isCheck: false,
        isCheckmate: false,
        isStalemate: false,
      };

      // Bishop cannot move diagonally (leaves King in check)
      const bishopMoves = getLegalMoves(state, { x: 4, y: 1 });
      expect(bishopMoves.length).toBe(0);
    });
  });

  describe('Castling Rules', () => {
    it('should allow castling under ideal conditions', () => {
      const board = createEmptyBoard();
      // White King at e1
      board[0][4] = { id: 'w-king', type: 'king', color: 'white', hasMoved: false };
      // White Rooks at a1 and h1
      board[0][0] = { id: 'w-rook-q', type: 'rook', color: 'white', hasMoved: false };
      board[0][7] = { id: 'w-rook-k', type: 'rook', color: 'white', hasMoved: false };
      // Black King at h8
      board[7][7] = { id: 'b-king', type: 'king', color: 'black', hasMoved: false };

      const state: ChessGameState = {
        ...DEFAULT_CARD_STATE,
        board,
        turn: 'white',
        enPassantTarget: null,
        isCheck: false,
        isCheckmate: false,
        isStalemate: false,
      };

      const kingMoves = getLegalMoves(state, { x: 4, y: 0 });
      expect(kingMoves).toContainEqual({ x: 6, y: 0 }); // King-side castling
      expect(kingMoves).toContainEqual({ x: 2, y: 0 }); // Queen-side castling
    });

    it('should block castling if squares are attacked', () => {
      const board = createEmptyBoard();
      board[0][4] = { id: 'w-king', type: 'king', color: 'white', hasMoved: false };
      board[0][7] = { id: 'w-rook-k', type: 'rook', color: 'white', hasMoved: false };
      // Black Rook at f8 (x: 5, y: 7) attacking f1 (x: 5, y: 0) which King crosses
      board[7][5] = { id: 'b-rook', type: 'rook', color: 'black', hasMoved: false };
      board[7][7] = { id: 'b-king', type: 'king', color: 'black', hasMoved: false };

      const state: ChessGameState = {
        ...DEFAULT_CARD_STATE,
        board,
        turn: 'white',
        enPassantTarget: null,
        isCheck: false,
        isCheckmate: false,
        isStalemate: false,
      };

      const kingMoves = getLegalMoves(state, { x: 4, y: 0 });
      expect(kingMoves).not.toContainEqual({ x: 6, y: 0 }); // blocked because f1 is attacked
    });
  });

  describe('Checkmate & Stalemate', () => {
    it('should detect Scholar Mate checkmate', () => {
      let state = createInitialGameState();
      // e2-e4
      state = makeMove(state, { x: 4, y: 1 }, { x: 4, y: 3 });
      // e7-e5
      state = makeMove(state, { x: 4, y: 6 }, { x: 4, y: 4 });
      // Bc4
      state = makeMove(state, { x: 5, y: 0 }, { x: 2, y: 3 });
      // Nc6
      state = makeMove(state, { x: 1, y: 7 }, { x: 2, y: 5 });
      // Qh5
      state = makeMove(state, { x: 3, y: 0 }, { x: 7, y: 4 });
      // Nf6
      state = makeMove(state, { x: 6, y: 7 }, { x: 5, y: 5 });

      // White Qxf7# (x: 5, y: 6)
      state = makeMove(state, { x: 7, y: 4 }, { x: 5, y: 6 });

      expect(state.isCheck).toBe(true);
      expect(state.isCheckmate).toBe(true);
      expect(state.isStalemate).toBe(false);
    });

    it('should detect Stalemate', () => {
      const board = createEmptyBoard();
      // White King at a1
      board[0][0] = { id: 'w-king', type: 'king', color: 'white', hasMoved: true };
      // Black Queen at c2
      board[1][2] = { id: 'b-queen', type: 'queen', color: 'black', hasMoved: true };
      // Black King at h8
      board[7][7] = { id: 'b-king', type: 'king', color: 'black', hasMoved: true };

      const state: ChessGameState = {
        ...DEFAULT_CARD_STATE,
        board,
        turn: 'white',
        enPassantTarget: null,
        isCheck: false,
        isCheckmate: false,
        isStalemate: false,
      };

      // Test check status
      expect(isKingInCheck(board, 'white')).toBe(false);

      // Check moves for White King (should have none)
      const kingMoves = getLegalMoves(state, { x: 0, y: 0 });
      expect(kingMoves.length).toBe(0);

      // Trigger a dummy move update (e.g. make move manually to force mate evaluation)
      // Actually we just run makeMove on a state where turn shifts and evaluates
      // Let's create an evaluation step: makeMove evaluates at the end of the step.
      // So if Black moves Queen to c2, this should result in a stalemate. Let's verify that.
      const prevBoard = createEmptyBoard();
      prevBoard[0][0] = { id: 'w-king', type: 'king', color: 'white', hasMoved: true };
      prevBoard[2][2] = { id: 'b-queen', type: 'queen', color: 'black', hasMoved: false }; // c3
      prevBoard[7][7] = { id: 'b-king', type: 'king', color: 'black', hasMoved: true };

      const prevState: ChessGameState = {
        ...DEFAULT_CARD_STATE,
        board: prevBoard,
        turn: 'black',
        enPassantTarget: null,
        isCheck: false,
        isCheckmate: false,
        isStalemate: false,
      };

      const finalState = makeMove(prevState, { x: 2, y: 2 }, { x: 2, y: 1 }); // c3 -> c2
      expect(finalState.isCheck).toBe(false);
      expect(finalState.isStalemate).toBe(true);
    });
  });
});
