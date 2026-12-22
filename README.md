# Fruit Force

A Flash-style tower defense game for PC and phone, built with Phaser 4, TypeScript and Vite.

```bash
npm install
npm run dev        # http://localhost:8080, also reachable from your phone on the same Wi-Fi
npm run build      # typecheck, then a production build in dist/
npm run preview    # serve the production build
```

In `npm run dev` the game is available in the browser console as `fruitForce` (for example `fruitForce.scene.getScene('battle').gold = 9999`).

Deploys to Vercel as a Vite project with no extra config. See [ROADMAP.md](ROADMAP.md) for decisions and what's next.

## Layout

```
src/
  constants/   game.ts (names, sizes, colors, depths), text.ts (all wording)
  data/        towers.ts, enemies.ts, levels.ts — the registries
  art/         shapes.ts (painted textures), scenery.ts (grass, route, basket)
  objects/     Enemy, Tower, Projectile
  systems/     waves.ts (wave timeline), progress.ts (saved results)
  ui/          Button, ActionMenu (build/sell pop-up), Hud, textStyle
  scenes/      BootScene → MenuScene → BattleScene
```
