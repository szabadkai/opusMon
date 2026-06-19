/* =======================================================================
 * game.js — main controller: states, input, loop, dialog & transitions
 * ===================================================================== */
const Game = (() => {
  const PAL = Gfx.PAL;

  let state = "title";          // title | intro | world | dialog | battle | encounterFx
  let party = [];
  let dialogLines = [];
  let dialogIdx = 0;
  let onDialogDone = null;
  let blink = 0;
  let fx = 0;                   // transition timer
  let afterFx = null;
  let healPoint = { x: 5, y: 6 };

  // logical input
  const held = { up: false, down: false, left: false, right: false };
  let lastDir = null;

  /* ---------------- dialog --------------------------------------------- */
  function showDialog(text, done) {
    dialogLines = wrap(text, 24);
    dialogIdx = 0;
    onDialogDone = done || null;
    state = "dialog";
  }
  function wrap(s, n) {
    const words = String(s).split(" ");
    const out = []; let cur = "";
    for (const w of words) {
      if ((cur + " " + w).trim().length > n) { out.push(cur.trim()); cur = w; }
      else cur += " " + w;
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  }

  /* ---------------- flow ----------------------------------------------- */
  function startGame() {
    party = [Battle.makeMonster("voltail", 5)];
    state = "intro";
    Chip.play("overworld");
    showDialog(
      "PROF OAKISH: HELLO! THE TALL GRASS IS FULL OF WILD CREATURES. " +
      "TAKE THIS VOLTAIL AND BECOME A CHAMPION! PRESS Z TO ACT, X TO GO BACK.",
      () => { state = "world"; }
    );
  }

  function startBattle(zone) {
    state = "encounterFx";
    fx = 0;
    Chip.sfx.encounter();
    afterFx = () => { state = "battle"; Battle.start(zone); };
  }

  function endBattle(outcome) {
    Chip.play("overworld");
    if (outcome === "lost") {
      party.forEach(m => m.hp = m.maxHp);
      World.resetPlayerTo(healPoint.x, healPoint.y);
      showDialog("YOU AND YOUR TEAM RESTED UP BACK IN TOWN.", () => { state = "world"; });
    } else {
      state = "world";
    }
  }

  function healParty() {
    party.forEach(m => m.hp = m.maxHp);
    Battle.items.potion = Math.min(9, Battle.items.potion + 1);
    Chip.sfx.heal();
    healPoint = { x: World.player.tx, y: World.player.ty };
    showDialog("YOUR TEAM IS FULLY HEALED! THIS IS NOW YOUR RESPAWN POINT.", () => { state = "world"; });
  }

  /* ---------------- input ---------------------------------------------- */
  const KEYMAP = {
    ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down",
    ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right",
    KeyZ: "a", Enter: "a", Space: "a", KeyX: "b", Escape: "b", KeyM: "m"
  };

  function onKeyDown(e) {
    const k = KEYMAP[e.code];
    if (!k) return;
    e.preventDefault();
    Chip.resume();
    if (["up", "down", "left", "right"].includes(k)) { held[k] = true; lastDir = k; }
    if (!e.repeat) press(k);
  }
  function onKeyUp(e) {
    const k = KEYMAP[e.code];
    if (!k) return;
    if (held[k] !== undefined && ["up","down","left","right"].includes(k)) held[k] = false;
  }

  function press(k) {
    if (k === "m") { const muted = Chip.toggleMute(); flashMsg(muted ? "SOUND OFF" : "SOUND ON"); return; }

    switch (state) {
      case "title":
        if (k === "a") { Chip.sfx.confirm(); startGame(); }
        break;
      case "dialog":
        if (k === "a" || k === "b") {
          Chip.sfx.select();
          dialogIdx += 2;
          if (dialogIdx >= dialogLines.length) {
            const cb = onDialogDone; onDialogDone = null;
            if (cb) cb(); else state = "world";
          }
        }
        break;
      case "world":
        if (k === "a") {
          const sign = World.interact();
          if (sign) { Chip.sfx.confirm(); showDialog(sign, () => { state = "world"; }); }
        }
        break;
      case "battle":
        Battle.key(k);
        break;
    }
  }

  let toast = null, toastT = 0;
  function flashMsg(s) { toast = s; toastT = 90; }

  /* ---------------- loop ----------------------------------------------- */
  function heldDir() {
    if (lastDir && held[lastDir]) return lastDir;
    for (const d of ["up", "down", "left", "right"]) if (held[d]) return d;
    return null;
  }

  function update() {
    blink = (blink + 1) % 60;
    if (toastT > 0) toastT--;

    if (state === "world") {
      const ev = World.update(heldDir());
      if (ev === "encounter") startBattle("route");
      else if (ev === "heal") healParty();
    } else if (state === "battle") {
      Battle.update();
    } else if (state === "encounterFx") {
      fx++;
      if (fx > 28) { const cb = afterFx; afterFx = null; if (cb) cb(); }
    } else if (state === "intro" || state === "dialog") {
      // world still visible behind dialog; no sim
    }
  }

  /* ---------------- draw ----------------------------------------------- */
  function draw() {
    switch (state) {
      case "title": drawTitle(); break;
      case "battle": Battle.draw(); break;
      case "encounterFx": World.draw(); drawFx(); break;
      case "world": World.draw(); break;
      case "intro":
      case "dialog": World.draw(); drawDialog(); break;
    }
    if (toastT > 0) {
      const w = Gfx.textWidth(toast, 1) + 8;
      Gfx.box((160 - w) / 2 | 0, 2, w, 14);
      Gfx.textCenter(toast, 6, PAL["0"], 1);
    }
  }

  function drawTitle() {
    Gfx.clear(PAL["3"]);
    Gfx.rect(0, 0, 160, 60, PAL["2"]);
    Gfx.rect(0, 60, 160, 84, PAL["1"]);
    // mascot
    Gfx.sprite(Art.MON.voltail, 56, 16, 3);
    Gfx.box(16, 86, 128, 26);
    Gfx.textCenter("VOLTAIL", 90, PAL["0"], 2);
    Gfx.textCenter("A GBC MONSTER ADVENTURE", 120, PAL["3"], 1);
    if (blink < 36) Gfx.textCenter("PRESS Z / ENTER", 132, PAL["W"], 1);
  }

  function drawDialog() {
    Gfx.box(2, 104, 156, 38);
    const a = dialogLines[dialogIdx] || "";
    const b = dialogLines[dialogIdx + 1] || "";
    Gfx.text(a, 8, 112, PAL["0"], 1);
    Gfx.text(b, 8, 124, PAL["0"], 1);
    if (blink < 30) Gfx.text(">", 148, 134, PAL["1"], 1);
  }

  function drawFx() {
    // expanding horizontal bars wipe
    const n = 8;
    const h = Math.ceil((fx / 28) * (144 / n / 2));
    for (let i = 0; i < n; i++) {
      const y = i * (144 / n);
      Gfx.rect(0, y, 160, h, PAL["0"]);
      Gfx.rect(0, y + (144 / n) - h, 160, h, PAL["0"]);
    }
  }

  /* ---------------- boot ----------------------------------------------- */
  let last = 0;
  function frame(t) {
    if (t - last >= 1000 / 60) { update(); draw(); last = t; }
    requestAnimationFrame(frame);
  }

  function bindTouch() {
    document.querySelectorAll("#touch-controls .btn").forEach(btn => {
      const key = btn.dataset.key;
      const code = { ArrowUp: "ArrowUp", ArrowDown: "ArrowDown", ArrowLeft: "ArrowLeft",
                     ArrowRight: "ArrowRight", z: "KeyZ", x: "KeyX" }[key];
      const down = (e) => { e.preventDefault(); onKeyDown({ code, repeat: false, preventDefault() {} }); };
      const up = (e) => { e.preventDefault(); onKeyUp({ code }); };
      btn.addEventListener("touchstart", down, { passive: false });
      btn.addEventListener("touchend", up, { passive: false });
      btn.addEventListener("mousedown", down);
      btn.addEventListener("mouseup", up);
      btn.addEventListener("mouseleave", up);
    });
  }

  function init() {
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    bindTouch();
    // resume audio on first interaction (browser autoplay policy)
    const kick = () => { Chip.resume(); window.removeEventListener("pointerdown", kick); };
    window.addEventListener("pointerdown", kick);
    requestAnimationFrame(frame);
  }

  // expose (party via getter so Battle always sees the live array)
  const api = { startBattle, endBattle, get party() { return party; } };

  window.addEventListener("DOMContentLoaded", init);
  return api;
})();
