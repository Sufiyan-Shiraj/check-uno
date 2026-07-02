# CHECKUNO — Full Agent Brief
### Version 1.2 | Working Title | For Use with Antigravity AI Agent

---

## HOW TO USE THIS DOCUMENT

This is a complete game design brief for **CheckUno**, a hybrid Chess + card game. It covers every mechanic, system, rule, tech decision, aesthetic direction and open question. Use this as the single source of truth when building any part of this project. Do not invent mechanics — if something is not in this document, flag it as an open question rather than assuming.

---

## 1. CONCEPT & PHILOSOPHY

CheckUno is a hybrid strategy game combining Chess and a custom card system inspired by Uno into a single unified experience. It is not Chess with Uno cards stapled on. It is a new game where both systems are structurally interdependent.

**Win Condition:** Checkmate only. No secondary win condition. The chess board is the primary battlefield. Cards, items and abilities are weapons — not the war.

**Core Design Principles:**
- Every system must interact with every other system — nothing sits in isolation
- Piece selection is both a board decision AND a card decision (colour gating)
- Card chaos introduces uncertainty into chess's otherwise perfectly readable board
- Abilities reward committed, aggressive play — you cannot deactivate without spending
- Items are earned through board presence, not given freely
- Skill expression earns more XP than victory. Victory earns more than participation.

**Copyright Note:** Do not use the name "Uno" or Mattel's card designs in the final product. The mechanics are legal to use but the brand is not. CheckUno is a working title only. The card system should be referred to by an original in-universe name in the final product.

---

## 2. BASE LAYER — CHESS

- Standard 8×8 board, standard pieces, standard movement rules
- All standard chess rules apply (castling, en passant, pawn promotion) UNLESS explicitly modified by a card, item or ability
- Turn order: White → Black → White...
- Each player simultaneously manages: a card hand, an item inventory, and piece abilities
- A single turn consists of: draw a card → optional card play → chess move → optional card play → resolve board events → optional item use

---

## 3. CARD SYSTEM

### 3.1 The Hand
- Each player draws 1 card at the start of their turn
- Maximum hand size: **7 cards**
- One card may be played per turn — either **before** or **after** the chess move
- Exception: Combo Window allows up to 3 cards (see Section 3.6)
- **Card visibility:** Opponent can see the COUNT per colour but NOT the specific cards within each colour

### 3.2 Colour Gating

To play a card, the piece moved this turn must match the card's colour. This is the core integration mechanic between chess and cards.

| Colour | Piece Type | Notes |
|---|---|---|
| 🔴 Red | Rooks | |
| 🔵 Blue | Bishops | |
| 🟡 Yellow | Queen + King | Both share Yellow |
| 🟢 Green | Knights + Pawns | Both share Green |

**Design Intent:** Moving a Rook to play a Red Skip you have been holding for four turns is a genuine strategic sacrifice. Piece selection is no longer purely a board decision.

### 3.3 Card Effects

| Card | Effect |
|---|---|
| **Skip** | Opponent loses their next turn entirely. Only **2 copies** exist in the entire deck. |
| **Reverse** | Context-sensitive — see Section 3.4 |
| **Draw Two (+2)** | Opponent must move one piece **backward** (toward their own side) on their next turn AND draws 2 cards. Their choice which piece moves back. |
| **Wild** | Declare one piece type as **frozen** — that type cannot move next turn for either player. Cannot freeze the same type two turns in a row. |
| **Wild Draw Four (+4)** | Freeze a piece type AND opponent draws 4 cards. Can be challenged like standard Uno rules. |
| **Wild Shuffle Hands** | Both players shuffle their entire hands back into the deck and redraw 5 each. Catch-up mechanic. |
| **Number Cards (1–9)** | Sacrifice the draw effect — instead of drawing cards, the number card fills the **Ability Charge Meter** significantly. See Section 5. |

### 3.4 Contextual Reverse Rules

The Reverse card is a **reaction card** with context-sensitive effects. Same card, different meaning depending on timing.

| Situation | Effect |
|---|---|
| Played normally (no prior card this turn) | Opponent loses their next turn |
| Played in response to a **negative card** (Skip, Draw Two, Wild Draw Four, backward move) | Effect bounces back — opponent suffers what they tried to inflict on you |
| Played in response to a **positive card** (number meter charge, pawn promotion bonus, any advantage) | You steal the benefit for yourself instead |

