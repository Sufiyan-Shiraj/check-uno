import { Board, Piece, PieceColor, PieceType, Square, ChessGameState, Card } from './types';
import { createInitialDeck, shuffleDeck, getPieceColorGate, CARD_COLOR_TO_PIECE_TYPES } from './cardEngine';

// Coordinates boundary check
export function isSquareOnBoard(x: number, y: number): boolean {
  return x >= 0 && x < 8 && y >= 0 && y < 8;
}

// Deep clone the board representation
export function cloneBoard(board: Board): Board {
  return board.map(row =>
    row.map(piece => (piece ? { ...piece } : null))
  );
}

// Helper to create starting board configuration
export function createInitialBoard(): Board {
  const board: Board = Array(8)
    .fill(null)
    .map(() => Array(8).fill(null));

  const backRowTypes: PieceType[] = [
    'rook',
    'knight',
    'bishop',
    'queen',
    'king',
    'bishop',
    'knight',
    'rook',
  ];

  // Set up back rows
  for (let x = 0; x < 8; x++) {
    // White pieces
    board[0][x] = {
      id: `w-${backRowTypes[x]}-${x}`,
      type: backRowTypes[x],
      color: 'white',
      hasMoved: false,
    };
    // White pawns
    board[1][x] = {
      id: `w-pawn-${x}`,
      type: 'pawn',
      color: 'white',
      hasMoved: false,
    };

    // Black pawns
    board[6][x] = {
      id: `b-pawn-${x}`,
      type: 'pawn',
      color: 'black',
      hasMoved: false,
    };
    // Black pieces
    board[7][x] = {
      id: `b-${backRowTypes[x]}-${x}`,
      type: backRowTypes[x],
      color: 'black',
      hasMoved: false,
    };
  }

  return board;
}

// Initialize complete game state
export function createInitialGameState(): ChessGameState {
  const initialDeck = createInitialDeck();
  const shuffled = shuffleDeck(initialDeck);

  // Draw 5 cards for White and 5 cards for Black at start
  const whiteHand = shuffled.slice(0, 5);
  const blackHand = shuffled.slice(5, 10);
  const deck = shuffled.slice(10);

  return {
    board: createInitialBoard(),
    turn: 'white',
    enPassantTarget: null,
    isCheck: false,
    isCheckmate: false,
    isStalemate: false,

    deck,
    discardPile: [],
    hands: {
      white: whiteHand,
      black: blackHand,
    },
    cardPlayedThisTurn: false,
    chessMovedThisTurn: false,
    activeColorGate: null,
    pieceTypeMovedThisTurn: null,
    frozenPieceTypes: {
      white: null,
      black: null,
    },
    comboWindowActive: false,
    cardsPlayedInComboCount: 0,
    backwardMoveRequired: false,
    reverseReactionStack: null,
  };
}

// Locate the King square for a given color
export function findKing(board: Board, color: PieceColor): Square | null {
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const piece = board[y][x];
      if (piece && piece.type === 'king' && piece.color === color) {
        return { x, y };
      }
    }
  }
  return null;
}

