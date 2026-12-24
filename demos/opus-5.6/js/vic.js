/* ============================================================================
   vic.js — "VIC-II" imaginario: framebuffer indexado de 384x272 (PAL visible,
   bordes incluidos), 16 colores fijos, sin transparencias ni suavizado.
   ========================================================================== */
const W = 384, H = 272, BX = 32, BY = 36;       // ventana de 320x200 dentro del borde
const PAL = ['#000000', '#ffffff', '#813338', '#75cec8', '#8e3c97', '#56ac4d', '#2e2c9b', '#edf171',
  '#8e5029', '#553800', '#c46c71', '#4a4a4a', '#7b7b7b', '#a9ff9f', '#706deb', '#b2b2b2'];
const PAL32 = new Uint32Array(PAL.map(c => { const n = parseInt(c.slice(1), 16); return (255 << 24 | (n & 255) << 16 | (n >> 8 & 255) << 8 | n >> 16) >>> 0; }));
const V = new Uint8Array(W * H);
// Rampas de luminancia clásicas de la escena
const R = {
  blue: [0, 6, 11, 4, 14, 3, 13, 1], ice: [0, 0, 6, 6, 14, 3, 1], fire: [0, 9, 2, 8, 10, 7, 1], amber: [0, 9, 8, 10, 7, 1],
  grey: [0, 11, 12, 15, 1], green: [0, 9, 11, 5, 13, 1], pink: [0, 6, 4, 10, 15, 1], dusk: [0, 6, 4, 2, 8, 10, 7],
  neon: [0, 6, 4, 14, 3, 1], metal: [11, 12, 15, 1, 15, 12, 11], gold: [9, 8, 10, 7, 1, 7, 10, 8, 9], rain: [2, 8, 10, 7, 13, 5, 3, 14, 6, 4]
};
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => (t = clamp(t, 0, 1), t * t * (3 - 2 * t)), mod = (a, n) => ((a % n) + n) % n;
const SIN = (a) => Math.sin(a * Math.PI * 2);
function rng(s) { return () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; }
const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const noise = (x, y) => { const a = Math.floor(x), b = Math.floor(y), u = smooth(x - a), v = smooth(y - b); return lerp(lerp(hash(a, b), hash(a + 1, b), u), lerp(hash(a, b + 1), hash(a + 1, b + 1), u), v); };
const dith = (ramp, v, x, y) => { const n = ramp.length - 1, k = clamp(v, 0, .9999) * n + BAY[(y & 3) << 2 | (x & 3)]; return ramp[k | 0]; };

const cls = c => V.fill(c);
const px = (x, y, c) => { x |= 0; y |= 0; if (x >= 0 && x < W && y >= 0 && y < H) V[y * W + x] = c; };
function rect(x, y, w, h, c) { x |= 0; y |= 0; w |= 0; h |= 0; const x1 = Math.min(W, x + w); x = Math.max(0, x); if (x1 <= x) return; for (let j = Math.max(0, y); j < Math.min(H, y + h); j++) V.fill(c, j * W + x, j * W + x1); }
function border(c) { rect(0, 0, W, BY, c); rect(0, BY + 200, W, H, c); rect(0, BY, BX, 200, c); rect(BX + 320, BY, BX, 200, c); }
function line(x0, y0, x1, y1, c) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0 || 1; for (let i = 0; i <= n; i++) px(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, c); }
/* Polígono convexo/cóncavo relleno; col puede ser índice o función (x,y) */
function poly(pts, col, y0 = 0, y1 = H) {
  let a = 1e9, b = -1e9; for (const p of pts) { a = Math.min(a, p[1]); b = Math.max(b, p[1]); }
  const fn = typeof col === 'function';
  for (let y = Math.max(y0, Math.ceil(a - .5)); y <= Math.min(y1 - 1, Math.floor(b)); y++) {
    const xs = [], yc = y + .5; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; if ((p[1] <= yc) !== (q[1] <= yc)) xs.push(p[0] + (yc - p[1]) * (q[0] - p[0]) / (q[1] - p[1])); }
    xs.sort((m, n) => m - n);
    for (let i = 0; i + 1 < xs.length; i += 2) { const s = Math.max(0, Math.round(xs[i])), e = Math.min(W, Math.round(xs[i + 1])); if (fn) for (let x = s; x < e; x++) V[y * W + x] = col(x, y); else if (e > s) V.fill(col, y * W + s, y * W + e); }
  }
}
const ell = (cx, cy, rx, ry, col) => { const fn = typeof col === 'function'; for (let y = Math.ceil(cy - ry); y <= cy + ry; y++) { if (y < 0 || y >= H) continue; const w = rx * Math.sqrt(Math.max(0, 1 - ((y - cy) / ry) ** 2)); for (let x = Math.max(0, Math.round(cx - w)); x < Math.min(W, Math.round(cx + w)); x++) V[y * W + x] = fn ? col(x, y) : col; } };