> **CRITICAL TIMING RULE:** Reverse as a reaction must be played **immediately**, before the effect resolves. You cannot let a Draw Two land and then Reverse it after the fact.

### 3.5 Calling UNO

When a player is down to 1 card, they must declare **"UNO"** out loud (or via UI button). If the opponent catches them forgetting before their next draw, the forgetting player draws 4 cards as penalty.

### 3.6 Combo Window

> **Trigger:** When you **capture a piece**, you enter a Combo Window.

During a Combo Window:
- You may play up to **3 cards in sequence** that turn instead of 1
- All cards must still follow colour gating
- **Wild cards CANNOT be played in a Combo Window**
- Cards resolve in order they are played

---

## 4. BOARD EVENT RULES

These trigger automatically from chess events — they are not card plays.

### 4.1 The Capture Rule
When you capture a piece:
- You choose a **colour** from your opponent's hand
- They must discard one card of that colour — **their choice** which specific card
- You gain card advantage; they lose a resource
- This also triggers the **Combo Window** (Section 3.6)

### 4.2 The Check Tax
When you put the opponent in check:
- They must discard one card **before** they escape check
- **You choose the colour**; they choose the specific card within that colour
- This happens every time check is delivered, not just the first time

### 4.3 Pawn Promotion Bonus
When a pawn promotes:
- The player draws **3 cards immediately** instead of 1
- Racing pawns to promotion is a valid secondary strategy for card economy

---

## 5. ABILITY CHARGE SYSTEM

### 5.1 Overview
Each colour has a dedicated charge meter. Playing cards of a colour fills that colour's meter. When full, the player can **arm one ability** on a corresponding piece.

### 5.2 Colour Meter Map

| Colour | Powers |
|---|---|
| 🟡 Yellow | Queen ability + King ability |
| 🔴 Red | Both Rook abilities (shared meter) |
| 🟢 Green | Both Knight abilities + All Pawn abilities (shared meter) |
| 🔵 Blue | Both Bishop abilities (shared meter) |

### 5.3 Charge Values

| Card Type | Meter Fill | Notes |
|---|---|---|
| Number cards (1–9) | High (~30–40%) | Sacrifices the draw effect entirely |
| Action cards (Skip, Reverse, Draw Two) | Medium (~15–20%) | |
| Wild cards | Low (~10%) | Already powerful, low meter contribution |

> **Note:** Exact percentages are placeholders. Build meter fill as a **configurable parameter** — do not hardcode. Values require playtesting calibration.

### 5.4 Activation Rules
- When a meter fills, choose which piece of that colour type to **arm** the ability on
- **Cannot have two abilities of the same colour armed simultaneously** (e.g. cannot arm both Rooks at once)
- Once both abilities of a colour are used, that colour's cards no longer feed that meter
- A **selection screen** appears — player chooses a new colour to inherit those card plays going forward
- **CRITICAL: You cannot deactivate an armed ability without using it.** Committing is a strategic lock-in.

### 5.5 Active Ability Limit
Maximum **3 abilities active** at any time across all pieces. Arming a fourth requires using or losing one of the existing three first.

> **Design Intent:** Holding King's Revival armed blocks a slot that could power an offensive ability. Passive defence has an active cost.

---

## 6. PIECE ABILITIES

Each piece **type** has one unique ability. Each **individual piece** can use it **once per game**. Losing a piece means losing that ability use permanently — you are not just trading material, you are trading abilities.

---

### 6.1 KING — Revival

**Charge Method:** Every time the King moves, it gains 1 charge. Requires **3 King moves** to fully charge.

**Effect:** The next checkmate delivered against a fully charged King is **negated**. The King survives, the ability is consumed, and the game continues.

**Mind Game:** Opponent can deliberately deliver a fake checkmate to burn Revival, then deliver the real one. A charged King forces a two-step assassination plan from the opponent.

**Slot Consideration:** Arming Revival occupies one of 3 active slots. Holding it passively blocks a slot that could be used offensively. You cannot deactivate it without triggering it.

