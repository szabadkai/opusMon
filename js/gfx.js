/* =======================================================================
 * gfx.js — canvas + palette + bitmap font + pixel-art helpers
 *
 * Internal resolution is the GameBoy 160x144. Everything is drawn at
 * integer pixels and the canvas is CSS-scaled with image-rendering:
 * pixelated, giving crisp GBC-style art.
 * ===================================================================== */
const Gfx = (() => {
  const canvas = document.getElementById("screen");
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  const W = 160, H = 144, TILE = 16;

  // GameBoy Color inspired palette. Index 0 is "transparent" sentinel.
  const PAL = {
    "_": null,            // transparent
    // classic green DMG ramp
    "0": "#0f380f",       // darkest
    "1": "#306230",
    "2": "#8bac0f",
    "3": "#9bbc0f",       // lightest (screen bg)
    // GBC-ish color extensions
    "K": "#101820",       // ink black
    "W": "#f8f8f8",       // white
    "G": "#5a5a6e",       // grey
    "g": "#9a9aa8",
    "R": "#d83838",       // red
    "r": "#f07878",
    "Y": "#f8d030",       // yellow
    "y": "#fff0a0",
    "B": "#3858d8",       // blue
    "b": "#78a8f8",
    "C": "#48c0d0",       // cyan / water
    "c": "#a0e0f0",
    "P": "#a040c0",       // purple
    "p": "#d0a0f0",
    "O": "#e07820",       // orange
    "o": "#f0b060",
    "N": "#603818",       // brown
    "n": "#a07840",
    "L": "#287028",       // leaf green
    "l": "#58b048",
    "F": "#f0a0c0",       // pink
    "S": "#d0d0e0",       // silver / skin-light
    "s": "#f0c8a0"        // skin
  };

  function clear(color) {
    ctx.fillStyle = color || PAL["3"];
    ctx.fillRect(0, 0, W, H);
  }

  function rect(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x | 0, y | 0, w | 0, h | 0);
  }

  function px(x, y, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x | 0, y | 0, 1, 1);
  }

  /* Draw a sprite given as array of equal-length strings, each char a
   * palette key. Scales by `s`, optional horizontal flip. */
  function sprite(art, x, y, s, flip) {
    s = s || 1;
    for (let row = 0; row < art.length; row++) {
      const line = art[row];
      for (let col = 0; col < line.length; col++) {
        const key = line[col];
        const color = PAL[key];
        if (!color) continue;
        const cx = flip ? (line.length - 1 - col) : col;
        ctx.fillStyle = color;
        ctx.fillRect((x + cx * s) | 0, (y + row * s) | 0, s, s);
      }
    }
  }

  /* ---------------- bitmap font: 5x7, uppercase + digits + punct -------- */
  const FONT = {};
  function glyph(ch, rows) { FONT[ch] = rows; }
  // rows are 7 strings of 5 chars ('#' = ink)
  glyph("A", ["01110","10001","10001","11111","10001","10001","10001"]);
  glyph("B", ["11110","10001","11110","10001","10001","10001","11110"]);
  glyph("C", ["01110","10001","10000","10000","10000","10001","01110"]);
  glyph("D", ["11110","10001","10001","10001","10001","10001","11110"]);
  glyph("E", ["11111","10000","11110","10000","10000","10000","11111"]);
  glyph("F", ["11111","10000","11110","10000","10000","10000","10000"]);
  glyph("G", ["01110","10001","10000","10111","10001","10001","01111"]);
  glyph("H", ["10001","10001","10001","11111","10001","10001","10001"]);
  glyph("I", ["01110","00100","00100","00100","00100","00100","01110"]);
  glyph("J", ["00111","00010","00010","00010","00010","10010","01100"]);
  glyph("K", ["10001","10010","10100","11000","10100","10010","10001"]);
  glyph("L", ["10000","10000","10000","10000","10000","10000","11111"]);
  glyph("M", ["10001","11011","10101","10101","10001","10001","10001"]);
  glyph("N", ["10001","11001","10101","10011","10001","10001","10001"]);
  glyph("O", ["01110","10001","10001","10001","10001","10001","01110"]);
  glyph("P", ["11110","10001","10001","11110","10000","10000","10000"]);
  glyph("Q", ["01110","10001","10001","10001","10101","10010","01101"]);
  glyph("R", ["11110","10001","10001","11110","10100","10010","10001"]);
  glyph("S", ["01111","10000","10000","01110","00001","00001","11110"]);
  glyph("T", ["11111","00100","00100","00100","00100","00100","00100"]);
  glyph("U", ["10001","10001","10001","10001","10001","10001","01110"]);
  glyph("V", ["10001","10001","10001","10001","10001","01010","00100"]);
  glyph("W", ["10001","10001","10001","10101","10101","11011","10001"]);
  glyph("X", ["10001","10001","01010","00100","01010","10001","10001"]);
  glyph("Y", ["10001","10001","01010","00100","00100","00100","00100"]);
  glyph("Z", ["11111","00001","00010","00100","01000","10000","11111"]);
  glyph("0", ["01110","10001","10011","10101","11001","10001","01110"]);
  glyph("1", ["00100","01100","00100","00100","00100","00100","01110"]);
  glyph("2", ["01110","10001","00001","00110","01000","10000","11111"]);
  glyph("3", ["11110","00001","00001","01110","00001","00001","11110"]);
  glyph("4", ["00010","00110","01010","10010","11111","00010","00010"]);
  glyph("5", ["11111","10000","11110","00001","00001","10001","01110"]);
  glyph("6", ["00110","01000","10000","11110","10001","10001","01110"]);
  glyph("7", ["11111","00001","00010","00100","01000","01000","01000"]);
  glyph("8", ["01110","10001","10001","01110","10001","10001","01110"]);
  glyph("9", ["01110","10001","10001","01111","00001","00010","01100"]);
  glyph(" ", ["00000","00000","00000","00000","00000","00000","00000"]);
  glyph(".", ["00000","00000","00000","00000","00000","01100","01100"]);
  glyph(",", ["00000","00000","00000","00000","01100","01100","01000"]);
  glyph("!", ["00100","00100","00100","00100","00100","00000","00100"]);
  glyph("?", ["01110","10001","00001","00110","00100","00000","00100"]);
  glyph("'", ["00100","00100","00100","00000","00000","00000","00000"]);
  glyph(":", ["00000","01100","01100","00000","01100","01100","00000"]);
  glyph("-", ["00000","00000","00000","11111","00000","00000","00000"]);
  glyph("/", ["00001","00010","00010","00100","01000","01000","10000"]);
  glyph("(", ["00010","00100","01000","01000","01000","00100","00010"]);
  glyph(")", ["01000","00100","00010","00010","00010","00100","01000"]);
  glyph("x", ["00000","00000","10001","01010","00100","01010","10001"]);
  glyph(">", ["01000","00100","00010","00001","00010","00100","01000"]);
  glyph("%", ["11001","11010","00100","01000","01011","10011","00000"]);
  glyph("+", ["00000","00100","00100","11111","00100","00100","00000"]);
  glyph("♥", ["01010","11111","11111","11111","01110","00100","00000"]);
  glyph("★", ["00100","00100","11111","01110","01010","01010","00000"]);

  // measure text width in px at scale s (5px glyph + 1px gap)
  function textWidth(str, s) { s = s || 1; return str.length * 6 * s - s; }

  function text(str, x, y, color, s) {
    s = s || 1;
    color = color || PAL["0"];
    str = String(str).toUpperCase();
    let cx = x;
    for (const ch of str) {
      const g = FONT[ch] || FONT["?"];
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 5; c++) {
          if (g[r][c] === "1") {
            ctx.fillStyle = color;
            ctx.fillRect((cx + c * s) | 0, (y + r * s) | 0, s, s);
          }
        }
      }
      cx += 6 * s;
    }
  }

  function textCenter(str, y, color, s) {
    s = s || 1;
    text(str, (W - textWidth(str, s)) / 2 | 0, y, color, s);
  }

  /* draw a classic bordered dialog/menu box (GB style) */
  function box(x, y, w, h) {
    rect(x, y, w, h, PAL["W"]);
    rect(x, y, w, 1, PAL["0"]);
    rect(x, y + h - 1, w, 1, PAL["0"]);
    rect(x, y, 1, h, PAL["0"]);
    rect(x + w - 1, y, 1, h, PAL["0"]);
    // inner accent border
    rect(x + 2, y + 2, w - 4, 1, PAL["1"]);
    rect(x + 2, y + h - 3, w - 4, 1, PAL["1"]);
    rect(x + 2, y + 2, 1, h - 4, PAL["1"]);
    rect(x + w - 3, y + 2, 1, h - 4, PAL["1"]);
  }

  return {
    ctx, canvas, W, H, TILE, PAL,
    clear, rect, px, sprite, text, textCenter, textWidth, box
  };
})();