// Generate pseudo-legal moves (not checking for self-checks or castling)
export function getPseudoLegalMoves(
  board: Board,
  from: Square,
  enPassantTarget: Square | null = null
): Square[] {
  const piece = board[from.y][from.x];
  if (!piece) return [];

  const moves: Square[] = [];
  const { x, y } = from;
  const color = piece.color;
  const oppColor: PieceColor = color === 'white' ? 'black' : 'white';

  switch (piece.type) {
    case 'pawn': {
      const dir = color === 'white' ? 1 : -1;
      const startRank = color === 'white' ? 1 : 6;

      // 1 square forward
      const nextY = y + dir;
      if (isSquareOnBoard(x, nextY) && !board[nextY][x]) {
        moves.push({ x, y: nextY });

        // 2 squares forward from start rank
        const doubleY = y + 2 * dir;
        if (y === startRank && isSquareOnBoard(x, doubleY) && !board[doubleY][x]) {
          moves.push({ x, y: doubleY });
        }
      }

      // Diagonal captures
      const captureOffsets = [-1, 1];
      for (const dx of captureOffsets) {
        const targetX = x + dx;
        if (isSquareOnBoard(targetX, nextY)) {
          const targetPiece = board[nextY][targetX];
          if (targetPiece && targetPiece.color === oppColor) {
            moves.push({ x: targetX, y: nextY });
          } else if (
            enPassantTarget &&
            enPassantTarget.x === targetX &&
            enPassantTarget.y === nextY
          ) {
            moves.push({ x: targetX, y: nextY });
          }
        }
      }
      break;
    }

    case 'knight': {
      const knightOffsets = [
        { dx: 1, dy: 2 },
        { dx: 2, dy: 1 },
        { dx: 2, dy: -1 },
        { dx: 1, dy: -2 },
        { dx: -1, dy: -2 },
        { dx: -2, dy: -1 },
        { dx: -2, dy: 1 },
        { dx: -1, dy: 2 },
      ];

      for (const offset of knightOffsets) {
        const tx = x + offset.dx;
        const ty = y + offset.dy;
        if (isSquareOnBoard(tx, ty)) {
          const destPiece = board[ty][tx];
          if (!destPiece || destPiece.color === oppColor) {
            moves.push({ x: tx, y: ty });
          }
        }
      }
      break;
    }

    case 'bishop':
    case 'rook':
    case 'queen': {
      const directions: { dx: number; dy: number }[] = [];
      if (piece.type === 'bishop' || piece.type === 'queen') {
        directions.push(
          { dx: 1, dy: 1 },
          { dx: 1, dy: -1 },
          { dx: -1, dy: 1 },
          { dx: -1, dy: -1 }
        );
      }
      if (piece.type === 'rook' || piece.type === 'queen') {
        directions.push(
          { dx: 1, dy: 0 },
          { dx: -1, dy: 0 },
          { dx: 0, dy: 1 },
          { dx: 0, dy: -1 }
        );
      }

      for (const dir of directions) {
        let tx = x + dir.dx;
        let ty = y + dir.dy;
        while (isSquareOnBoard(tx, ty)) {
          const destPiece = board[ty][tx];
          if (!destPiece) {
            moves.push({ x: tx, y: ty });
          } else {
            if (destPiece.color === oppColor) {
              moves.push({ x: tx, y: ty });
            }
            break; // Blocked by piece
          }
          tx += dir.dx;
          ty += dir.dy;
        }
      }
      break;
    }

    case 'king': {
      const directions = [
        { dx: 1, dy: 1 },
        { dx: 1, dy: 0 },
        { dx: 1, dy: -1 },
        { dx: 0, dy: 1 },
        { dx: 0, dy: -1 },
        { dx: -1, dy: 1 },
        { dx: -1, dy: 0 },
        { dx: -1, dy: -1 },
      ];

      for (const dir of directions) {
        const tx = x + dir.dx;
        const ty = y + dir.dy;
        if (isSquareOnBoard(tx, ty)) {
          const destPiece = board[ty][tx];
          if (!destPiece || destPiece.color === oppColor) {
            moves.push({ x: tx, y: ty });
          }
        }
      }
      break;
    }
  }

  return moves;
}

// Check if a square is threatened by any piece of a given color
export function isSquareAttacked(board: Board, square: Square, attackerColor: PieceColor): boolean {
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const piece = board[y][x];
      if (piece && piece.color === attackerColor) {
        // Use pseudo-legal moves for checks, pass null for enPassant target since King can't be enPassant captured
        const moves = getPseudoLegalMoves(board, { x, y }, null);
        if (moves.some(m => m.x === square.x && m.y === square.y)) {
          return true;
        }
      }
    }
  }
  return false;
}

// Check if the King of a specific color is in check
export function isKingInCheck(board: Board, color: PieceColor): boolean {
  const kingPos = findKing(board, color);
  if (!kingPos) return false;
  const oppColor = color === 'white' ? 'black' : 'white';
  return isSquareAttacked(board, kingPos, oppColor);
}