---

### 6.2 QUEEN — Phase

**Effect:** The Queen moves through any piece — friendly or enemy — and lands on any empty square along her path. **She cannot capture during a Phase move.**

**One use per Queen.**

**Balance:** Her path is uncounterable but the no-capture restriction means she cannot eliminate threats in the same move. Purely positional — but devastating positionally.

---

### 6.3 ROOK — Cross Wall

**Effect:**
- Rook becomes **immobile**
- The entire **row AND column** the Rook occupies becomes a wall
- Enemy pieces **cannot cross or enter** wall tiles
- Rook **can** be attacked and captured normally — it is NOT untargetable
- If the Rook is captured: wall disappears instantly, **capturing piece is frozen for 1 turn**
- Wall lasts **2 turns** naturally if Rook is left alone

**Check Penalty:** If the King is checked while the wall is active:
- Wall collapses instantly
- Opponent removes **3 cards of their choice** from your hand

**Balance:** Deploying the wall is a commitment. You freeze your Rook in place and make it a target. Opponent can sacrifice a piece to break the wall but pays one frozen turn to do so. Check penalty punishes misreading the board severely.

---

### 6.4 KNIGHT — Pinball

**Effect:**
- Activate instead of a normal move
- Knight chains standard **L-shape jumps** onto squares occupied by **enemy pieces** without capturing them
- Each landing must be a valid L-shape from the previous position
- Chain as many enemy pieces as desired
- Must land on an **empty square** to end the chain — that is the Knight's final position
- Simultaneously **threatens every square reachable** from its final position as phantom threats for that turn

**One use per Knight.**

**Balance:** Chain is constrained by L-shape logic throughout. Traversing the entire board requires a very specific arrangement of enemy pieces in L-shape relation to each other. Theoretically unlimited — practically limited by board geometry. In a crowded midgame, could cross the entire board unexpectedly.

---

### 6.5 BISHOP — Phantom Strike

**Effect:**
- Activate instead of moving
- Bishop becomes **invisible and intangible** — cannot be seen, targeted, or captured
- **Locked in place** for exactly **5 turns minimum** — cannot move or act during this time
- After 5 turns, Bishop can **teleport to any square matching its colour** on the board
- Can **capture any piece** on that square **except the King**
- **No expiry** after the 5-turn minimum — deploy whenever the moment is right

**One use per Bishop.**

**Balance:** 5 turns without a Bishop is crippling. Colour restriction (light vs dark squares) cuts available landing squares roughly in half. Opponent knows it is activated — just not when it will strike. The longer you wait for the perfect moment, the longer you play without a Bishop.

---

### 6.6 PAWN — Bullet Rush

**Effect:**
- Pawn dashes forward **3 squares** (4 squares if unused from starting position)
- Every piece in its path — **friendly or enemy** — gets shoved **sideways** (player chooses direction)
- If a shoved piece has no sideways space, it gets **pushed backward**
- If a pushed-back piece is still in the dash path, Pawn **captures it** and the **dash ends immediately** at that square

**One use per Pawn.**

**Combo Potential:** Shoving your own pieces mid-dash can reposition them into threatening squares, creating unexpected checks or attacks in the same turn as the dash.

**Balance:** Path is fully visible once activated — no surprise element. Opponent can deliberately place a piece to block the dash and stop it early. Shoving friendly pieces carries its own positional risk.

**Edge Case:** If a pushed piece would land on an occupied square on both sides, it is pushed backward. If backward is also blocked, it is captured by the Pawn and the dash ends.

---

## 7. ITEM SYSTEM

### 7.1 Item Slots
Each player has **8 item slots**. Items cost slots based on power tier — inspired by Hollow Knight's charm system.

| Tier | Slot Cost |
|---|---|
| Minor | 1 slot |
| Standard | 2 slots |
| Major | 3 slots |

A player can hold: 8 minor items, OR 2 major + 2 standard items, OR any valid combination within 8 slots.

### 7.2 Item Acquisition
- Items **spawn on the board** every 2 turns at a random square
- They remain for **2 turns** then disappear
- Spawn timing **alternates** — White gets first spawn advantage, Black gets second, etc.
- A piece captures an item by **moving onto its square**
- Using an item **immediately triggers the next item spawn** — aggressive item usage keeps the board dynamic

