/* =======================================================================
 * battle.js — turn-based battle engine + monster factory
 * ===================================================================== */
const Battle = (() => {
  const PAL = Gfx.PAL;

  /* ---------------- monster factory ------------------------------------ */
  function makeMonster(key, level) {
    const sp = Data.SPECIES[key];
    const b = sp.base;
    const scale = (v, per) => v + Math.floor((level - 1) * per);
    const maxHp = scale(b.hp, 4);
    // collect moves known by this level (max 4, latest first)
    let moves = sp.moves.slice();
    Object.keys(sp.learn).map(Number).sort((a, c) => a - c).forEach(lv => {
      if (lv <= level) moves.push(sp.learn[lv]);
    });
    moves = moves.slice(-4);
    return {
      key, name: sp.name, sprite: sp.sprite, type: sp.type,
      level, maxHp, hp: maxHp,
      atk: scale(b.atk, 1.6), def: scale(b.def, 1.2), spd: scale(b.spd, 1.2),
      moves, xp: 0, xpNeeded: level * level * 9,
      catch: sp.catch, xpYield: sp.xp
    };
  }

  /* ---------------- battle state --------------------------------------- */
  let me, foe, party;
  let phase;                 // 'msg' | 'menu' | 'fight' | 'end'
  let msgQ = [];
  let after = null;          // callback when message queue drains
  let menuIdx = 0, moveIdx = 0;
  let outcome = null;
  let flash = { who: null, t: 0 };
  let bob = 0;
  const items = { potion: 3, ball: 5 };

  function start(zone) {
    party = Game.party;
    me = party[0];
    me.hp = me.hp; // keep current hp from overworld
    const table = Data.ENCOUNTERS[zone];
    const pick = weighted(table);
    const lvl = rand(pick.lvl[0], pick.lvl[1]);
    foe = makeMonster(pick.sp, lvl);
    menuIdx = 0; moveIdx = 0; outcome = null;
    Chip.play("battle");
    queue([`A WILD ${foe.name.toUpperCase()} APPEARED!`], () => {
      queue([`GO! ${me.name.toUpperCase()}!`], () => { phase = "menu"; });
    });
  }

  function weighted(table) {
    const total = table.reduce((s, e) => s + e.w, 0);
    let r = Math.random() * total;
    for (const e of table) { if ((r -= e.w) <= 0) return e; }
    return table[0];
  }
  function rand(a, b) { return Math.floor(Math.random() * (b - a + 1)) + a; }

  function queue(msgs, cb) {
    msgQ = msgs.slice();
    after = cb || null;
    phase = "msg";
  }

  /* ---------------- combat math ---------------------------------------- */
  function calcDamage(attacker, defender, m) {
    // m is a resolved move object (see runStep)
    const mult = Data.effectiveness(m.type, defender.type);
    const crit = Math.random() < 0.0625 ? 1.5 : 1;
    const stab = m.type === attacker.type ? 1.5 : 1;
    const rnd = 0.85 + Math.random() * 0.15;
    const base = ((2 * attacker.level / 5 + 2) * m.power * attacker.atk / defender.def) / 25 + 2;
    const dmg = Math.max(1, Math.floor(base * mult * crit * stab * rnd));
    return { dmg, mult, crit: crit > 1 };
  }

  function effMsg(mult) {
    if (mult === 0) return "IT HAD NO EFFECT...";
    if (mult > 1) return "IT'S SUPER EFFECTIVE!";
    if (mult < 1) return "IT'S NOT VERY EFFECTIVE...";
    return null;
  }

  // build the sequence of messages/effects for one full turn
  function doTurn(playerMove) {
    const foeMove = foe.moves[rand(0, foe.moves.length - 1)];
    const first = me.spd >= foe.spd ? "me" : "foe";
    const order = first === "me"
      ? [{ a: me, d: foe, mv: playerMove, side: "foe" },
         { a: foe, d: me, mv: foeMove, side: "me" }]
      : [{ a: foe, d: me, mv: foeMove, side: "me" },
         { a: me, d: foe, mv: playerMove, side: "foe" }];

    runStep(order, 0);
  }

  function runStep(order, i) {
    if (i >= order.length) { afterTurn(); return; }
    const step = order[i];
    if (step.a.hp <= 0 || step.d.hp <= 0) { runStep(order, i + 1); return; }
    const move = Data.MOVES[step.mv];
    const lines = [`${step.a.name.toUpperCase()} USED ${move.name.toUpperCase()}!`];

    if (Math.random() * 100 > move.acc) {
      lines.push("BUT IT MISSED!");
      queue(lines, () => runStep(order, i + 1));
      return;
    }
    const res = calcDamage(step.a, step.d, move);
    step.d.hp = Math.max(0, step.d.hp - res.dmg);
    flash = { who: step.side, t: 18 };
    if (res.mult >= 2) Chip.sfx.superHit(); else Chip.sfx.hit();
    const e = effMsg(res.mult);
    queue(lines, () => {
      if (e) { queue([e], () => checkFaint(order, i)); }
      else checkFaint(order, i);
    });
  }

  function checkFaint(order, i) {
    if (foe.hp <= 0) { foeFainted(); return; }
    if (me.hp <= 0) { meFainted(); return; }
    runStep(order, i + 1);
  }

  function afterTurn() {
    if (foe.hp <= 0 || me.hp <= 0) return;
    phase = "menu"; menuIdx = 0;
  }

  /* ---------------- faint / xp / level --------------------------------- */
  function foeFainted() {
    Chip.sfx.faint();
    const gain = Math.floor(foe.xpYield * foe.level / 5) + 4;
    queue([`WILD ${foe.name.toUpperCase()} FAINTED!`,
           `${me.name.toUpperCase()} GAINED ${gain} XP!`], () => {
      grantXp(gain, () => endWin("won"));
    });
  }

  function grantXp(gain, done) {
    me.xp += gain;
    if (me.xp >= me.xpNeeded) {
      me.xp -= me.xpNeeded;
      me.level++;
      const oldMax = me.maxHp;
      const fresh = makeMonster(me.key, me.level);
      me.maxHp = fresh.maxHp; me.atk = fresh.atk; me.def = fresh.def; me.spd = fresh.spd;
      me.xpNeeded = fresh.xpNeeded;
      me.hp += (me.maxHp - oldMax);
      Chip.sfx.levelup();
      // learn new move?
      const learned = fresh.moves.filter(m => !me.moves.includes(m));
      const msgs = [`${me.name.toUpperCase()} GREW TO LEVEL ${me.level}!`];
      if (learned.length) {
        learned.forEach(mv => {
          if (me.moves.length < 4) me.moves.push(mv);
          else me.moves[3] = mv;
        });
        msgs.push(`${me.name.toUpperCase()} LEARNED ${Data.MOVES[learned[0]].name.toUpperCase()}!`);
      }
      queue(msgs, () => grantXp(0, done));
    } else {
      done();
    }
  }

  function meFainted() {
    Chip.sfx.faint();
    queue([`${me.name.toUpperCase()} FAINTED!`,
           "YOU SCRAMBLE BACK TO TOWN..."], () => endWin("lost"));
  }

  /* ---------------- catching ------------------------------------------- */
  function tryCatch() {
    if (items.ball <= 0) { queue(["YOU'RE OUT OF CAPSULES!"], () => { phase = "menu"; }); return; }
    items.ball--;
    Chip.sfx.catch();
    const rate = Data.SPECIES[foe.key].catch;
    const hpFactor = (3 * foe.maxHp - 2 * foe.hp) / (3 * foe.maxHp);
    const chance = Math.min(0.95, (rate / 180) * hpFactor + 0.12);
    if (Math.random() < chance) {
      queue([`YOU THREW A CAPSULE...`, "SHAKE... SHAKE... SHAKE...",
             `GOTCHA! ${foe.name.toUpperCase()} WAS CAUGHT!`], () => {
        const caughtMon = makeMonster(foe.key, foe.level);
        caughtMon.hp = foe.hp;
        if (party.length < 6) party.push(caughtMon);
        endWin("caught");
      });
    } else {
      queue([`YOU THREW A CAPSULE...`, "SHAKE... SHAKE...",
             `OH NO! ${foe.name.toUpperCase()} BROKE FREE!`], () => {
        // enemy gets a free attack
        const foeMove = foe.moves[rand(0, foe.moves.length - 1)];
        runStep([{ a: foe, d: me, mv: foeMove, side: "me" }], 0);
      });
    }
  }

  /* ---------------- run ------------------------------------------------ */
  function tryRun() {
    if (Math.random() < 0.75 || me.spd >= foe.spd) {
      queue(["GOT AWAY SAFELY!"], () => endWin("ran"));
    } else {
      queue(["CAN'T ESCAPE!"], () => {
        const foeMove = foe.moves[rand(0, foe.moves.length - 1)];
        runStep([{ a: foe, d: me, mv: foeMove, side: "me" }], 0);
      });
    }
  }

  function usePotion() {
    if (items.potion <= 0) { queue(["NO POTIONS LEFT!"], () => { phase = "menu"; }); return; }
    if (me.hp >= me.maxHp) { queue(["HP IS ALREADY FULL!"], () => { phase = "menu"; }); return; }
    items.potion--;
    me.hp = Math.min(me.maxHp, me.hp + 24);
    Chip.sfx.heal();
    queue([`${me.name.toUpperCase()} RECOVERED HP!`], () => {
      const foeMove = foe.moves[rand(0, foe.moves.length - 1)];
      runStep([{ a: foe, d: me, mv: foeMove, side: "me" }], 0);
    });
  }

  function endWin(o) { outcome = o; phase = "end"; Game.endBattle(o); }

  /* ---------------- input ---------------------------------------------- */
  function key(k) {
    if (phase === "msg") {
      if (k === "a" || k === "b") {
        Chip.sfx.select();
        if (msgQ.length > 1) { msgQ.shift(); }
        else { msgQ = []; const cb = after; after = null; if (cb) cb(); }
      }
      return;
    }
    if (phase === "menu") {
      if (k === "up") { menuIdx = (menuIdx + 3) % 4; Chip.sfx.select(); }
      else if (k === "down") { menuIdx = (menuIdx + 1) % 4; Chip.sfx.select(); }
      else if (k === "a") {
        Chip.sfx.confirm();
        if (menuIdx === 0) { phase = "fight"; moveIdx = 0; }
        else if (menuIdx === 1) usePotion();
        else if (menuIdx === 2) tryCatch();
        else tryRun();
      }
      return;
    }
    if (phase === "fight") {
      if (k === "up") { moveIdx = (moveIdx - 1 + me.moves.length) % me.moves.length; Chip.sfx.select(); }
      else if (k === "down") { moveIdx = (moveIdx + 1) % me.moves.length; Chip.sfx.select(); }
      else if (k === "b") { Chip.sfx.back(); phase = "menu"; }
      else if (k === "a") { Chip.sfx.confirm(); const mv = me.moves[moveIdx]; doTurn(mv); }
      return;
    }
  }

  function update() { if (flash.t > 0) flash.t--; bob += 0.08; }

  /* ---------------- rendering ------------------------------------------ */
  function hpBar(x, y, w, ratio) {
    Gfx.rect(x - 1, y - 1, w + 2, 5, PAL["0"]);
    Gfx.rect(x, y, w, 3, PAL["G"]);
    const fillW = Math.max(0, Math.round(w * ratio));
    let c = PAL["l"];
    if (ratio < 0.5) c = PAL["Y"];
    if (ratio < 0.2) c = PAL["R"];
    Gfx.rect(x, y, fillW, 3, c);
  }

  function infoBox(x, y, m, showHp) {
    Gfx.box(x, y, 76, showHp ? 30 : 24);
    Gfx.text(m.name, x + 5, y + 5, PAL["0"], 1);
    Gfx.text("L" + m.level, x + 5 + Gfx.textWidth(m.name, 1) + 6, y + 5, PAL["0"], 1);
    Gfx.text("HP", x + 5, y + 15, PAL["1"], 1);
    hpBar(x + 22, y + 16, 46, m.hp / m.maxHp);
    if (showHp) Gfx.text(m.hp + "/" + m.maxHp, x + 22, y + 22, PAL["0"], 1);
  }

  function draw() {
    // backdrop
    Gfx.clear(PAL["3"]);
    Gfx.rect(0, 0, 160, 70, PAL["c"]);
    Gfx.rect(0, 60, 160, 44, PAL["2"]);
    // platforms
    Gfx.rect(96, 52, 56, 8, PAL["1"]);
    Gfx.rect(8, 92, 64, 8, PAL["1"]);

    // sprites (flash blink on hit)
    const foeHide = flash.who === "foe" && (flash.t >> 2) & 1;
    const meHide = flash.who === "me" && (flash.t >> 2) & 1;
    const fb = Math.sin(bob) * 1;
    if (!foeHide) Gfx.sprite(Art.MON[foe.sprite], 104, 16 + fb, 2);
    if (!meHide) Gfx.sprite(Art.MON[me.sprite], 16, 56 - fb, 2, true);

    // info boxes
    infoBox(4, 6, foe, false);
    infoBox(82, 64, me, true);

    // bottom text / menu box
    Gfx.box(0, 104, 160, 40);
    if (phase === "msg") {
      drawMsg(msgQ[0] || "");
    } else if (phase === "menu") {
      Gfx.text("WHAT WILL", 8, 113, PAL["0"], 1);
      Gfx.text(me.name.toUpperCase() + " DO?", 8, 125, PAL["0"], 1);
      drawMenu();
    } else if (phase === "fight") {
      drawMoves();
    }
  }

  function drawMsg(s) {
    // wrap to ~25 chars
    const words = s.split(" ");
    const lines = []; let cur = "";
    for (const w of words) {
      if ((cur + " " + w).trim().length > 25) { lines.push(cur.trim()); cur = w; }
      else cur += " " + w;
    }
    if (cur.trim()) lines.push(cur.trim());
    lines.slice(0, 2).forEach((ln, i) => Gfx.text(ln, 8, 112 + i * 12, PAL["0"], 1));
    if (msgQ.length) Gfx.text(">", 150, 134, PAL["1"], 1);
  }

  function drawMenu() {
    // menu lives in its own sub-box on the right (classic GB layout)
    Gfx.box(92, 104, 68, 40);
    const labels = ["FIGHT", "ITEM", "BALL", "RUN"];
    labels.forEach((l, i) => {
      const y = 109 + i * 8;
      if (i === menuIdx) Gfx.text(">", 98, y, PAL["R"], 1);
      Gfx.text(l, 106, y, PAL["0"], 1);
    });
  }

  function drawMoves() {
    me.moves.forEach((mk, i) => {
      const mv = Data.MOVES[mk];
      const y = 112 + i * 8;
      if (i === moveIdx) Gfx.text(">", 4, y, PAL["R"], 1);
      Gfx.text(mv.name, 12, y, PAL["0"], 1);
    });
    const mv = Data.MOVES[me.moves[moveIdx]];
    Gfx.rect(90, 108, 1, 32, PAL["1"]);              // divider
    Gfx.text(mv.type, 96, 113, PAL["1"], 1);         // type name
    Gfx.text("PWR " + mv.power, 96, 125, PAL["1"], 1);
  }

  return { start, draw, key, update, makeMonster, items };
})();
