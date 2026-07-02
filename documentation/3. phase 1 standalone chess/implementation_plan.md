# Implementation Plan — Phase 1: Standalone Chess (Local Only)

## Goal
Establish the foundational infrastructure for the game. This phase focuses entirely on creating a fully functional, local-only 3D chess board with standard move validation. It acts as the base upon which the Uno card mechanics and multiplayer will later be built.

## User Review Required
> [!NOTE]
> This is a **retrospective plan** for Phase 1 since the code is already implemented in the workspace. Please review it to ensure it accurately reflects what we built for Phase 1. Once you approve, I will save this document (and its corresponding task list) directly into `g:\check-uno\documentation\0. phase 1 standalone chess\` to comply with your documentation rules.

## Proposed Changes

### 1. State Management (Zustand)
#### [NEW] src/lib/store.ts
- Create a Zustand store to manage the game state.
- Define the board state (8x8 grid or array of pieces).
- Track the current turn (White vs. Black).
- Manage selected pieces and valid move highlights.

### 2. Chess Logic & Validation
#### [NEW] src/lib/chess/logic.ts
- Implement core chess validation rules.
- Piece-specific movement logic (Pawn, Knight, Bishop, Rook, Queen, King).
- Collision detection (cannot move through other pieces unless Knight).
- Move execution logic (updating board state).

### 3. 3D Game Environment (React Three Fiber)
#### [NEW] src/components/game/GameCanvas.tsx
- Setup the main R3F `<Canvas>`.
- Add basic scene lighting (ambient, directional).
- Set up `<OrbitControls>` for camera manipulation.

#### [NEW] src/components/game/Board3D.tsx
- Render the 8x8 checkered board.
- Handle click events on tiles for moving pieces.

#### [NEW] src/components/game/Piece3D.tsx
- Abstract component to render 3D meshes for chess pieces based on type and color.
- Add hover and selection highlights (e.g., glowing edges or vertical bounce).
- Handle click events on pieces for selection.

## Verification Plan
### Automated Tests
- N/A for this phase.

### Manual Verification
- Run `npm run dev`.
- Verify the board renders correctly in 3D.
- Ensure all pieces move according to standard chess rules.
- Confirm turn order strictly alternates between White and Black.