### 7.3 Using Items
- Using an item **frees its slots immediately**
- You can use an item on the same turn a new one spawns — free a slot, then capture the new item in the same turn
- **Cannot use two items in the same turn**
- Items give **no XP** — using items to farm levels would be counterintuitive since items require levels to unlock

### 7.4 Item List

| Item | Tier | Slots | Effect |
|---|---|---|---|
| **Nullify** | Minor | 1 | Cancel the last card played. No effect, no reaction, gone. |
| **Hijack** | Standard | 2 | Take control of one enemy **pawn** for one turn. You move it. Pawns only. |
| **Petrify** | Standard | 2 | One of your pieces becomes immovable but **uncapturable** for 2 turns. Use as a blocker. |
| **Copy** | Standard | 2 | Play whatever card your opponent just played, for yourself. **Cannot copy another Copy.** |
| **Glasscannon** | Standard | 2 | Discard your entire hand. Draw the same number **plus 3**. High risk, high reward. |
| **Phantom Move** | Major | 3 | Your last chess move never happened. Piece returns to previous square. Opponent loses the positional information gained. |
| **Earthquake** | Major | 3 | Randomly relocate **all pawns** on the board to different legal squares. Edge case: if a pawn would land on an occupied square, relocate again until a free square is found. |
| **Mirror** | Major | 3 | Flip **one half** of the board horizontally. Affects only pieces on that half. |
| **Promotion Bomb** | Major | 3 | Force one enemy pawn back to **rank 1**. Cannot target a pawn that has already promoted. |

### 7.5 Item Leveling (Casual Mode Only)
Items can be upgraded through the Gacha system. Higher levels increase effectiveness:

| Level | Example — Petrify | Example — Glasscannon |
|---|---|---|
| Level 1 (base) | Uncapturable for 2 turns | Draw hand size + 3 |
| Level 2 | Uncapturable for 3 turns | Draw hand size + 4 |
| Level 3 | Uncapturable for 4 turns | Draw hand size + 5 |

> **RANKED RESTRICTION:** Item level upgrades are **disabled in Ranked mode**. All players compete at Level 1 base stats. This prevents progression advantage in competitive play.

---

## 8. PROGRESSION & LEVELING

### 8.1 XP Philosophy
Skill expression earns more than victory. Victory earns more than participation. Item usage gives no XP.

### 8.2 XP Sources (High to Low Priority)

| Action | XP Tier | Notes |
|---|---|---|
| Combo Window executed | High | 3 cards played in one capture turn |
| Ability used successfully | High | Pinball chain, Phantom Strike capture, Revival triggered, etc. |
| Colour meter filled | Medium-High | Rewards card colour management |
| Ranked win | Medium | Less than skill expression |
| Check Tax triggered | Medium | Rewards aggressive chess play |
| Capture steal executed | Medium | Rewards board pressure |
| Casual win | Low | |
| Ranked loss | Low | |
| Casual loss | Very Low | Participation floor — never zero |

### 8.3 Achievements
Achievements grant both **XP** and small amounts of **Gacha Currency** (one-time per achievement).

Example achievements:
- First Pinball chain executed
- First Combo Window played
- First Phantom Strike capture
- First Reverse reaction successfully triggered
- First pawn promotion
- Survive a fake checkmate with Revival armed
- Fill all four colour meters in a single game
- Use Glasscannon and win the game
- Execute a Bullet Rush that repositions a friendly piece into check

---

## 9. RANK SYSTEM

### 9.1 Rank Unlock
**Ranked mode is locked until Level 5.** New players must reach Level 5 before accessing competitive play. This ensures baseline familiarity with all game systems.

### 9.2 Rank Tiers (Names Are Placeholders — Rename to Fit Final Theme)

| Tier | Rank Name | Notes |
|---|---|---|
| 1 | Bronze | Entry rank upon unlocking ranked |
| 2 | Silver | |
| 3 | Gold | |
| 4 | Platinum | |
| 5 | Diamond | |
| 6 | Master | Top tier |

> **Rename Note:** All rank names are placeholders. Final names should fit the Inscryption / dark cabin aesthetic. This is a future design task.

