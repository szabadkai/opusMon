/* =======================================================================
 * data.js — species, moves, type chart, tile metadata, and the world map.
 * The map is stamped procedurally so every row is guaranteed consistent.
 * ===================================================================== */
const Data = (() => {

  /* ---------------- type effectiveness --------------------------------- */
  // multiplier of attackType vs defType
  const TYPES = ["normal", "fire", "water", "grass", "electric", "bug"];
  const CHART = {
    fire:     { grass: 2, water: 0.5, bug: 2, fire: 0.5 },
    water:    { fire: 2, grass: 0.5, water: 0.5 },
    grass:    { water: 2, fire: 0.5, grass: 0.5, bug: 0.5 },
    electric: { water: 2, grass: 0.5, electric: 0.5 },
    bug:      { grass: 2, fire: 0.5 },
    normal:   {}
  };
  function effectiveness(atkType, defType) {
    const row = CHART[atkType] || {};
    return row[defType] != null ? row[defType] : 1;
  }

  /* ---------------- moves ---------------------------------------------- */
  const MOVES = {
    tackle:    { name: "Tackle",    type: "normal",   power: 18, acc: 100 },
    scratch:   { name: "Scratch",   type: "normal",   power: 18, acc: 100 },
    spark:     { name: "Spark",     type: "electric", power: 24, acc: 95 },
    thunder:   { name: "Thunder",   type: "electric", power: 38, acc: 80 },
    ember:     { name: "Ember",     type: "fire",     power: 24, acc: 95 },
    flamewave: { name: "Flamewave", type: "fire",     power: 38, acc: 85 },
    bubble:    { name: "Bubble",    type: "water",    power: 22, acc: 100 },
    aquajet:   { name: "Aquajet",   type: "water",    power: 36, acc: 90 },
    vine:      { name: "Vinewhip",  type: "grass",    power: 24, acc: 95 },
    leafblade: { name: "Leafblade", type: "grass",    power: 38, acc: 85 },
    bite:      { name: "Bite",      type: "normal",   power: 26, acc: 95 },
    sting:     { name: "Sting",     type: "bug",      power: 22, acc: 100 },
    bugbuzz:   { name: "Bugbuzz",   type: "bug",      power: 36, acc: 90 }
  };

  /* ---------------- species -------------------------------------------- */
  // base = level-1 baseline; stats scale with level.
  const SPECIES = {
    voltail:  { name: "Voltail",  sprite: "voltail",  type: "electric",
                base: { hp: 26, atk: 12, def: 9, spd: 14 }, moves: ["spark", "tackle"],
                learn: { 8: "thunder", 12: "bite" }, catch: 0, xp: 60 },
    emberpup: { name: "Emberpup", sprite: "emberpup", type: "fire",
                base: { hp: 28, atk: 13, def: 9, spd: 11 }, moves: ["ember", "scratch"],
                learn: { 8: "flamewave", 12: "bite" }, catch: 45, xp: 64 },
    aquafin:  { name: "Aquafin",  sprite: "aquafin",  type: "water",
                base: { hp: 30, atk: 11, def: 11, spd: 10 }, moves: ["bubble", "tackle"],
                learn: { 8: "aquajet", 12: "bite" }, catch: 45, xp: 64 },
    florabud: { name: "Florabud", sprite: "florabud", type: "grass",
                base: { hp: 30, atk: 11, def: 12, spd: 9 }, moves: ["vine", "tackle"],
                learn: { 8: "leafblade", 12: "bite" }, catch: 45, xp: 64 },
    rattail:  { name: "Rattail",  sprite: "rattail",  type: "normal",
                base: { hp: 22, atk: 10, def: 8, spd: 12 }, moves: ["tackle", "bite"],
                learn: {}, catch: 120, xp: 40 },
    beepest:  { name: "Beepest",  sprite: "beepest",  type: "bug",
                base: { hp: 24, atk: 11, def: 9, spd: 13 }, moves: ["sting", "tackle"],
                learn: { 9: "bugbuzz" }, catch: 110, xp: 44 },
    boltrex:  { name: "Boltrex",  sprite: "boltrex",  type: "electric",
                base: { hp: 40, atk: 16, def: 12, spd: 16 }, moves: ["thunder", "bite"],
                learn: {}, catch: 20, xp: 140 }
  };

  // wild encounter tables keyed by zone tag
  const ENCOUNTERS = {
    route: [
      { sp: "rattail",  w: 40, lvl: [2, 4] },
      { sp: "beepest",  w: 35, lvl: [2, 4] },
      { sp: "emberpup", w: 8,  lvl: [3, 5] },
      { sp: "aquafin",  w: 8,  lvl: [3, 5] },
      { sp: "florabud", w: 8,  lvl: [3, 5] },
      { sp: "boltrex",  w: 1,  lvl: [6, 7] }
    ]
  };

  /* ---------------- tile metadata -------------------------------------- */
  // code -> { art, solid, grass(=encounters), sign(text), heal }
  const TILE = {
    ".": { art: "grass" },
    ",": { art: "tallgrass", grass: true },
    "P": { art: "path" },
    "F": { art: "flower" },
    "a": { art: "sand" },
    "T": { art: "tree", solid: true },
    "W": { art: "water", solid: true },
    "f": { art: "fence", solid: true },
    "R": { art: "roof", solid: true },
    "H": { art: "wall", solid: true },
    "L": { art: "ledge", solid: true },
    "S": { art: "sign", solid: true,
           sign: "ROUTE 1 - WILD CREATURES LURK IN THE TALL GRASS!" },
    "s": { art: "sign", solid: true,
           sign: "PALLET-ISH TOWN. YOUR ADVENTURE BEGINS HERE!" },
    "D": { art: "door", heal: true }
  };

  /* ---------------- world map (stamped procedurally) ------------------- */
  const MAP_W = 30, MAP_H = 28;

  function buildMap() {
    const g = [];
    for (let y = 0; y < MAP_H; y++) g.push(new Array(MAP_W).fill("."));

    const set = (x, y, c) => { if (y >= 0 && y < MAP_H && x >= 0 && x < MAP_W) g[y][x] = c; };
    const rectFill = (x0, y0, w, h, c) => {
      for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) set(x, y, c);
    };

    // tree border
    for (let x = 0; x < MAP_W; x++) { set(x, 0, "T"); set(x, MAP_H - 1, "T"); }
    for (let y = 0; y < MAP_H; y++) { set(0, y, "T"); set(MAP_W - 1, y, "T"); }

    // scattered flowers / trees decor in town (top third)
    const decor = [[3,2],[6,1],[20,2],[25,3],[10,2],[16,1]];
    decor.forEach(([x, y]) => set(x, y, "F"));

    // building: player home (roof + wall + door)
    const stampHouse = (x, y, doorDx) => {
      rectFill(x, y, 4, 1, "R");
      rectFill(x, y + 1, 4, 1, "H");
      set(x + doorDx, y + 1, "D");
    };
    stampHouse(4, 4, 1);    // home, door at x=5
    stampHouse(20, 4, 2);   // lab / heal center, door at x=22

    // signs in town
    set(3, 6, "s");
    set(19, 6, "S");

    // main vertical path through town and down to the route
    for (let y = 6; y <= 14; y++) set(14, y, "P");
    for (let x = 5; x <= 22; x++) set(x, 7, "P"); // horizontal connector
    set(5, 6, "P"); set(22, 6, "P");              // step out of doors onto path

    // fence row separating town from route
    for (let x = 1; x < MAP_W - 1; x++) if (x !== 14) set(x, 15, "f");

    // ROUTE 1 (lower area): big tall-grass fields + a pond
    rectFill(2, 17, 9, 6, ",");      // left grass field
    rectFill(18, 18, 9, 7, ",");     // right grass field
    rectFill(12, 20, 4, 4, ",");     // central patch

    // pond on the route
    rectFill(12, 16, 5, 3, "W");
    set(11, 17, "W"); set(17, 17, "W");

    // path continuing down through the route
    for (let y = 16; y <= 26; y++) set(14, y, "P");
    set(14, 16, "P");

    // a few trees breaking up the route
    [[6,20],[9,24],[24,22],[20,17],[3,25],[26,25]].forEach(([x, y]) => set(x, y, "T"));

    // sand patch near pond
    rectFill(11, 19, 1, 2, "a"); set(17, 19, "a");

    return g.map(row => row.join(""));
  }

  const MAP = buildMap();

  // player starting tile (just below home door, on the path)
  const START = { x: 5, y: 6 };

  return {
    TYPES, effectiveness, MOVES, SPECIES, ENCOUNTERS,
    TILE, MAP, MAP_W, MAP_H, START
  };
})();
