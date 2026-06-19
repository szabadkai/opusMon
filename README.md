# Voltail — A GBC-style Monster Adventure

A browser-based, Pokémon Yellow–style RPG written in vanilla JavaScript.
No frameworks, no build step, no external assets — every sprite is drawn
from pixel data and all music/SFX is synthesized live with the Web Audio
API as chiptune.

**▶ Play:** once GitHub Pages is enabled for this repo, the game deploys to
`https://<owner>.github.io/<repo>/`.

## Features
- **GBC-style pixel art** — a 160×144 GameBoy canvas, crisp-scaled, with a
  procedurally generated overworld (town + Route 1), trees, water, flowers,
  buildings and tall grass.
- **Grid-based overworld** with smooth walking animation and a follow camera.
- **Wild encounters** in the tall grass and a full **turn-based battle**
  system: type effectiveness, STAB, crits, leveling/XP, learning new moves,
  catching creatures, items (Potion) and running.
- **Chiptune engine** — looping overworld & battle themes plus sound effects,
  all synthesized (square / triangle / noise channels). Toggle with **M**.
- **Touch controls** for phones; keyboard on desktop.

## Controls
| Action  | Keys                |
|---------|---------------------|
| Move    | Arrow keys / WASD   |
| Confirm | Z / Enter / Space   |
| Back    | X / Esc             |
| Sound   | M                   |

## Run locally
It's a static site — just serve the folder:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## Project layout
```
index.html        page shell + canvas + touch controls
css/style.css     GameBoy-ish framing, scanlines, touch pad
js/audio.js       chiptune synth + sequencer + SFX
js/gfx.js         palette, bitmap font, pixel-art drawing
js/sprites.js     tile / player / monster pixel art
js/data.js        species, moves, type chart, world map
js/world.js       overworld sim + rendering
js/battle.js      turn-based battle engine + monster factory
js/game.js        state machine, input, game loop, dialog
.github/workflows/deploy.yml   GitHub Pages deployment
```

All creatures (Voltail, Emberpup, Aquafin, Florabud, Rattail, Beepest,
Boltrex) are original and not affiliated with any existing franchise.