/* --- Juego de caracteres 8x8 ------------------------------------------- */
const FONT = {}; (() => {
  const t = `A183C667E666666 B7C66667C66667C C3C66606060663C D786C6666666C78 E7E60607860607E F7E606078606060 G3C66606E66663C H6666667E666666 I3C18181818183C J1E0C0C0C0C6C38 K666C7870786C66 L6060606060607E M63777F6B636363 N66767E7E6E6666 O3C66666666663C P7C66667C606060 Q3C666666663C0E R7C66667C786C66 S3C66603C06663C T7E181818181818 U6666666666663C V66666666663C18 W6363636B7F7763 X66663C183C6666 Y6666663C181818 Z7E060C1830607E
  03C666E7666663C 11818381818187E 23C66060C30607E 33C66061C06663C 4060E1E667F0606 57E607C0606663C 63C66607C66663C 77E660C18181818 83C66663C66663C 93C66663E06663C
  !18181818000018 "66666600000000 *00663CFF3C6600 +0018187E181800 ,00000000181830 -0000007E000000 .00000000001818 /0003060C183060 :00001800001800 ?3C66060C180018 (0C18303030180C )30180C0C0C1830 '060C1800000000 =00007E007E0000 $183E603C067C18 %62660C18306646 #6666FF66FF6666 &3C663C3867663F >70180C060C1870 <0E18306030180E
  ¿1800183060663C ¡18000018181818`;
  for (const k of t.trim().split(/\s+/)) FONT[k[0]] = [...Array(7)].map((_, i) => parseInt(k.substr(1 + i * 2, 2), 16));
  // Las tildes van en dos filas por encima de la letra base
  for (const [k, b, p, q] of [['Ñ', 'N', 0x34, 0x2c], ['Á', 'A', 12, 24], ['É', 'E', 12, 24], ['Í', 'I', 12, 24], ['Ó', 'O', 12, 24], ['Ú', 'U', 12, 24]]) FONT[k] = [p, q, ...FONT[b]];
  FONT[' '] = [0, 0, 0, 0, 0, 0, 0]; FONT['█'] = [255, 255, 255, 255, 255, 255, 255]; FONT['♥'] = [0x36, 0x7f, 0x7f, 0x7f, 0x3e, 0x1c, 8];
})();
function chr(ch, x, y, c) {
  const g = FONT[ch]; if (!g) return; const fn = typeof c === 'function', n = ch === '█' ? 8 : 7;
  for (let j = g.length > 7 ? -2 : 0; j < n; j++) { const b = g[g.length > 7 ? j + 2 : Math.min(6, j)]; if (b) for (let i = 0; i < 8; i++) if (b & (128 >> i)) px(x + i, y + j, fn ? c(x + i, y + j) : c); }
}
function text(s, x, y, c) { for (let i = 0; i < s.length; i++) if (x + i * 8 > -8 && x + i * 8 < W) chr(s[i], x + i * 8, y, c); }
const ctext = (s, y, c) => text(s, W / 2 - s.length * 4, y, c);
function shadowText(s, y, c) { for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1], [2, 2]]) text(s, W / 2 - s.length * 4 + a, y + b, 0); ctext(s, y, c); }

/* Rótulo grande: fuente 8x8 ampliada con Scale2x, contorno y sombra.
   Códigos de píxel: 255 transparente, 254 relleno, 253 brillo, 0 contorno */
