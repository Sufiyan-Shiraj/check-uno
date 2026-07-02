# CheckUno — Project Module Breakdown & Architecture

This document outlines the architectural breakdown, complexity assessment, and step-by-step creation roadmap for **CheckUno**. It defines the component responsibilities, state synchronization model, and development milestones.

---

## 1. Architectural Overview

CheckUno uses a **Next.js** frontend with **React Three Fiber (R3F)** for the 3D board and **Tailwind CSS** for the 2D overlays, backed by a **Zustand** state store. The backend is an authoritative **Node.js + Express + Socket.io** server.

```mermaid
graph TD
    subgraph Client [Client - Next.js / React]
        Store[Zustand Game Store]
        Canvas3D[R3F Canvas: Board & Pieces]
        DOM2D[Tailwind 2D UI: Hand, Meters, Inventory]
        SocketClient[Socket.io Client]
    end

    subgraph Server [Server - Node.js + Express]
        SocketServer[Socket.io Server]
        RoomMgr[Room & Matchmaking Manager]
        AuthEngine[Authoritative Chess & Card Engine]
        DB[Database / Persistence Placeholder]
    end

    Canvas3D <-->|Actions / State Sync| Store
    DOM2D <-->|Actions / State Sync| Store
    Store <-->|Local State / State Actions| SocketClient
    SocketClient <-->|WebSockets| SocketServer
    SocketServer <--> RoomMgr
    SocketServer <--> AuthEngine
    RoomMgr <--> DB
```

---

## 2. Module Breakdowns & Complexity

Below is the modular breakdown of the application. Each module has been analyzed for implementation complexity, key dependencies, and technical risk.

| Module | Core Responsibility | Complexity | Key Technical Risks |
|---|---|---|---|
| **M1: Chess Core Engine** | Board representation (FEN/JSON), full move validation (including check, checkmate, stalemate, castling, en passant, promotion). | **High** | Edge cases in checkmate/stalemate detection; rolling back moves for pathfinding validation; performance of move generation. |
| **M2: Card System Core** | Deck, discard pile, hand states. Turn cycle logic (draw $\rightarrow$ play $\rightarrow$ move $\rightarrow$ play). Color gating rules. | **Medium** | Handling the Combo Window (3-card sequence chain) and complex timing on **Reverse** reactions. |
| **M3: Game State Manager (Zustand)** | Unifying Chess Engine state and Card System state. Handles single-player/local-play state transitions. | **Medium** | Keeping R3F (3D render loop) and DOM UI synchronised without introducing lag or double-triggering events. |
| **M4: 3D Visualization Layer (R3F)** | Board, tiles, piece models, movement animations, capturing animations, active walls/effects. | **High** | Isometric click-detection (raycasting alignment on angled grids); loading and caching custom GLTF models. |
| **M5: Ability Engine** | Color meter progress, arming states, and piece ability executions (King Revival, Queen Phase, Rook Cross Wall, Knight Pinball, Bishop Phantom Strike, Pawn Bullet Rush). | **High** | Chess validation integration (e.g., Queen phase pathing, Knight pinball L-jumps, Pawn shoves altering board state). |
| **M6: Item & Spawn System** | Item generation on random tiles every 2 turns, inventory management (8 slots with 1/2/3 slot weights), active item effects. | **Medium** | Complex item interactions (e.g., Earthquake relocating all pawns, Mirror flipping board halves). |
| **M7: Authoritative Server & Networking** | Matchmaking rooms, turn timer, server-side movement/card validation, Socket.io sync protocol. | **High** | Network latency handling; state reconciliation; preventing client-side cheats. |
| **M8: Progression & Gacha (Casual)** | Account levels, XP calculation, gacha roll simulations, cosmetic unlocks (piece skins, boards), item level upgrades. | **Low** | Balancing gacha drop rates; database schema layout for user collections. |

---

## 3. Detailed Module Analysis

### M1: Chess Core Engine (Complexity: 10/10)
Instead of relying on a third-party library like `chess.js` which cannot easily adapt to custom boards, piece-phasing, or board-flipping, we will build a custom lightweight Chess logic module.
* **State Shape:** 2D array representation of the $8 \times 8$ grid storing piece types, colors, and specific flags (e.g., `hasMoved` for castling, `doubleStepped` for en passant).
* **Validation Pipeline:**
  1. Generate pseudo-legal moves for a selected piece.
  2. Filter out moves that leave the friendly King in check.
  3. Detect Check, Checkmate, and Stalemate after every turn.

### M2: Card System Core (Complexity: 6/10)
* **Gating Controller:** Compares the selected card's color against the piece type that is moved.
* **Reaction Stack:** A custom resolution queue to handle **Reverse** plays. If Player A plays a negative card, the system pauses for a brief "Reaction Window" ($\approx 2$-$3$ seconds) to allow Player B to play a Reverse card.
* **Combo Tracker:** Monitored as a state flag. True upon any capture, resetting to false at the end of the turn.