### 9.3 Ranked vs Casual — Gameplay Integrity (Option A)

| Mode | Item Levels | Piece Skins | Card Systems |
|---|---|---|---|
| Casual | Full unlocked kit, all levels apply | Yes | Full |
| Ranked | Base Level 1 only — no progression advantage | Yes (cosmetic) | Full |

Ranked is purely skill-based. Gacha progression matters in Casual, never in Ranked.

### 9.4 Rank Progression
Standard points-based ladder — win ranked matches to gain rank points, lose to lose points. Promotion and demotion thresholds between tiers.

> **Open Design:** A unique twist on rank progression that fits the game's personality is flagged for future design. The points ladder is a functional placeholder. Revisit during UI and narrative design phase.

---

## 10. GACHA & MONETISATION

### 10.1 Core Policy
**No microtransactions. No real money purchases. Ever.**

All gacha currency is earned through gameplay only. The grind is the game.

### 10.2 Gacha Currency Sources

| Source | Amount | Notes |
|---|---|---|
| Ranked win | Moderate | Primary source |
| Casual win | Small | Secondary source |
| Achievements | Small (one-time) | Rewards system engagement |
| Ranked loss | None | |
| Casual loss | None | |
| Leveling up | None | Levels do not give pulls |

### 10.3 What Gacha Unlocks

- **Piece skins** — custom 3D models per piece type (e.g. Sun Wukong Knight, wolf Knight, samurai Knight, cat Bishop, etc.)
- **Item level upgrades** — increases item effectiveness in Casual mode only
- **Board themes** — visual reskins of board and environment
- **Ability visual effects** — custom animations for ability activations
- **New item variants** — additional items beyond the base set

### 10.4 Gacha Pull Mechanic
Currency is earned and spent on pulls. Pulls are random within a loot table. No pity system defined yet — flagged as open design question.

---

## 11. VISUAL THEME & AESTHETIC

### 11.1 Primary Theme: Inscryption / Dark Cabin
Inspired by Inscryption (Daniel Mullins Games). Dark, atmospheric, slightly oppressive. The game exists inside a specific place — a cabin, a back room, somewhere that feels like the game is being played somewhere it shouldn't be.