function logo(s, times = 2) {
  let w = s.length * 8, h = 10, d = new Uint8Array(w * h);
  [...s].forEach((c, i) => FONT[c].forEach((b, j) => { if (FONT[c].length < 9) j += 2; for (let k = 0; k < 8; k++) if (b & (128 >> k)) d[j * w + i * 8 + k] = 1; }));
  for (let t = 0; t < times; t++) {
    const n = new Uint8Array(w * h * 4), g = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? 0 : d[y * w + x];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const P = g(x, y), A = g(x, y - 1), B = g(x + 1, y), C = g(x - 1, y), D = g(x, y + 1), o = (y * 2) * w * 2 + x * 2;
      n[o] = C === A && C !== D && A !== B ? A : P; n[o + 1] = A === B && A !== C && B !== D ? B : P;
      n[o + w * 2] = D === C && D !== B && C !== A ? C : P; n[o + w * 2 + 1] = B === D && B !== A && D !== C ? D : P;
    }
    d = n; w *= 2; h *= 2;
  }
  const m = 4, W2 = w + m * 2, H2 = h + m * 2, o = new Uint8Array(W2 * H2).fill(255), g = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? 0 : d[y * w + x];
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
    const a = x - m, b = y - m;
    if (g(a, b)) o[y * W2 + x] = !g(a, b - 1) || !g(a - 1, b) ? 253 : 254;
    else if (g(a - 1, b) || g(a + 1, b) || g(a, b - 1) || g(a, b + 1) || g(a - 1, b - 1) || g(a - 2, b - 2) || g(a - 3, b - 3)) o[y * W2 + x] = 0;
  }
  return { w: W2, h: H2, d: o };
}
function drawLogo(L, x, y, col, hi = 1, wob) {
  for (let j = 0; j < L.h; j++) { const dx = wob ? wob(j) | 0 : 0; for (let i = 0; i < L.w; i++) { const c = L.d[j * L.w + i]; if (c === 255) continue; px(x + i + dx, y + j, c === 254 ? col(x + i, j) : c === 253 ? hi : 0); } }
}
/* Sprites a partir de dibujo en texto */
function sprite(rows, map) { const w = Math.max(...rows.map(r => r.length)); return { w, h: rows.length, d: Uint8Array.from(rows.flatMap(r => [...r.padEnd(w, '.')].map(c => c === '.' ? 255 : map[c]))) }; }
function spr(s, x, y, k = 1, flip = false, tint = -1) {
  x = Math.round(x); y = Math.round(y); const w = Math.round(s.w * k), h = Math.round(s.h * k);
  for (let j = 0; j < h; j++) { const Y = y + j; if (Y < 0 || Y >= H) continue; const r = (j / k | 0) * s.w; for (let i = 0; i < w; i++) { const X = x + i; if (X < 0 || X >= W) continue; let q = i / k | 0; if (flip) q = s.w - 1 - q; const c = s.d[r + q]; if (c !== 255) V[Y * W + X] = tint >= 0 ? tint : c; } }
}
const BALL = (() => { const r = {}; for (const [n, ramp] of Object.entries({ ...R, wool: [12, 15, 15, 1, 1], gold2: [8, 10, 7, 7, 1], ice2: [14, 14, 3, 3, 1] })) { const d = new Uint8Array(256).fill(255); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const a = x - 7.5, b = y - 7.5, q = a * a + b * b; if (q < 60) d[y * 16 + x] = q > 50 ? 0 : dith(ramp, .95 - Math.hypot(a + 3, b + 3) / 11, x, y); } r[n] = { w: 16, h: 16, d }; } return r; })();
const SHEEP = [0, 1, 2].map(fr => sprite([
  '.........KKKKK..KKK.........',
  '......KKKWWWWWKKWWWKK.......',
  '....KKWWWWWWWWWWWWWWWKK.....',
  '...KWWWWWWWWWWWWWWWWWWWKKKK.',
  '..KWWWLWWWWWWWLWWWWWWWKBBBBK',
  '..KWWWWWLWWWWWWWWLWWWKBBBBBK',
  '.KWWWWWWWWWWWWWWWWWWWKBBYBBK',
  '.KWWLWWWWWLWWWWWLWWWWKKBBBBBK',
  'KKWWWWWWWWWWWWWWWWWWWWKBBBBBK',
  'CKWWWWWWLWWWWWLWWWWWWWWKBBBK.',
  'C.KLWWWWWWWWWWWWWWWLWWWWKKK..',
  'C.KLLWWWWWLWWWWWWLWWWWLK.....',
  'C..KLLLWWWWWWWWWWWWWLLK......',
  'CC..KLLLLLWWWWWWLLLLKK.......',
  '.C...KKKLLLLLLLLLKKK.........',
  ...[['.......KBK.KBK.KBK.KBK.......', '.......KBK.KBK.KBK.KBK.......', '.......KBK.KBK.KBK.KBK.......', '.......KKK.KKK.KKK.KKK.......'],
    ['......KBK...KBKKBK...KBK.....', '.....KBK...KBK..KBK...KBK....', '....KBK....KK....KBK...KBK...', '....KK............KK....KK...'],
    ['.......KBKBK....KBKBK........', '........KBBK....KBBK.........', '.......KBKBK....KBKBK........', '.......KK.KK....KK.KK........']][fr]
], { K: 0, W: 1, L: 15, B: 11, Y: 3, C: 7 }));
