/* director.js — Compone el frame F: parte activa, transiciones y subtítulos */
let HITS = [], SNARES = [];
const env = (list, F, dec) => { let a = 0, b = list.length; while (a < b) { const m = a + b >> 1; list[m] <= F ? a = m + 1 : b = m; } return a ? Math.exp(-(F - list[a - 1]) / dec) : 0; };
const partAt = F => { let r = PARTS[0]; for (const p of PARTS) if (p.f <= F) r = p; return r; };
function wipe(k, style) {              // k: 0 abierto … 1 negro
  if (k <= 0) return;
  if (style === 0) for (let y = 0; y < H; y++) { if ((y % 16) / 16 < k) V.fill(0, y * W, y * W + W); }
  else if (style === 1) for (let y = 0; y < H; y++) { const w = W * clamp(k * 1.6 - hash(y >> 3, 3) * .6, 0, 1) | 0; if (y >> 3 & 1) V.fill(0, y * W, y * W + w); else V.fill(0, y * W + W - w, y * W + W); }
  else for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (hash(x >> 3, y >> 3) * .7 + (Math.abs(x - 192) / 192) * .3 < k) V[y * W + x] = 0;
}
function drawFrame(F) {
  F = clamp(F | 0, 0, SONG_BARS * BAR - 1); const p = partAt(F), t = F - p.f, i = PARTS.indexOf(p);
  PULSE = env(HITS, F, 7); SNARE = env(SNARES, F, 6);
  PART[p.id](t, p.len, F);
  if (i > 0) wipe(1 - (t + 1) / 14, i % 3);
  if (i > 0 && i < PARTS.length - 1 && p.id !== 'ojo') wipe(1 - (p.len - t) / 14, (i + 1) % 3);
  for (const c of SPEECH_CUES) if (c.sub && F >= c.f && F < c.f + (c.dur || 230)) {
    const q = F - c.f, total = c.sub.length, vis = Math.ceil(q / (c.talk || 200) * total * 1.08); let n = 0;
    c.sub.split('|').forEach((l, k, a) => { const y = 262 - a.length * 14 + k * 14; for (let j = y - 5; j < y + 11; j++) if (j < H) for (let x = 0; x < W; x++) if ((x + j) & 1) V[j * W + x] = 0; shadowText([...l].map((g, z) => n + z < vis ? g : ' ').join(''), y, 1); n += l.length; });
  }
}