**Palette:**
- Background: near-black (#0F0D0A)
- Primary text: aged parchment (#D4C9B0)
- Accent: worn wood brown / candlelight gold (#C8A97E)
- Warning/danger: dried blood red (#8B1A1A)
- Card colours: muted, aged versions of Red / Blue / Yellow / Green

### 11.2 UI Layout
- **Chess board** — center stage, isometric fixed camera view
- **Card hand** — displayed at bottom of screen like a poker hand
- **Ability meters** — 4 colour charge bars, one per colour, displayed as aged/worn progress bars
- **Item slots** — Hollow Knight-style slot grid (8 slots, visual weight per item tier)
- **Opponent card count** — show colour counts only, not specific cards

### 11.3 Camera & Rendering
- **Isometric fixed camera** — no free camera movement, no ball camera
- **Fixed lighting** — baked or static lighting only, no real-time light recalculation
- Rationale: Fixed camera + fixed lighting avoids lighting calculation issues for board square click detection and keeps the aesthetic consistent

### 11.4 3D Pieces
- Custom GLTF/GLB models per piece type
- Each piece type has multiple skins unlockable via gacha
- Default/base skin should be dark wood or stone aesthetic matching Inscryption theme
- Piece animations: idle animation, move animation, capture animation, ability activation animation

### 11.5 Audio Direction
- Ambient: dark cabin atmosphere — fire crackling, distant wind
- Cards: thick card placement sounds, paper shuffling
- Pieces: heavy wood/stone on board
- Ability activations: distinct audio signature per ability
- UI: minimal, clean clicks

---

## 12. TECH STACK

| Layer | Technology | Notes |
|---|---|---|
| Framework | Next.js | |
| 3D Rendering | React Three Fiber (R3F) | Three.js as React components |
| R3F Helpers | Drei (@react-three/drei) | Loaders, controls, helpers |
| Physics | Rapier (@react-three/rapier) | Only if needed |
| State Management | Zustand | Shared state between 3D canvas and 2D UI |
| 2D UI Overlay | Tailwind CSS | Card hand, meters, item slots — DOM layer over R3F canvas |
| Model Format | GLTF / GLB | For all piece models and board elements |
| Multiplayer | Socket.io | Real-time game state sync |
| Backend | Node.js + Express | Socket.io server, room management |
| Frontend Hosting | Vercel | |
| Backend Hosting | Railway or Render | |

### 12.1 Architecture Notes
The game has two rendering layers:
1. **3D Layer (R3F canvas)** — isometric board, pieces, item spawns, wall effects, ability animations
2. **2D UI Layer (React/Tailwind DOM)** — card hand, colour meters, item slots, combo window indicator, UNO button

These layers sit on top of each other. Zustand manages shared game state between both.

### 12.2 Critical Implementation Notes
- **Click detection** on isometric board squares uses R3F's built-in raycasting via `onClick` prop on meshes. Prototype this first — isometric angles can cause precision issues.
- **Board square coordinate system** must be established before any other game logic. Every other system references board coordinates.
- **Game state must be authoritative on the server** in multiplayer — never trust client-side state for game logic.
- Do not use the R3F canvas for 2D UI elements. Keep the layers separate.

### 12.3 Development Order
1. **Chess standalone** — board rendering, full move validation (including castling, en passant, check detection, checkmate vs stalemate). This is the hardest part. Expect to rewrite move validation at least once.
2. **Card system standalone** — deck management, hand, card effects, turn order, colour gating
3. **Combined game** — new codebase. Delete both standalones after. Do not try to merge the standalone code.
4. **Ability + Item systems** — layer on top of working combined game
5. **Multiplayer** — Socket.io integration last, after all game logic is solid
6. **Gacha + Progression** — final layer, after core game is complete

### 12.4 Estimated Timeline (Self-coded, Part-time Alongside College)

| Stage | Time |
|---|---|
| Chess standalone | 3–6 weeks |
| Card system standalone | 1–2 weeks |
| Combined game (core) | 4–8 weeks |
| Abilities + Items | 3–5 weeks |
| Multiplayer | 2–4 weeks |
| Gacha + Progression | 2–3 weeks |
| **Total** | **~4–6 months** |

---

## 13. OPEN DESIGN QUESTIONS

These must be resolved before or during development. Do not make assumptions — flag these when encountered.

| # | Question | Priority |
|---|---|---|
| 1 | Exact meter fill % per card type | High — needs playtesting, build as configurable |
| 2 | Exact number of cards required to fill each colour meter | High — build as configurable |
| 3 | Full card deck composition (how many of each type in shared deck) | High |
| 4 | Official game name — CheckUno is working title only | High |
| 5 | Bishop colour-matching for Phantom Strike (light vs dark square distinction) | Medium |
| 6 | Earthquake edge case — pawn lands on occupied square | Medium |
| 7 | Gacha pity system — guaranteed pull after X attempts? | Medium |
| 8 | Rank progression unique twist — points ladder is placeholder | Medium |
| 9 | Rank tier names — Bronze through Master are placeholders | Low |
| 10 | Whether abilities and items share the 3-slot active limit or are separate pools | High |
| 11 | Exact XP values per action | Medium — build as configurable |
| 12 | Exact gacha currency amounts per source | Medium — build as configurable |

---

## 14. WHAT NOT TO BUILD

These were explicitly considered and rejected. Do not add them.

- **Colour matching from standard Uno** — adds friction with no meaningful chess context
- **Hand-emptying win condition** — would cause players to ignore the chess board entirely
- **Piece movement modification cards** (e.g. "Bishop moves like a Rook") — too destabilising, stops feeling like chess
- **Infinite card deck** — use a finite reshuffled deck so card counting is a real skill
- **Microtransactions** — explicitly excluded, no exceptions
- **Free camera / ball camera** — fixed isometric only
- **XP for item usage** — counterintuitive farming loop
- **Both Rook abilities** — Rook has one ability only (Cross Wall). The five-tile linear wall was considered and replaced.
- **Wild cards in Combo Window** — too strong to chain

---

*All mechanics subject to playtesting revision. This document is the single source of truth for the CheckUno project.*
