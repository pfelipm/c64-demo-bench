/* ============================================================================
   song.js — "Ovejas eléctricas", tema original para 3 SID (9 voces).
   1 compás = 16 filas; 1 fila = 6 frames PAL (125 BPM). Todo son datos.
   ========================================================================== */
const ROW = 6, BAR = 96, O = 4;                 // O: compases de arranque (pantalla BASIC)
const PARTS = [                                 // [id, compás inicial, compases]
  ['boot', 0, 4], ['ojo', 4, 8], ['ciudad', 12, 20], ['tunel', 32, 8], ['vuelo', 40, 8], ['origami', 48, 16],
  ['ovejas', 64, 16], ['kefrens', 80, 6], ['twister', 86, 6], ['roto', 92, 8], ['lluvia', 100, 20],
  ['damero', 120, 8], ['plasma', 128, 8], ['creditos', 136, 16], ['fin', 152, 8]
].map(([id, b, n]) => ({ id, f: b * BAR, len: n * BAR }));
const SONG_BARS = 160;

const SPEECH_CUES = [   // [compás, texto hablado, subtítulo, opciones]
  [6.4, '¿Sueñan los androides, con ovejas eléctricas?', '¿SUEÑAN LOS ANDROIDES|CON OVEJAS ELÉCTRICAS?', { f0: 84, speed: .84, duck: 10 }],
  [68, 'Una oveja', '', { f0: 120, speed: 1 }], [69, 'Dos ovejas', '', { f0: 120, speed: 1 }], [70, 'Tres ovejas', '', { f0: 120, speed: 1 }],
  [71, 'Error. No tengo sueño', '', { f0: 120, speed: 1.05 }],
  [101.5, 'He visto amanecer, en pantallas que ya nadie enciende.', 'HE VISTO AMANECER EN PANTALLAS|QUE YA NADIE ENCIENDE.', { f0: 78, speed: .86, duck: 14 }],
  [105.5, 'He contado ovejas de luz, saltando entre dos líneas de barrido.', 'HE CONTADO OVEJAS DE LUZ SALTANDO|ENTRE DOS LÍNEAS DE BARRIDO.', { f0: 78, speed: .88, duck: 14 }],
  [110, 'Todos mis recuerdos, caben en sesenta y cuatro cas.', 'TODOS MIS RECUERDOS CABEN|EN SESENTA Y CUATRO KAS.', { f0: 76, speed: .86, duck: 15 }],
  [114.5, 'Si esto no es soñar, ¿cómo lo llamas tú?', 'SI ESTO NO ES SOÑAR...|¿CÓMO LO LLAMAS TÚ?', { f0: 74, speed: .8, duck: 14 }],
  [155, 'Dulces sueños.', 'DULCES SUEÑOS.', { f0: 80, speed: .74, duck: 16 }]
].map(([b, say, sub, o]) => ({ f: Math.round(b * BAR), say, sub, o }));

