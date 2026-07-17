# NEON HEIST

## AhadStudios

**STEAL. HACK. ESCAPE.**

A neo-brutalist stealth game by AhadStudios — now running on Next.js.


## Description

Enter the vault, evade security, steal the data, and escape. Difficulty scales across **100 progressive levels** with procedural generation, armed enemies, and viewport-locked UI.

## Features

- AhadStudios typed studio intro on every page load
- 100 levels with seeded procedural generation + early handcrafted layouts
- Difficulty curve: guards, cameras, lasers, hacking, and resources
- Armed enemies from Level 15+ (pistols → burst → rifles)
- Turrets and drones in later sectors
- Player health (100 HP) + 3 lives + medkits
- EMP / Cloak / Energy / Decoy power-ups
- Guard AI: patrol, suspicious, investigate, chase, aim, search, return
- Milestone missions (10, 20, … 100)
- Level unlock progression + Level Select (paged)
- Continue / New Game / progress saved in localStorage
- Neo-Brutalist UI fitted to the viewport (no page or frame scrollbars)
- Touch controls on mobile

## 100-Level Progression

Play Levels **01–100**. Unlock the next sector by completing missions. Victory unlocks only after finishing **Level 100**.

## Controls

| Action | Desktop | Mobile |
|--------|---------|--------|
| Move | WASD / Arrows | D-pad |
| Sprint | Shift | SPRINT |
| Interact | E | E |
| Distraction | Space | NOISE |
| Pause | Esc | — |
| Restart | R | — |

## Next.js Architecture

- **App Router** (`app/`) with JavaScript only (no TypeScript)
- **React client components** for menus, intro, HUD shell, and overlays
- **Canvas game engine** under `lib/game/` as ES modules
- Global styles in `app/globals.css`
- Static assets under `public/assets/`

## Project Structure

```
neon-heist/
├── app/                 # Next.js App Router
├── components/          # React UI
├── lib/game/            # Game engine modules
├── public/assets/       # Static assets
├── vanilla-backup/      # Original HTML/CSS/JS backup
└── package.json
```

## Installation

```bash
npm install
```

## Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Production Build

```bash
npm run build
npm run start
```

## Reset Saved Progress

In the browser console:

```js
localStorage.removeItem('neonHeistSave_v2');
location.reload();
```

Or use **New Game** on the main menu.

---

© AhadStudios — NEON HEIST
