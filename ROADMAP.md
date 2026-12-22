# Fruit Force — Roadmap

A lightweight, Flash-style tower defense game that plays in any browser on PC or phone. Fruit towers defend the basket from waves of bugs.

## Decisions

| Area | Decision | Why |
|---|---|---|
| Engine | Phaser 4 + TypeScript + Vite. No Vue. | Phaser does sprites, input, tweens and scaling. A UI framework added weight without adding gameplay. |
| Hosting | Vercel (Vite preset, no config file needed). | Free, fast, and every branch gets its own preview link. |
| Screen | 1280×720 game units, `Scale.FIT`, landscape. Phones in portrait see a "turn sideways" message. | One layout for every screen size. |
| Touch | Towers go on **fixed build spots**, chosen from a tap menu. Tap targets are 96+ game units (about 48 px on a phone). | Tapping is easy on a phone. Free grid placement means dragging and misplaced towers. |
| Saving | `localStorage` (best result per level). No accounts. | Enough for a Flash-style game. The old serverless API is set aside in `fruit-force-api-legacy`. |
| Art | Cartoon art painted in code at boot: shapes are lists of parts (circle, ellipse, rect, arc, line) that get outlines, shading and shine automatically (`src/art/shapes.ts`, `src/art/props.ts`). No image files. | Fast to load, quick to change, and every new tower or bug gets the same look for free. |
| Code style | Frozen constants for every name. Towers, enemies, levels and waves are registries of objects read by one piece of logic. | Adding a tower, bug, wave or map means adding an entry, not editing logic. |

## Milestones

The target feel is Kingdom Rush: chunky outlined art, towers on plots, melee blockers, upgrade paths, a hero and call-down powers. We borrow how it plays and its general art style, never its art, characters or names. Each step ships as a playable update.

### 0. Core loop — done
- [x] Menu → battle → win/lose → play again or back to menu
- [x] One map (The Orchard): route, basket, 12 build spots
- [x] 3 towers: Grape Shooter (fast), Lemon Squirter (slows), Melon Mortar (splash)
- [x] 3 bugs: ant, beetle (tanky, costs 2 lives), fly (fast, fragile)
- [x] 10 waves, gold, lives, wave bonus, selling, 1x/2x, pause, saved best result

### 1. Look and feel — done
- [x] Thick dark outlines and soft shading on everything, painted in code (`src/art/shapes.ts`, parts-based)
- [x] Fruit towers with faces, sitting on tree stumps inside stone build rings
- [x] Map decor: trees, bushes, rocks, flowers, pebbles on the road, swaying grass, drifting leaves
- [x] Bug walk cycles (ants and beetles), wing flaps and hovering for flies, shadows under everything
- [x] Towers bob while idle, lean toward their target and squash when they fire
- [x] Lobbed melon with a ground shadow and screen shake; lemon leaves a juice trail
- [x] Juice splashes and stains in each fruit's colour, white hit flash, dust puff and a coin that flies to the gold counter
- [x] "Wave N!" banner; the basket shakes and loses a fruit when a bug gets in

### 2. Banana Factory and blocking — done
- [x] Banana Factory (90 gold) sends 3 sword bananas to block bugs on the road
- [x] Movable rally point: select the factory, tap Rally, then tap the road within its circle
- [x] Bugs stop and fight blockers; flies fly over them
- [x] A fallen banana unpeels with XX eyes, then a fresh one walks out 9 seconds later

### 3. Upgrades and resistances
- [ ] 3 levels per tower, then a choice of two specialist towers
- [ ] Armour (shrugs off grapes) and sour resistance (resists lemon)

### 4. Early waves and powers
- [ ] Call the next wave early for bonus gold (bug icon at the entrance)
- [ ] Fruit-fighter reinforcements and a fruit bomb, each on a cooldown

### 5. Hero
- [ ] A fruit hero you move around the map, with one special ability

### 6. Content and polish
- [ ] Level select with more maps and 3 stars per level
- [ ] Sound effects and music with a remembered mute button
- [ ] Installable on phones (PWA), fullscreen button, loading screen

## How to extend

| To add… | Edit |
|---|---|
| A tower | `TOWER_TYPES`, `ALL_TOWER_TYPES`, `TOWER_TEXT` and one `defineTower` entry in `src/data/towers.ts` |
| A melee fighter | `SOLDIER_TYPES`, `ALL_SOLDIER_TYPES` and one `defineSoldier` entry in `src/data/soldiers.ts`; give a tower a `garrison` |
| A bug | `ENEMY_TYPES`, `ALL_ENEMY_TYPES` and one `defineEnemy` entry in `src/data/enemies.ts` |
| A wave | One `defineWave` entry in the level's `waves` in `src/data/levels.ts` |
| A map | `LEVEL_IDS` and one `defineLevel` entry (route waypoints, build spots, waves) |
| A new look | A `SHAPES` entry and its parts in `SHAPE_DEFINITIONS` (`src/art/shapes.ts`); scenery and effects pictures go in `PROPS` (`src/art/props.ts`) |
| How a bug moves or a shot flies | `motion` in the bug's entry; `flight` and `impact` in the tower's entry |
| Any wording | `src/constants/text.ts` |