### M4: 3D Visualization Layer (Complexity: 8/10)
* **Raycaster Mapping:** Translates mouse click coordinates on the 3D grid back to `(x, y)` coordinates.
* **Model Loader:** Standardised template meshes for Chess pieces. Uses `@react-three/drei`'s `useGLTF` hook.
* **Interpolation Engine:** Smoothly transitions pieces from `(x1, y1)` to `(x2, y2)` using lerp vectors inside the R3F frame loop or GSAP animation library.

### M5: Ability Engine (Complexity: 9/10)
This acts as a modifier layer over the Chess Core.
* **King Revival:** Modifies the checkmate check function. If a mate is detected and King has `Revival = armed`, intercept, consume the arm state, and trigger a survival animation.
* **Queen Phase:** temporarily disables collision detection for pathing checks.
* **Rook Cross Wall:** Dynamically flags affected rows and columns as "impassable tiles" in the Chess Core's pathfinding logic.
* **Knight Pinball:** Recursively checks L-shape paths to locate valid landing chains.
* **Bishop Phantom Strike:** Removes the piece from the board representation and registers a landing coordinate queue.
* **Pawn Bullet Rush:** A multi-tile push translation algorithm that resolves cascades (pushing pieces backward/sideways, handling capture conditions).

---

## 4. Recommended Order of Creation (Roadmap)

To ensure high code stability, we will follow a bottom-up integration approach. Standalone prototypes will be built first, tested in isolation, and then merged into a unified project.

```mermaid
gantt
    title CheckUno Creation Roadmap
    dateFormat  YYYY-MM-DD
    section Phase 1: Standalone Chess
    Custom Chess Core (M1)           :active, p1_1, 2026-07-01, 14d
    Interactive 3D Board (M4)        :p1_2, after p1_1, 10d
    section Phase 2: Standalone Cards
    Card Engine & Color Gating (M2)  :p2_1, after p1_2, 7d
    2D HUD Overlay (M3)              :p2_2, after p2_1, 5d
    section Phase 3: Combined Game
    Unified State & Turn Cycle       :p3_1, after p2_2, 14d
    Ability Engine Integration (M5)  :p3_2, after p3_1, 14d
    Item & Board Spawns (M6)         :p3_3, after p3_2, 10d
    section Phase 4: Networking
    Express + Socket.io Server (M7)  :p4_1, after p3_3, 14d
    State Sync & Turn Timers         :p4_2, after p4_1, 7d
    section Phase 5: Polish & Gacha
    Progression & Gacha Core (M8)    :p5_1, after p4_2, 7d
    Visual Theme (Inscryption Style) :p5_2, after p5_1, 10d
```

### Phase 1: Standalone Chess (Local Only)
* **Goal:** A working chess game on a 3D board with full validation.
* **Sub-Tasks:**
  1. Build a pure typescript chess rules engine (independent of UI).
  2. Implement unit tests for complex rules (castling, en passant, checkmate).
  3. Create the 3D board in React Three Fiber with custom box meshes as chess pieces.
  4. Integrate board raycasting for click/move inputs.

### Phase 2: Standalone Cards (Local Only)
* **Goal:** A card-game engine operating with a dummy board interface.
* **Sub-Tasks:**
  1. Build the deck composition (76 numbers, action cards, wild cards).
  2. Build the Hand controller (drawing, discarding, card counting).
  3. Build the 2D UI for the cards (card layout at the bottom of screen).
  4. Write the Reverse reaction timing stack.

### Phase 3: Unified Combined Game (Local Only)
* **Goal:** The complete game loop working locally against a hotseat opponent or local bot, featuring abilities and items.
* **Sub-Tasks:**
  1. Merge card play rules into the chess movement loop (Color Gating).
  2. Implement color progress meters and slot arming rules.
  3. Implement individual piece abilities (M5).
  4. Implement items spawning and inventory slot mechanics (M6).

### Phase 4: Multiplayer Networking
* **Goal:** Real-time online gameplay between two players.
* **Sub-Tasks:**
  1. Build the Node.js Socket.io server.
  2. Implement room creation and room joining mechanics.
  3. Move game state verification from local clients to the server (authoritative logic).
  4. Implement reconnect/disconnect handling and match timers.

### Phase 5: Gacha, Progression & Aesthetics
* **Goal:** Polish, aesthetics, progression loops, and reward systems.
* **Sub-Tasks:**
  1. Design the "Inscryption / Dark Cabin" visuals (near-black tones, candlelit environment shaders).
  2. Implement XP tracking based on skill expressions.
  3. Build the Gacha rolling UI and local collection persistence.
  4. Lock Ranked mode until level 5 and configure level-1-only item leveling rules.