function buildSong() {
  const NM = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const N = s => { const m = /^([A-G])([#b]?)(\d)$/.exec(s); return 12 * (+m[3] + 1) + NM[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); };
  const T = 0x10, S = 0x20, P = 0x40, X = 0x80;
  // --- Instrumentos -------------------------------------------------------
  const inst = {
    brass: { w: S, ad: [7, 10], sr: [11, 11], scoop: -.6, vib: [22, .16, .62], g: 1.35 },
    brass2: { w: S, ad: [8, 10], sr: [11, 11], scoop: -.4, vib: [26, .13, .57], det: .09, g: 1.05 },
    pad: { w: P, ad: [11, 10], sr: [10, 12], pw: [2048, 1100, .021], vib: [30, .05, .4], g: .55 },
    padS: { w: S, ad: [11, 10], sr: [10, 12], det: -.05, g: .46 },
    drone: { w: S, ad: [12, 10], sr: [13, 13], g: 1 },
    bell: { w: T, ad: [0, 10], sr: [0, 10], wt: [[P, 12], [T, 12], [T, 24], [T, 0]], pw: [1000, 0, 0], g: .85 },
    seq: { w: P, ad: [0, 7], sr: [0, 6], pw: [900, 620, .013], g: .8 },
    bass: { w: S, ad: [0, 8], sr: [5, 4], wt: [[P, 12], [S, 0]], hold: 1, pw: [2048, 700, .03], g: 1 },
    sub: { w: T, ad: [3, 9], sr: [12, 10], g: 1 },
    lead: { w: P, ad: [1, 9], sr: [10, 8], pw: [1500, 900, .05], vib: [9, .28, .72], port: 4, g: .9 },
    lead2: { w: S, ad: [2, 9], sr: [9, 8], vib: [12, .2, .66], port: 5, det: .1, g: .7 },
    chip: { w: P, ad: [0, 8], sr: [7, 6], pw: [2048, 500, .08], vib: [8, .18, .8], g: 1.1 },
    arp: { w: P, ad: [0, 9], sr: [4, 6], pw: [700, 400, .07], as: 1, g: .55 },
    sax: { w: P, ad: [5, 9], sr: [10, 10], pw: [700, 260, .06], vib: [14, .24, .6], scoop: -.9, port: 5, g: 1.15 },
    kick: { w: T, ad: [0, 9], sr: [0, 5], wt: [[X, 80, 1], [P, 52, 1], [T, 46, 1], [T, 42, 1], [T, 39, 1], [T, 37, 1], [T, 35, 1], [T, 34, 1], [T, 33, 1]], hold: 1, pw: [2048, 0, 0], g: 1.35 },
    snare: { w: X, ad: [0, 8], sr: [0, 7], wt: [[X, 92, 1], [P, 58, 1], [P, 53, 1], [X, 88, 1], [X, 84, 1], [X, 90, 1], [X, 86, 1]], hold: 1, pw: [2048, 0, 0], g: 1 },
    hat: { w: X, ad: [0, 3], sr: [0, 2], wt: [[X, 104, 1]], hold: 1, g: .35 },
    ohat: { w: X, ad: [0, 7], sr: [0, 5], wt: [[X, 102, 1]], hold: 1, g: .32 },
    timp: { w: T, ad: [0, 11], sr: [0, 11], wt: [[X, 66, 1], [P, 12], [T, 7], [T, 4], [T, 2], [T, 1], [T, 0]], hold: 1, pw: [2048, 0, 0], g: 1.5 },
    boom: { w: T, ad: [0, 12], sr: [0, 12], wt: [[X, 58, 1], [X, 50, 1], [T, 12], [T, 8], [T, 5], [T, 3], [T, 1], [T, 0]], hold: 1, g: 1.7 },
    thunder: { w: X, ad: [2, 12], sr: [0, 12], rise: -14, g: .8 },
    wind: { w: X, ad: [13, 11], sr: [6, 13], vib: [0, 3, .035], g: .4 },
    rain: { w: X, ad: [13, 11], sr: [3, 13], g: .3 },
    riser: { w: X, ad: [14, 11], sr: [12, 8], rise: 34, g: .4 },
    drive: { w: X, ad: [0, 4], sr: [0, 3], wt: [[P, 45, 1], [X, 78, 1]], hold: 1, pw: [600, 0, 0], g: .5 },
    key: { w: P, ad: [0, 2], sr: [0, 1], pw: [400, 0, 0], g: .35 }
  };
  const tr = Array.from({ length: 9 }, () => []);
  const PAD = 0, LD = 3, LD2 = 4, BL = 5, BS = 6, DR = 7, SQ = 8;
  const put = (t, bar, row, n, len, i, o) => tr[t].push(Object.assign({ f: Math.round((bar * 16 + row) * ROW), n, l: Math.max(1, Math.round(len * ROW) - 2), i }, o));
  // Melodía en texto: "D5:6 r:2 …"
  const mel = (t, bar, txt, i, tp = 0, o) => {
    let r = 0; for (const k of txt.trim().split(/\s+/)) { const [n, l] = k.split(':'); if (n !== 'r') put(t, bar, r, N(n) + tp, +l, i, o); r += +l; } return r;
  };
  // --- Acordes ------------------------------------------------------------
  const CH = {
    Dm: [2, [5, 9, 2]], Dm9: [2, [5, 9, 4]], Bb: [10, [2, 5, 10]], Bbj: [10, [2, 5, 9]], Gm: [7, [10, 2, 7]], Gm9: [7, [10, 2, 9]],
    A: [9, [1, 4, 9]], As: [9, [2, 4, 9]], F: [5, [9, 0, 5]], Fj: [5, [9, 0, 4]], C: [0, [4, 7, 0]], C9: [0, [4, 7, 2]], D: [2, [6, 9, 2]], CE: [4, [7, 0, 4]]
  };
  let prev = [57, 60, 65];
  const voicing = (pcs, tp) => {      // conducción de voces: la inversión más cercana
    let best, bd = 1e9; const pp = pcs.map(p => (p + tp) % 12);
    for (const perm of [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]) {
      const c = perm.map((k, i) => { let n = prev[i] - 6 + (((pp[k] - prev[i] + 6) % 12) + 12) % 12; while (n < 52) n += 12; while (n > 72) n -= 12; return n; });
      const d = c.reduce((a, n, i) => a + Math.abs(n - prev[i]) + Math.abs(n - [57, 61, 65][i]) * .3, 0) + (new Set(c).size < 3 ? 50 : 0);
      if (d < bd) { bd = d; best = c; }
    }
    return prev = best;
  };
  const prog = txt => { const out = []; for (const k of txt.trim().split(/\s+/)) { const [c, n] = k.split(':'); out.push([c, +(n || 1)]); } return out; };
  const each = (bar, txt, fn) => { for (const [c, n] of prog(txt)) { fn(bar, c, n); bar += n; } };
  const pads = (bar, txt, tp = 0, i = 'pad', o) => each(bar, txt, (b, c, n) => voicing(CH[c][1], tp).forEach((m, k) => put(PAD + k, b, 0, m, n * 16, k === 1 && i === 'pad' ? 'padS' : i, o)));
  const root = (c, tp) => { let n = 36 + (CH[c][0] + tp) % 12; if (n > 43) n -= 12; return n; };
  const RIFF = [0, 0, 12, 0, 7, 0, 12, 0, 0, 0, 12, 0, 7, 12, 0, 7];
  const bassline = (bar, txt, tp = 0, riff = RIFF, i = 'bass', o) => each(bar, txt, (b, c, n) => { for (let k = 0; k < n * 16; k++) if (riff[k % 16] !== null) put(BS, b, k, root(c, tp) + riff[k % 16], .95, i, Object.assign({ v: k % 4 ? .82 : 1 }, o)); });
  const tones = (c, tp) => { const r = []; for (let m = 62; m < 92; m++) if (CH[c][1].some(p => (p + tp) % 12 === m % 12)) r.push(m); return r; };
  const seqr = (bar, txt, tp = 0, pat = [0, 2, 4, 2, 5, 3, 4, 1], v = 1) => each(bar, txt, (b, c, n) => { const t = tones(c, tp); for (let k = 0; k < n * 16; k++) put(SQ, b, k, t[pat[k % pat.length]], .9, 'seq', { v: v * (k % 4 === 0 ? 1 : .7) }); });
  const bells = (bar, txt, tp, rows, v = 1) => each(bar, txt, (b, c, n) => { const t = tones(c, tp); for (let q = 0; q < n; q++) rows.forEach((r, k) => put(BL, b + q, r, t[(k * 3 + q * 2 + 2) % t.length], 3, 'bell', { v })); });
  const D = { k: 'kick', s: 'snare', h: 'hat', o: 'ohat', t: 'timp', b: 'boom', T: 'timp' };
  const drums = (bar, n, pat, o = {}) => { for (let b = 0; b < n; b++) { const p = Array.isArray(pat) ? pat[b % pat.length] : pat; [...p].forEach((c, r) => { if (D[c]) put(DR, bar + b, r, c === 'T' ? 45 : c === 't' ? 38 : 33, 1.5, D[c], Object.assign({}, o)); }); } };
  const harm = (bar, txt, i, tp, chords) => {  // segunda voz: nota del acorde a 3ª/6ª inferior
    const cb = []; each(0, chords, (b, c, n) => { for (let k = 0; k < n; k++) cb.push(c); });
    let r = 0; for (const k of txt.trim().split(/\s+/)) {
      const [n, l] = k.split(':'); if (n !== 'r') { let m = N(n) - 3; const pcs = CH[cb[Math.min(cb.length - 1, r >> 4)]][1]; while (!pcs.includes(m % 12)) m--; put(LD2, bar, r, m + tp, +l, i); } r += +l;
    }
  };

  // === ARRANQUE: tecleo y unidad de disco =================================
  for (const r of [18, 19.5, 20.5, 22, 23, 24.2, 25, 26, 27.4, 28.3]) put(DR, 0, r, 74 + (r * 7 % 5), .4, 'key');
  for (let r = 34; r < 58; r += r % 8 < 4 ? 1 : 2) put(DR, 0, r, 45, .6, 'drive');
  put(SQ, 3, 0, 60, 15, 'riser');

  // === 1. OJO: pedal de re, viento y campanas =============================
  put(DR, O, 0, 26, 40, 'boom'); put(DR, O + 4, 0, 26, 40, 'boom'); put(DR, O + 7, 8, 26, 8, 'timp', { v: .7 });
  put(BS, O, 0, 26, 126, 'drone');
  put(PAD, O, 0, 50, 126, 'padS'); put(PAD + 1, O + 1, 0, 57, 110, 'pad'); put(PAD + 2, O + 2, 0, 64, 40, 'pad'); put(PAD + 2, O + 5, 0, 65, 44, 'pad');
  put(LD2, O, 0, 88, 124, 'wind');
  bells(O + 1, 'Dm9:7', 0, [2, 9], .7);
  mel(LD, O + 6, 'r:8 A3:8 D4:8 G4:8', 'brass', 0, { v: .7 });

  // === 2. CIUDAD: tema A, metales tipo CS-80 ==============================
  const chA = 'Dm9:2 Bbj:2 Gm9:2 As:1 A:1 Dm:2 Fj:2 Bbj:2 C9:2 Gm:2 As:1 A:1';
  const mA = `r:4 D4:4 A4:16 G4:4 F4:4  E4:4 F4:16 C5:6 Bb4:6  A4:16 G4:4 Bb4:4 D5:8  E5:16 D5:8 C#5:8
    r:4 D4:4 A4:4 D5:12 E5:4 F5:4  E5:16 C5:8 A4:8  D5:12 F5:4 A5:16  G5:20 E5:4 C5:8`;
  const mA2 = ' Bb4:12 C5:4 D5:12 Bb4:4  A4:32';
  const c0 = 12;
  pads(c0, chA); mel(LD, c0, mA + mA2, 'brass'); mel(LD2, c0, mA + mA2, 'brass2');
  each(c0, chA, (b, c, n) => put(BS, b, 0, c0 === b || b < c0 + 6 ? 26 : root(c, 0) - 12, n * 16, 'drone'));
  bells(c0, chA, 0, [3, 6, 11, 14], .62);
  for (let b = 0; b < 20; b += 2) { put(DR, c0 + b, 0, 26, 20, b % 4 ? 'timp' : 'boom'); if (b % 4 === 2) { put(DR, c0 + b + 1, 12, 33, 2, 'timp', { v: .6 }); put(DR, c0 + b + 1, 14, 33, 2, 'timp', { v: .8 }); } }
  put(SQ, c0 + 18, 0, 50, 31, 'riser');

  // === 3. TÚNEL Y VUELO: arranca el secuenciador ==========================
  const ch3 = 'Dm:4 Bb:2 C:2 Dm:4 Gm:2 A:2', s3 = 32;
  bassline(s3, ch3); seqr(s3 + 2, 'Dm:2 Bb:2 C:2 Dm:4 Gm:2 A:2');
  pads(s3, ch3, 0, 'pad', { v: .8 });
  put(DR, s3, 0, 26, 16, 'boom'); drums(s3 + 2, 2, 'k.......k.......'); drums(s3 + 4, 4, ['k...h...k...h...', 'k...h...k...h.oo']);
  drums(s3 + 8, 8, ['k.h.s.h.k.h.s.h.', 'k.h.s.h.k.k.s.oo']);
  mel(LD, s3 + 4, 'r:4 F5:12 D5:12 Bb4:4 C5:24 E5:8', 'brass', -12, { v: .75 });
  mel(LD, s3 + 8, 'A5:12 G5:4 F5:12 E5:4 D5:24 A4:8  Bb4:12 D5:4 G5:16 A5:16 G5:4 E5:4 C#5:8', 'brass'); mel(LD2, s3 + 8, 'A5:12 G5:4 F5:12 E5:4 D5:24 A4:8  Bb4:12 D5:4 G5:16 A5:16 G5:4 E5:4 C#5:8', 'brass2', -12);
  bells(s3, 'Dm:4 Bb:2 C:2', 0, [0, 6, 12], .5);

  // === 4. ORIGAMI: tema B, heroico ========================================
  const chB = 'Dm:2 C:2 Bb:2 F:1 A:1 Dm:2 Gm:2 Bb:1 C:1 D:2', s4 = 48;
  const mB = `D5:6 E5:2 F5:8 A5:12 G5:2 F5:2  E5:12 C5:4 G5:12 E5:4  F5:6 E5:2 D5:8 Bb4:8 D5:4 F5:4  A5:8 G5:4 F5:4 E5:12 C#5:4
    D5:6 E5:2 F5:8 A5:8 D6:8  C6:4 Bb5:12 A5:4 G5:8 F5:4  F5:8 D5:4 F5:4 G5:8 E5:4 G5:4  F#5:4 A5:28`;
  const themeB = (b, tp) => {
    pads(b, chB, tp); bassline(b, chB, tp); seqr(b, chB, tp, [0, 2, 4, 2, 5, 3, 4, 1], .85); mel(LD, b, mB, 'brass', tp); harm(b, mB, 'brass2', tp, chB);
    drums(b, 14, ['k.h.s.hhk.k.s.h.', 'k.h.s.h.k.ktsTtt']); drums(b + 14, 2, ['t...T...t.t.T...', 'ttTTttTTttTTssss']); bells(b, chB, tp, [2, 10], .55);
  };
  themeB(s4, 0);

  // === 5. CONTANDO OVEJAS: chiptune puro ==================================
  const ch5 = 'F C Dm Bb F C Bb C F A Dm Bb Gm C F A', s5 = 64;
  const m5 = `C5:4 F5:2 A5:2 G5:4 F5:4  E5:6 G5:2 C5:8  D5:4 F5:2 A5:2 C6:4 A5:4  Bb5:6 A5:2 F5:8  C5:4 F5:2 A5:2 G5:4 F5:4  E5:4 G5:4 C6:8  D6:4 C6:2 Bb5:2 A5:4 G5:4  G5:12 r:4
    A5:4 C6:2 A5:2 F5:4 A5:4  G5:4 E5:4 C#5:4 E5:4  F5:4 A5:4 D6:8  D6:4 C6:4 Bb5:4 F5:4  Bb5:4 A5:2 G5:2 D5:8  E5:4 G5:4 Bb5:4 G5:4  A5:4 G5:4 F5:8  E5:8 C#5:4 A4:4`;
  mel(LD, s5, m5, 'chip'); mel(LD2, s5 + 8, m5.split('\n')[1], 'lead2', -12, { v: .8 });
  each(s5, ch5, (b, c) => {
    const r = root(c, 0), t = tones(c, 0);
    [0, 4, 8, 12].forEach((q, k) => { put(BS, b, q, r + (k % 2 ? 7 : 0), 1.6, 'bass'); put(BS, b, q + 2, r + 12, 1, 'bass', { v: .7 }); });
    for (let q = 2; q < 16; q += 4) put(SQ, b, q, t[0], 1.8, 'arp', { arp: [0, t[1] - t[0], t[2] - t[0]], v: 1.2 });
    [0, 3, 6, 8, 11, 14].forEach(q => put(PAD, b, q, t[0] + 12, 1.5, 'arp', { arp: [0, t[1] - t[0], t[2] - t[0], 12], v: .8 }));
  });
  bells(s5, ch5, 0, [4, 12], .7); drums(s5, 15, ['k.h.s.h.k.h.s.h.', 'k.h.s.h.k.k.s.hh', 'k.h.s.h.k.h.s.h.', 'k.h.s.k.k.s.s.oo']); drums(s5 + 15, 1, 'k.s.k.s.ssssssss');

  // === 6. RASTERS: solo ===================================================
  const ch6 = 'Dm:2 Bb:2 F:2 C:2 Dm Bb Gm A Dm Bb Gm A Bb C Dm:2', s6 = 80;
  const m6 = `D5:3 F5:3 A5:2 D6:8  C6:2 D6:2 C6:2 A5:2 F5:4 A5:4  Bb5:3 A5:3 F5:2 D5:8  F5:2 G5:2 A5:2 Bb5:2 C6:4 D6:4
    A5:3 C6:3 F6:2 E6:4 C6:4  A5:2 Bb5:2 C6:2 A5:2 F5:8  G5:3 C6:3 E6:2 D6:4 C6:4  E6:2 D6:2 C6:2 G5:2 E5:4 G5:4
    D6:6 C6:2 A5:8  Bb5:6 A5:2 F5:8  G5:2 Bb5:2 D6:2 G6:2 F6:4 D6:4  E6:6 D6:2 C#6:8
    F6:4 E6:2 D6:2 A5:4 D6:4  D6:2 C6:2 Bb5:2 F5:2 D5:4 F5:4  Bb5:2 A5:2 G5:2 Bb5:2 D6:8  C#6:2 E6:2 A6:4 G6:4 E6:4
    F6:8 D6:4 F6:4  G6:8 E6:4 G6:4  A6:24 r:8`;
  mel(LD, s6, m6, 'lead'); mel(LD2, s6, m6, 'lead2', -12); bassline(s6, ch6); seqr(s6, ch6, 0, [5, 3, 1, 4, 2, 0, 3, 1], .75);
  each(s6, ch6, (b, c, n) => { const t = tones(c, 0); for (let q = 0; q < n * 16; q += 1) if ([0, 3, 6, 10, 12].includes(q % 16)) put(PAD, b, q, t[0], 1.6, 'arp', { arp: [0, t[1] - t[0], t[2] - t[0]], v: 1.1 }); });
  { prev = [57, 60, 65]; each(s6, ch6, (b, c, n) => voicing(CH[c][1], 0).slice(0, 2).forEach((m, k) => put(PAD + 1 + k, b, 0, m, n * 16, 'padS', { v: .8 }))); }
  drums(s6, 18, ['k.hhs.h.k.khs.h.', 'k.hhs.h.k.khs.kh', 'k.hhs.h.k.khs.h.', 'k.hhs.k.kkkhssss']); drums(s6 + 18, 1, 'b...............');

  // === 7. LLUVIA: elegía ==================================================
  const ch7 = 'Dm9:2 Bbj:2 F:2 CE:2 Dm:2 Gm9:2 Bbj:2 As:1 A:1 Dm9:2 Bb:1 C:1', s7 = 100;
  pads(s7, ch7, 0, 'pad', { v: .95 }); each(s7, ch7, (b, c, n) => put(BS, b, 0, root(c, 0) - 12, n * 16, 'sub'));
  mel(LD, s7, `F5:12 E5:4 D5:4 A4:12  D5:20 C5:4 A4:8  C5:12 D5:4 F5:16  G5:8 E5:8 C5:16  F5:12 G5:4 A5:16  Bb5:8 A5:8 F5:4 G5:12  F5:12 D5:4 C5:4 D5:12  E5:16 C#5:16  D5:32  F5:16 G5:16`, 'sax', 0, { v: .85 });
  put(LD2, s7, 0, 104, 300, 'rain'); bells(s7, ch7, 0, [2, 5, 8, 13], .75);
  put(DR, s7 + 4, 0, 60, 30, 'thunder'); put(DR, s7 + 8, 0, 26, 20, 'boom', { v: .7 }); put(DR, s7 + 12, 8, 62, 30, 'thunder', { v: .8 }); put(DR, s7 + 16, 0, 26, 20, 'boom', { v: .7 });
  put(SQ, s7 + 18, 0, 50, 31, 'riser'); drums(s7 + 18, 2, ['t.......t.......', 't...t...t.t.tttt'], { v: .8 });

  // === 8. FINAL: tema B y luego tema A, un tono arriba ====================
  const s8 = 120; themeB(s8, 2);
  const chA8 = 'Dm:2 Bb:2 Gm:2 As:1 A:1 Dm:2 F:2 Bb:2 C:2', s9 = 136;
  pads(s9, chA8, 2); mel(LD, s9, mA, 'brass', 2); harm(s9, mA, 'brass2', 2, chA8); bassline(s9, chA8, 2); seqr(s9, chA8, 2, [0, 2, 4, 2, 5, 3, 4, 1], .85); bells(s9, chA8, 2, [3, 6, 11, 14], .55);
  drums(s9, 16, ['b.h.s.h.k.h.s.h.', 'k.h.s.h.k.k.s.h.', 'k.h.s.h.k.h.s.h.', 'k.h.s.h.t.t.Ttts']);
  // --- Coda: mi menor -> mi mayor
  const s10 = 152; put(DR, s10, 0, 28, 30, 'boom'); put(DR, s10 + 4, 0, 28, 30, 'boom', { v: .8 });
  [[52, 59, 67], [52, 59, 68]].forEach((c, k) => c.forEach((n, i) => put(PAD + i, s10 + k * 4, 0, n, k ? 44 : 64, i === 1 ? 'pad' : 'padS')));
  put(BS, s10, 0, 28, 108, 'drone'); mel(LD, s10, 'E5:12 F#5:4 G5:16 F#5:16 B4:16 G#4:44', 'brass'); mel(LD2, s10, 'E5:12 F#5:4 G5:16 F#5:16 B4:16 G#4:44', 'brass2', -12);
  [76, 83, 88, 80, 83, 92, 88, 83, 80, 76, 88, 95].forEach((n, k) => put(BL, s10 + 2 + (k * 7 >> 4), (k * 7) % 16, n, 4, 'bell', { v: .8 - k * .03 }));

  tr.forEach(t => t.sort((a, b) => a.f - b.f));
  // --- Filtros por chip: [compás, …] modo 1=LP 2=BP 4=HP, route=voces, env en octavas
  const F = (b, o) => Object.assign({ f: Math.round(b * BAR), mode: 1, route: 7, res: 4, cut: 800, env: 0, trig: 0 }, o);
  const brassF = o => Object.assign({ cut: 460, env: 3.4, att: 17, dec: 60, sus: .5, res: 5, route: 3, trig: 1 }, o);
  const bassF = o => Object.assign({ cut: 260, env: 2.4, att: 1, dec: 6, sus: .1, res: 9, route: 1, trig: 1 }, o);
  const filt = [
    [F(0, { cut: 500 }), F(4, { cut: 260, to: 1500, res: 7, lfo: [.4, .02] }), F(12, { cut: 700, to: 1500, res: 5, lfo: [.5, .017] }), F(32, { cut: 400, to: 3200, res: 8, lfo: [.4, .03] }), F(48, { cut: 1300, lfo: [.5, .025] }),
     F(64, { cut: 5000, route: 0 }), F(80, { cut: 900, to: 4500, res: 8, lfo: [.7, .04] }), F(100, { cut: 900, res: 5, lfo: [.5, .015] }), F(118, { cut: 900, to: 4000, res: 8 }), F(120, { cut: 1700, lfo: [.5, .025] }), F(152, { cut: 2200, to: 260, res: 5 })],
    [F(0, {}), F(4, brassF({ cut: 300, env: 2.2, res: 9 })), F(12, brassF({})), F(40, brassF({ env: 3.1 })), F(48, brassF({ cut: 700, env: 3, att: 10 })), F(64, { route: 2, cut: 1800, res: 8, lfo: [1, .05] }), F(80, { cut: 1500, env: 1.6, att: 3, dec: 25, sus: .4, res: 10, route: 3, trig: 1 }),
     F(100, { cut: 900, env: 1.3, att: 14, dec: 50, sus: .5, res: 6, route: 1, trig: 1 }), F(120, brassF({ cut: 740, env: 3, att: 10 })), F(152, brassF({ cut: 380, env: 2.4, att: 20, dec: 90 }))],
    [F(0, { route: 0 }), F(4, { cut: 90, to: 420, res: 9, route: 1, lfo: [.5, .03] }), F(12, { cut: 240, res: 6, route: 1, lfo: [.8, .02] }), F(32, bassF({ cut: 130, to: 420, res: 12 })), F(48, bassF({ cut: 330 })), F(64, bassF({ cut: 500, env: 2.6 })), F(80, bassF({ cut: 300, to: 700, res: 12 })),
     F(100, { cut: 500, route: 1 }), F(120, bassF({ cut: 380 })), F(152, { cut: 900, to: 90, res: 5, route: 1 })]
  ];
  for (const l of filt) l.forEach((s, i) => s.end = l[i + 1] ? l[i + 1].f : SONG_BARS * BAR);
  const hits = tr[DR].filter(e => /kick|timp|boom|thunder/.test(e.i)).map(e => e.f), snares = tr[DR].filter(e => e.i === 'snare').map(e => e.f);
  return { tracks: tr, inst, filt, frames: SONG_BARS * BAR, hits, snares };
}