// Generate fully validated legal moves (excluding self-checks, including castling)
export function getLegalMoves(gameState: ChessGameState, from: Square): Square[] {
  const { board, enPassantTarget, turn } = gameState;
  const piece = board[from.y][from.x];

  if (!piece || piece.color !== turn) return [];

  // Lock chess moves during an active card reaction window
  if (gameState.reverseReactionStack) return [];

  // Lock chess moves if the player has already moved this turn
  if (gameState.chessMovedThisTurn) return [];

  // Lock chess moves if the piece type is currently frozen by a Wild card
  if (gameState.frozenPieceTypes && gameState.frozenPieceTypes[turn] === piece.type) {
    return [];
  }

  // Enforce active card color gate restrictions
  if (gameState.activeColorGate) {
    const pieceGate = getPieceColorGate(piece.type);
    if (pieceGate !== gameState.activeColorGate) {
      return [];
    }
  }

  // 1. Get standard pseudo-legal moves
  let pseudoMoves = getPseudoLegalMoves(board, from, enPassantTarget);

  // Enforce backward movement restriction if required
  if (gameState.backwardMoveRequired) {
    pseudoMoves = pseudoMoves.filter(to => {
      const dy = to.y - from.y;
      // White moves backward if dy < 0 (toward rank 1 / y = 0)
      // Black moves backward if dy > 0 (toward rank 8 / y = 7)
      return turn === 'white' ? dy < 0 : dy > 0;
    });
  }

  // 2. Filter moves that result in placing/leaving own King in check
  const legalMoves = pseudoMoves.filter(to => {
    const tempBoard = cloneBoard(board);
    // Simulate standard movement (en passant handled as special below)
    const isEp = piece.type === 'pawn' && enPassantTarget && to.x === enPassantTarget.x && to.y === enPassantTarget.y;

    tempBoard[to.y][to.x] = tempBoard[from.y][from.x];
    tempBoard[from.y][from.x] = null;

    if (isEp) {
      // Clear captured en passant pawn
      const captureY = turn === 'white' ? to.y - 1 : to.y + 1;
      tempBoard[captureY][to.x] = null;
    }

    return !isKingInCheck(tempBoard, turn);
  });

  // 3. Add Castling if piece is King
  if (piece.type === 'king' && !piece.hasMoved && !gameState.isCheck) {
    const y = turn === 'white' ? 0 : 7;
    const oppColor = turn === 'white' ? 'black' : 'white';

    // King-side Castling
    const kingRook = board[y][7];
    if (
      kingRook &&
      kingRook.type === 'rook' &&
      kingRook.color === turn &&
      !kingRook.hasMoved &&
      !board[y][5] &&
      !board[y][6]
    ) {
      // Must check that squares crossed are not under attack
      if (
        !isSquareAttacked(board, { x: 5, y }, oppColor) &&
        !isSquareAttacked(board, { x: 6, y }, oppColor)
      ) {
        legalMoves.push({ x: 6, y });
      }
    }

    // Queen-side Castling
    const queenRook = board[y][0];
    if (
      queenRook &&
      queenRook.type === 'rook' &&
      queenRook.color === turn &&
      !queenRook.hasMoved &&
      !board[y][1] &&
      !board[y][2] &&
      !board[y][3]
    ) {
      if (
        !isSquareAttacked(board, { x: 3, y }, oppColor) &&
        !isSquareAttacked(board, { x: 2, y }, oppColor)
      ) {
        legalMoves.push({ x: 2, y });
      }
    }
  }

  return legalMoves;
}

// Executes a move on the board and updates the full game state
export function makeMove(
  gameState: ChessGameState,
  from: Square,
  to: Square,
  promotionChoice: PieceType = 'queen'
): ChessGameState {
  const board = cloneBoard(gameState.board);
  const piece = board[from.y][from.x];

  if (!piece) {
    throw new Error(`No piece exists at (${from.x}, ${from.y})`);
  }

  const turn = gameState.turn;
  const oppColor = turn === 'white' ? 'black' : 'white';

  let nextEnPassantTarget: Square | null = null;

  // Track Special Move Flags
  const isPawn = piece.type === 'pawn';
  const isKing = piece.type === 'king';

  // 1. Resolve En Passant Capture
  if (isPawn && gameState.enPassantTarget && to.x === gameState.enPassantTarget.x && to.y === gameState.enPassantTarget.y) {
    const captureY = turn === 'white' ? to.y - 1 : to.y + 1;
    board[captureY][to.x] = null;
  }

  // 2. Resolve Castling (move the rook alongside the king)
  if (isKing && Math.abs(to.x - from.x) === 2) {
    const y = turn === 'white' ? 0 : 7;
    const isKingSide = to.x === 6;
    if (isKingSide) {
      const rook = board[y][7];
      if (rook) {
        board[y][5] = { ...rook, hasMoved: true };
        board[y][7] = null;
      }
    } else {
      const rook = board[y][0];
      if (rook) {
        board[y][3] = { ...rook, hasMoved: true };
        board[y][0] = null;
      }
    }
  }

  // 3. Move the piece
  const movedPiece: Piece = {
    ...piece,
    hasMoved: true,
  };

  // 4. Resolve Pawn Promotion
  if (isPawn && (to.y === 0 || to.y === 7)) {
    movedPiece.type = promotionChoice;
  }

  board[to.y][to.x] = movedPiece;
  board[from.y][from.x] = null;

  // 5. Update En Passant Target for the next turn if double step occurred
  if (isPawn && Math.abs(to.y - from.y) === 2) {
    nextEnPassantTarget = {
      x: from.x,
      y: (from.y + to.y) / 2,
    };
  }

  // 6. Formulate board state post-move (keep turn as current player)
  const tempGameState: ChessGameState = {
    ...gameState,
    board,
    enPassantTarget: nextEnPassantTarget,
    chessMovedThisTurn: true,
    pieceTypeMovedThisTurn: piece.type,
  };

  // Check if a piece was captured (including en passant)
  const isEp = isPawn && gameState.enPassantTarget && to.x === gameState.enPassantTarget.x && to.y === gameState.enPassantTarget.y;
  const capturedPiece = isEp
    ? gameState.board[turn === 'white' ? to.y - 1 : to.y + 1][to.x]
    : gameState.board[to.y][to.x];

  if (capturedPiece !== null) {
    tempGameState.comboWindowActive = true;
    tempGameState.cardsPlayedInComboCount = gameState.cardsPlayedInComboCount; // preserve count
  }

  // Draw 3 cards immediately if Pawn Promotion occurs
  if (isPawn && (to.y === 0 || to.y === 7)) {
    const player = turn;
    const cardsToDraw: Card[] = [];
    let currentDeck = [...tempGameState.deck];
    let currentDiscard = [...tempGameState.discardPile];

    for (let i = 0; i < 3; i++) {
      if (currentDeck.length === 0 && currentDiscard.length > 0) {
        currentDeck = shuffleDeck(currentDiscard);
        currentDiscard = [];
      }
      if (currentDeck.length > 0) {
        cardsToDraw.push(currentDeck[0]);
        currentDeck = currentDeck.slice(1);
      }
    }

    const currentHand = tempGameState.hands[player];
    // Keep max hand size at 7
    // Keep max hand size at 7
    const newHand = [...currentHand, ...cardsToDraw].slice(0, 7);

    tempGameState.deck = currentDeck;
    tempGameState.discardPile = currentDiscard;
    tempGameState.hands = {
      ...tempGameState.hands,
      [player]: newHand,
    };
  }

  // Once the chess move is made, the backward move requirement is fulfilled
  tempGameState.backwardMoveRequired = false;

  // Calculate check status for the opponent (does not update active player check)
  tempGameState.isCheck = isKingInCheck(board, oppColor);

  return tempGameState;
}

