# Implementation Plan — Phase 2: Card System Core & 2D HUD

Build the card deck engine, hand controller, turn cycle gating, and 2D overlay HUD for **CheckUno**. Integrate these mechanics directly into our Zustand store, allowing players to play cards and move pieces interactively in local hotseat play.

## User Review Required

> [!IMPORTANT]
> * **Turn Gating Actions:** 
>   * Play card *before* moving $\rightarrow$ restricts chess moves to pieces of that card's color.
>   * Play card *after* moving $\rightarrow$ card color must match the piece type moved.
> * **Reaction Stack (Reverse):** Playing a card prompts a 3-second "Reaction Window" for the opponent to play a Reverse card.
> * **Visual 2D HUD:** Cards will render at the bottom of the screen with stylized colors (muted red/blue/yellow/green cards with wood/parchment backing).

---

## Proposed Changes

### Types & Models

#### [MODIFY] [types.ts](file:///g:/check-uno/src/lib/chess/types.ts)
Append card structures to type definitions:
* `CardColor`: `'red' | 'blue' | 'yellow' | 'green' | 'wild'`
* `CardValue`: `1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 'skip' | 'reverse' | 'draw_two' | 'wild' | 'wild_draw_four' | 'wild_shuffle_hands'`
* `Card` interface: `{ id: string, color: CardColor, value: CardValue }`
* Add fields to `ChessGameState`:
  * `deck`: `Card[]`
  * `discardPile`: `Card[]`
  * `hands`: `{ white: Card[], black: Card[] }`
  * `cardPlayedThisTurn`: `boolean`
  * `chessMovedThisTurn`: `boolean`
  * `activeColorGate`: `CardColor | null` (if card played first)
  * `pieceTypeMovedThisTurn`: `PieceType | null` (if chess moved first)
  * `frozenPieceTypes`: `{ white: PieceType | null, black: PieceType | null }` (effects of Wilds)
  * `reverseReactionStack`: `{ activeCard: Card, targetPlayer: PieceColor, timeLeft: number } | null`

### Card Engine & Zustand Store Integration

#### [NEW] [cardEngine.ts](file:///g:/check-uno/src/lib/chess/cardEngine.ts)
Contains utility functions:
* `createInitialDeck()`: Constructs standard deck composition.
* `shuffle(deck: Card[])`: Standard Fisher-Yates shuffle.
* `canPlayCard(gameState: ChessGameState, card: Card, player: PieceColor): boolean`: Verifies color gating, turn phases, and frozen piece restrictions.

#### [MODIFY] [gameStore.ts](file:///g:/check-uno/src/lib/store/gameStore.ts)
Wire card actions:
* `drawCard(player: PieceColor)`: Draws 1 card from deck (shuffling discard if empty). Max hand limit = 7.
* `playCard(cardId: string, chosenColor?: CardColor)`:
  * Transitions to reaction window if card is Skip, Draw Two, or Wild Draw Four.
  * Dispatches card effects immediately for non-action cards.
  * Fills color meters (placeholder trigger for Phase 3).
* `triggerReverseReaction()`: Simulates opponent playing a Reverse card to bounce/steal.
* `tickReactionTimer()`: Reduces the active 3-second timer.
* Integrates color gates in move validation (`getLegalMoves` matches `activeColorGate`).

### 2D HUD overlays

#### [NEW] [CardHand.tsx](file:///g:/check-uno/src/components/ui/CardHand.tsx)
Renders the active player's hand at the bottom of the viewport:
* Poker-style fan layout overlaying the 3D Canvas.
* Highlight glow on cards playable under current turn gating.
* "UNO" button indicator appearing when down to 1 card.

#### [NEW] [ReactionOverlay.tsx](file:///g:/check-uno/src/components/ui/ReactionOverlay.tsx)
Renders a centered overlay warning during a reaction window:
* Displays: "Opponent played Skip! 3.0s to Reverse..."
* Enables the opponent to click their Reverse card to bounce the effect.

#### [MODIFY] [page.tsx](file:///g:/check-uno/src/app/page.tsx)
Integrates the `CardHand` and `ReactionOverlay` into the HUD layer.

---

## Verification Plan

### Automated Tests
* Add unit tests in `src/lib/chess/card.test.ts` verifying:
  * Turn gating: card plays before chess move constraint vs after chess move constraint.
  * Deck exhaustion and reshuffle.
  * Skip/Reverse turn-skipping logic.
  * Draw Two (+2) backward movement updates.

### Manual Verification
* Run the dev server and test:
  * Moving a Bishop, check that only Blue cards become playable.
  * Play a Red card, verify you can only select and move a Rook.
  * Play a Skip, observe the 3-second countdown and turn skipping behavior.
