/* =======================================================================
 * world.js — overworld simulation + rendering (camera, movement, grass)
 * ===================================================================== */
const World = (() => {
  const T = 16;
  const map = Data.MAP;
  const MW = Data.MAP_W, MH = Data.MAP_H;

  const player = {
    tx: Data.START.x, ty: Data.START.y,
    px: Data.START.x * T, py: Data.START.y * T,
    dir: "down", moving: false, prog: 0,
    fromX: 0, fromY: 0, frame: 0, animTimer: 0, steps: 0
  };

  let camX = 0, camY = 0;
  const SPEED = 0.10; // fraction of a tile per frame -> ~ smooth walk

  function tileCode(tx, ty) {
    if (ty < 0 || ty >= MH || tx < 0 || tx >= MW) return "T";
    return map[ty][tx];
  }
  function meta(tx, ty) { return Data.TILE[tileCode(tx, ty)] || Data.TILE["."]; }
  function isSolid(tx, ty) { return !!meta(tx, ty).solid; }

  const DIRS = {
    up:    { dx: 0, dy: -1 },
    down:  { dx: 0, dy: 1 },
    left:  { dx: -1, dy: 0 },
    right: { dx: 1, dy: 0 }
  };

  // returns the tile the player currently faces
  function facing() {
    const d = DIRS[player.dir];
    return { tx: player.tx + d.dx, ty: player.ty + d.dy };
  }

  // attempt to begin a step in `dir`. returns "move"|"bump"|"busy"
  function tryMove(dir) {
    if (player.moving) return "busy";
    player.dir = dir;
    const d = DIRS[dir];
    const ntx = player.tx + d.dx, nty = player.ty + d.dy;
    if (isSolid(ntx, nty)) return "bump";
    player.moving = true;
    player.prog = 0;
    player.fromX = player.px;
    player.fromY = player.py;
    player.tx = ntx; player.ty = nty;
    return "move";
  }

  // update sim; returns an event string when something happens on arrival
  function update(heldDir) {
    let event = null;

    if (player.moving) {
      player.prog += SPEED;
      player.animTimer++;
      if (player.animTimer % 8 === 0) player.frame ^= 1;
      const tX = player.tx * T, tY = player.ty * T;
      player.px = player.fromX + (tX - player.fromX) * player.prog;
      player.py = player.fromY + (tY - player.fromY) * player.prog;

      if (player.prog >= 1) {
        player.px = tX; player.py = tY;
        player.moving = false;
        player.steps++;
        // arrival checks
        const m = meta(player.tx, player.ty);
        if (m.grass && Math.random() < 0.12) {
          event = "encounter";
        } else if (m.heal) {
          event = "heal";
        }
        // chain another step if direction still held and no event
        if (!event && heldDir && tryMove(heldDir) === "move") { /* keep walking */ }
        else if (!heldDir) player.frame = 0;
      }
    } else if (heldDir) {
      const r = tryMove(heldDir);
      if (r === "bump") { Chip.sfx.bump(); player.frame = 0; }
    } else {
      player.frame = 0;
    }

    // camera follow (clamped)
    const cx = player.px + 8 - 80;
    const cy = player.py + 8 - 72;
    camX = Math.max(0, Math.min(cx, MW * T - 160));
    camY = Math.max(0, Math.min(cy, MH * T - 144));

    return event;
  }

  // interact with the tile in front (signs); returns text or null
  function interact() {
    const f = facing();
    const m = meta(f.tx, f.ty);
    return m.sign || null;
  }

  function draw() {
    Gfx.clear(Gfx.PAL["3"]);
    const startTx = Math.floor(camX / T);
    const startTy = Math.floor(camY / T);
    const offX = camX % T;
    const offY = camY % T;

    for (let row = 0; row <= 9; row++) {
      for (let col = 0; col <= 10; col++) {
        const tx = startTx + col, ty = startTy + row;
        const m = meta(tx, ty);
        const art = Art.TILES[m.art] || Art.TILES.grass;
        Gfx.sprite(art, col * T - offX, row * T - offY, 1);
      }
    }

    // player drawn at its screen position
    const sx = player.px - camX;
    const sy = player.py - camY;
    const frames = Art.PLAYER[player.dir];
    const flip = player.dir === "left";
    Gfx.sprite(frames[player.frame], Math.round(sx), Math.round(sy), 1, flip);
  }

  function resetPlayerTo(tx, ty) {
    player.tx = tx; player.ty = ty;
    player.px = tx * T; player.py = ty * T;
    player.moving = false; player.frame = 0;
  }

  return { update, draw, interact, player, resetPlayerTo };
})();