// Check if a player has any legal moves that go backward
export function hasBackwardMoves(gameState: ChessGameState, color: PieceColor): boolean {
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const piece = gameState.board[y][x];
      if (piece && piece.color === color) {
        // Mock state checking for backward moves
        const tempState: ChessGameState = {
          ...gameState,
          turn: color,
          backwardMoveRequired: true,
          // temporarily disable check/mate logic to prevent infinite recursion
          reverseReactionStack: null,
          chessMovedThisTurn: false,
        };
        const moves = getLegalMoves(tempState, { x, y });
        if (moves.length > 0) return true;
      }
    }
  }
  return false;
}

// Alternates the turn, draws a card for the next player, and evaluates checks, mates, and stalemates
export function endTurn(gameState: ChessGameState): ChessGameState {
  const currentTurn = gameState.turn;
  const nextTurn = currentTurn === 'white' ? 'black' : 'white';

  // 1. Draw a card for the new active player
  let currentDeck = [...gameState.deck];
  let currentDiscard = [...gameState.discardPile];
  let drawnCard: Card | null = null;

  if (currentDeck.length === 0 && currentDiscard.length > 0) {
    currentDeck = shuffleDeck(currentDiscard);
    currentDiscard = [];
  }

  if (currentDeck.length > 0) {
    drawnCard = currentDeck[0];
    currentDeck = currentDeck.slice(1);
  }

  const nextHand = gameState.hands[nextTurn];
  const newHand = drawnCard && nextHand.length < 7 ? [...nextHand, drawnCard] : nextHand;

  // Verify if the next player actually has backward moves available.
  // If not, waive the constraint to prevent a softlock.
  let nextBackwardMoveRequired = gameState.backwardMoveRequired;
  if (nextBackwardMoveRequired) {
    const hasBack = hasBackwardMoves(gameState, nextTurn);
    if (!hasBack) {
      nextBackwardMoveRequired = false;
    }
  }

  // 2. Draft the new turn state
  const nextState: ChessGameState = {
    ...gameState,
    deck: currentDeck,
    discardPile: currentDiscard,
    hands: {
      ...gameState.hands,
      [nextTurn]: newHand,
    },
    turn: nextTurn,
    cardPlayedThisTurn: false,
    chessMovedThisTurn: false,
    activeColorGate: null,
    pieceTypeMovedThisTurn: null,
    comboWindowActive: false,
    cardsPlayedInComboCount: 0,
    backwardMoveRequired: nextBackwardMoveRequired,
    isCheck: isKingInCheck(gameState.board, nextTurn),
    isCheckmate: false,
    isStalemate: false,
    // Clear freeze effect on the player starting their turn
    frozenPieceTypes: {
      ...gameState.frozenPieceTypes,
      [nextTurn]: null,
    },
  };

  // 3. Checkmate / Stalemate assessment
  let hasLegalMoves = false;
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const p = nextState.board[y][x];
      if (p && p.color === nextTurn) {
        const moves = getLegalMoves(nextState, { x, y });
        if (moves.length > 0) {
          hasLegalMoves = true;
          break;
        }
      }
    }
    if (hasLegalMoves) break;
  }

  if (!hasLegalMoves) {
    if (nextState.isCheck) {
      nextState.isCheckmate = true;
    } else {
      nextState.isStalemate = true;
    }
  }

  return nextState;
}
