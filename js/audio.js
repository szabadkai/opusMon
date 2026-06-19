/* =======================================================================
 * audio.js — a tiny chiptune engine (Web Audio API)
 *
 * No audio files: everything is synthesized live with square / triangle
 * oscillators plus a noise channel for percussion, sequenced by a small
 * step player. Two looping tracks (overworld + battle) and a few SFX.
 * ===================================================================== */
const Chip = (() => {
  let ctx = null;
  let master = null;
  let muted = false;

  // note name -> frequency (Hz), equal temperament, A4 = 440
  const NOTE = {};
  (() => {
    const names = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
    for (let oct = 1; oct <= 6; oct++) {
      for (let i = 0; i < 12; i++) {
        const n = names[i] + oct;
        const midi = (oct + 1) * 12 + i; // C4 = 60
        NOTE[n] = 440 * Math.pow(2, (midi - 69) / 12);
      }
    }
  })();

  function ensure() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.22;
    master.connect(ctx.destination);
  }

  function resume() {
    ensure();
    if (ctx.state === "suspended") ctx.resume();
  }

  // --- one-shot tone -----------------------------------------------------
  function tone(freq, t, dur, type, gain, sweepTo) {
    if (!freq) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (sweepTo) osc.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
    // little chiptune envelope
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  // --- noise burst (percussion / hit) -----------------------------------
  let noiseBuf = null;
  function noise(t, dur, gain, hp) {
    if (!noiseBuf) {
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const g = ctx.createGain();
    const f = ctx.createBiquadFilter();
    f.type = "highpass";
    f.frequency.value = hp || 800;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t);
    src.stop(t + dur);
  }

  // ----------------------------------------------------------------------
  // Songs. Each is { bpm, lead:[], bass:[], drums:[] }
  // lead/bass strings are "Note:beats" or "-:beats" for rest.
  // drums string chars: x=kick, o=hat, .=rest, one char per half-beat.
  // ----------------------------------------------------------------------
  const SONGS = {
    overworld: {
      bpm: 132,
      lead: [
        "E5:1","G5:1","A5:1","B5:1","A5:1","G5:1","E5:2",
        "D5:1","E5:1","G5:1","E5:1","D5:2",
        "C5:1","E5:1","G5:1","A5:1","G5:1","E5:1","C5:2",
        "D5:1","G4:1","B4:1","D5:1","C5:2"
      ],
      bass: [
        "C3:2","G3:2","A3:2","E3:2",
        "F3:2","C3:2","G3:2","G2:2",
        "C3:2","G3:2","A3:2","E3:2",
        "F3:2","G3:2","C3:4"
      ],
      drums: "x.o.x.o.x.o.x.o.x.o.x.o.x.o.xoxo"
    },
    battle: {
      bpm: 150,
      lead: [
        "A4:0.5","A4:0.5","C5:0.5","E5:0.5","A5:1","G5:0.5","E5:0.5",
        "F5:0.5","E5:0.5","D5:0.5","C5:0.5","B4:1",
        "A4:0.5","A4:0.5","C5:0.5","E5:0.5","A5:1","B5:0.5","A5:0.5",
        "E5:0.5","F5:0.5","E5:0.5","D5:0.5","C5:1"
      ],
      bass: [
        "A2:1","A2:1","C3:1","E3:1",
        "F2:1","F2:1","G2:1","G2:1",
        "A2:1","A2:1","C3:1","E3:1",
        "F2:1","G2:1","A2:1","E2:1"
      ],
      drums: "x.oxx.oxx.oxx.oxx.oxx.oxx.oxxoxo"
    },
    victory: {
      bpm: 140, loop: false,
      lead: ["C5:0.5","E5:0.5","G5:0.5","C6:1","G5:0.5","C6:1.5"],
      bass: ["C3:1","G3:1","C3:1","C3:1"],
      drums: "x.x.x.xo"
    }
  };

  let current = null;          // song key
  let timer = null;            // scheduler interval
  let nextTime = 0;            // next note time
  let step = { lead: 0, bass: 0, drum: 0 };
  let elapsed = { lead: 0, bass: 0 };

  function parseDur(tok) { return parseFloat(tok.split(":")[1]); }
  function noteOf(tok) { return tok.split(":")[0]; }

  function scheduler() {
    const song = SONGS[current];
    if (!song) return;
    const beat = 60 / song.bpm;
    const ahead = 0.2;

    while (nextTime < ctx.currentTime + ahead) {
      // lead channel
      schedChannel(song.lead, "lead", beat, "square", 0.16);
      // bass channel
      schedChannel(song.bass, "bass", beat, "triangle", 0.26);
      // advance the master clock by a 16th note grid
      const grid = beat / 2;
      // drums on the half-beat grid
      const dc = song.drums[step.drum % song.drums.length];
      if (dc === "x") noise(nextTime, 0.12, 0.5, 200);
      else if (dc === "o") noise(nextTime, 0.05, 0.2, 4000);
      step.drum++;
      nextTime += grid;
    }
  }

  function schedChannel(seq, key, beat, type, gain) {
    // play note if we've reached its start time within the grid window
    if (elapsed[key] <= 0) {
      const tok = seq[step[key] % seq.length];
      const f = NOTE[noteOf(tok)] || 0;
      const dur = parseDur(tok) * beat;
      if (f) tone(f, nextTime, Math.max(0.08, dur * 0.9), type, gain);
      elapsed[key] = parseDur(tok) * 2; // in half-beat grid units
      step[key]++;
    }
    elapsed[key] -= 1;
  }

  function play(key) {
    ensure();
    if (current === key && timer) return;
    stop();
    current = key;
    step = { lead: 0, bass: 0, drum: 0 };
    elapsed = { lead: 0, bass: 0 };
    nextTime = ctx.currentTime + 0.05;
    if (!muted) timer = setInterval(scheduler, 40);
  }

  function stop() {
    if (timer) { clearInterval(timer); timer = null; }
    current = null;
  }

  function toggleMute() {
    ensure();
    muted = !muted;
    if (muted) {
      master.gain.value = 0;
      if (timer) { clearInterval(timer); timer = null; }
    } else {
      master.gain.value = 0.22;
      if (current) play(current);
    }
    return muted;
  }

  // --- sound effects -----------------------------------------------------
  const sfx = {
    select() { resume(); if (muted) return; tone(NOTE["A5"], ctx.currentTime, 0.06, "square", 0.2); },
    confirm() { resume(); if (muted) return; const t = ctx.currentTime; tone(NOTE["E5"], t, 0.06, "square", 0.2); tone(NOTE["A5"], t + 0.06, 0.08, "square", 0.2); },
    back() { resume(); if (muted) return; tone(NOTE["A4"], ctx.currentTime, 0.08, "square", 0.18, NOTE["E4"]); },
    bump() { resume(); if (muted) return; tone(NOTE["C3"], ctx.currentTime, 0.07, "square", 0.18); },
    hit() { resume(); if (muted) return; noise(ctx.currentTime, 0.14, 0.5, 600); },
    superHit() { resume(); if (muted) return; const t = ctx.currentTime; noise(t, 0.2, 0.6, 400); tone(NOTE["G3"], t, 0.18, "square", 0.2, NOTE["G2"]); },
    faint() { resume(); if (muted) return; tone(NOTE["A4"], ctx.currentTime, 0.5, "square", 0.2, NOTE["A2"]); },
    catch() { resume(); if (muted) return; const t = ctx.currentTime; [0,0.12,0.24].forEach(d => tone(NOTE["E5"], t+d, 0.08, "square", 0.18)); },
    encounter() { resume(); if (muted) return; const t = ctx.currentTime; for (let i=0;i<6;i++) tone(NOTE["A5"], t+i*0.06, 0.05, "square", 0.18, NOTE["E5"]); },
    heal() { resume(); if (muted) return; const t = ctx.currentTime; ["C5","E5","G5","C6"].forEach((n,i)=>tone(NOTE[n], t+i*0.07, 0.1, "triangle", 0.22)); },
    levelup() { resume(); if (muted) return; const t = ctx.currentTime; ["C5","E5","G5","C6","E6"].forEach((n,i)=>tone(NOTE[n], t+i*0.08, 0.12, "square", 0.2)); }
  };

  return { play, stop, toggleMute, resume, sfx, isMuted: () => muted };
})();
