import { describe, it, expect } from 'vitest';
import { createInitialDeck, canPlayCard, getPieceColorGate } from './cardEngine';
import { createInitialGameState, getLegalMoves, makeMove, endTurn } from './engine';
import { Card, CardColor, CardValue, ChessGameState, Square } from './types';

describe('CheckUno Card System Engine', () => {
  it('should initialize a standard deck with correct card counts', () => {
    const deck = createInitialDeck();
    // 72 number cards (2 * 9 numbers * 4 colors)
    // 8 Reverses (2 * 4 colors)
    // 8 Draw Twos (2 * 4 colors)
    // 2 Skips
    // 4 Wilds
    // 4 Wild Draw Fours
    // 2 Wild Shuffles
    // Total = 72 + 8 + 8 + 2 + 4 + 4 + 2 = 100 cards
    expect(deck.length).toBe(100);

    const skips = deck.filter((c) => c.value === 'skip');
    expect(skips.length).toBe(2);

    const reverses = deck.filter((c) => c.value === 'reverse');
    expect(reverses.length).toBe(8);
  });

  describe('Card Play Gating Rules', () => {
    it('should validate playing a card before a chess move restricts the move color', () => {
      const state = createInitialGameState();
      
      // Select a card (e.g. a Red Card representing Rooks color gate)
      const redCard: Card = { id: 'test-red', color: 'red', value: 5 };
      state.hands.white.push(redCard);

      // Check that white can play this card before moving
      const playable = canPlayCard(state, redCard, 'white');
      expect(playable).toBe(true);

      // Simulate playing the red card before moving
      state.cardPlayedThisTurn = true;
      state.activeColorGate = 'red';

      // Verify that White cannot move a pawn (Green) now
      const pawnStart: Square = { x: 4, y: 1 }; // e2 pawn
      const pawnMoves = getLegalMoves(state, pawnStart);
      expect(pawnMoves.length).toBe(0); // blocked by gate!

      // Verify that White CAN move a rook (Red)
      const rookStart: Square = { x: 0, y: 0 }; // a1 rook
      // Temporarily clear spaces so rook has moves
      state.board[1][0] = null; // remove pawn in front of rook
      const rookMoves = getLegalMoves(state, rookStart);
      expect(rookMoves.length).toBeGreaterThan(0); // Rook is legal!
    });

    it('should validate that moving a piece restricts card plays after the move', () => {
      let state = createInitialGameState();
      
      // Draw a Red card (Rook) and Blue card (Bishop) for White
      const redCard: Card = { id: 'test-red', color: 'red', value: 3 };
      const blueCard: Card = { id: 'test-blue', color: 'blue', value: 4 };
      state.hands.white.push(redCard, blueCard);

      // Move a Bishop (Blue)
      // First clear space for bishop
      state.board[1][3] = null; // d2 pawn
      state = makeMove(state, { x: 2, y: 0 }, { x: 5, y: 3 }); // Bishop from c1 -> f4

      // Bishop (Blue) has moved!
      expect(state.chessMovedThisTurn).toBe(true);
      expect(state.pieceTypeMovedThisTurn).toBe('bishop');

      // White should NOT be able to play a Red card now
      expect(canPlayCard(state, redCard, 'white')).toBe(false);

      // White should BE able to play a Blue card
      expect(canPlayCard(state, blueCard, 'white')).toBe(true);
    });
  });

  describe('Special Card Actions & Transitions', () => {
    it('should resolve Draw Two (+2) backward movement constraints properly', () => {
      let state = createInitialGameState();

      // Simulate B suffering from Draw Two (backwardMoveRequired = true)
      state.backwardMoveRequired = true;
      
      // Move turn to Black (to test Black's move constraints)
      state.turn = 'black';

      // Black Pawn at e7 (x: 4, y: 6). Normal moves are e6 (y = 5) and e5 (y = 4) - going forward.
      // Moving backward means dy > 0 (toward y = 7 / black back rank)
      // Since it's a pawn, it can't move backward, so its moves should be empty
      const pawnStart: Square = { x: 4, y: 6 };
      const pawnMoves = getLegalMoves(state, pawnStart);
      expect(pawnMoves.length).toBe(0);

      // Black Knight at g8 (x: 6, y: 7)
      // Move black pawn at f7 to clear space
      state.board[6][5] = null; 
      // Knight at f6 can jump backward to h6 (dy > 0 is backward for Black)
      // Let's verify black knight moves filter correctly
      const knightStart: Square = { x: 6, y: 7 }; // g8 knight
      // Legal moves should only include jumps where target y > 7 (impossible since 7 is max rank)
      // Or jump to f6 (y = 5) which is dy = -2 (forward), so f6 should be blocked!
      const knightMoves = getLegalMoves(state, knightStart);
      expect(knightMoves).not.toContainEqual({ x: 5, y: 5 }); // forward blocked!
    });

    it('should clear enPassant and gates, and toggle turns when ending turn', () => {
      let state = createInitialGameState();
      state.cardPlayedThisTurn = true;
      state.chessMovedThisTurn = true;
      state.activeColorGate = 'red';
      state.pieceTypeMovedThisTurn = 'rook';

      state = endTurn(state);

      expect(state.turn).toBe('black');
      expect(state.cardPlayedThisTurn).toBe(false);
      expect(state.chessMovedThisTurn).toBe(false);
      expect(state.activeColorGate).toBeNull();
      expect(state.pieceTypeMovedThisTurn).toBeNull();
      // Black draws 1 card automatically, hand goes from 5 to 6
      expect(state.hands.black.length).toBe(6);
    });
  });
});
