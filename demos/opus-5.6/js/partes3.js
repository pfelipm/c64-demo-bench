/* partes3.js — Lluvia, damero, plasma, créditos y final */

/* ---------- Lluvia en la azotea ---------- */
const BIRD = [0, 1].map(k => sprite(k ? ['..WW........WW..', '...WWW....WWW...', '....WWW..WWW....', '.....WWWWWW.....', '......WWWWLL....', '.......WWLL.....', '........LL......'] : ['................', '................', '......WWWWL.....', '...WWWWWWWWWL...', '.WWWW..WWL.WWWW.', 'WW.....WLL....WW', '........LL......'], { W: 1, L: 15 }));
const RAINBG = (() => {        // fondo estático: ciudad desenfocada
  const d = new Uint8Array(W * H), L = [], r = rng(41); for (let i = 0; i < 85; i++) L.push([r() * W, 40 + r() * 150, 3 + r() * r() * 13, r() * 4 | 0, .3 + r() * .5]);
  const fr = [R.fire, R.blue, R.pink, R.neon];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) d[y * W + x] = dith(R.dusk, .02 + Math.pow(clamp(y / 210, 0, 1), 2.6) * .42, x >> 1, y);
  for (const [a, b, q, k, v] of L) for (let y = b - q | 0; y <= b + q; y++) for (let x = a - q | 0; x <= a + q; x++) if (x >= 0 && x < W && y >= 0 && (x - a) ** 2 + (y - b) ** 2 < q * q) d[y * W + x] = dith(fr[k], v * (.75 + .25 * ((x - a) ** 2 + (y - b) ** 2) / q / q), x >> 1, y);
  return d; })();
PART.lluvia = (t, len) => {
  V.set(RAINBG);
  const fl = Math.max(bump(t, 392, 12), bump(t, 1206, 12) * .8); if (fl > .1) for (let y = 0; y < 150; y++) for (let x = 0; x < W; x++) if (BAY[(y & 3) * 4 + (x & 3)] < fl * .5) V[y * W + x] = 14;
  rain(t, 70, 6, 11);
  // Rótulo de neón averiado
  const on = hash(t >> 3, 2) > .13; rect(24, 60, 22, 92, 0); [...'HOTEL REM'].forEach((c, i) => { if (on || i !== 4) chr(c, 31, 66 + i * 9, i === 4 ? 2 : 10); }); if (on) { for (const q of [25, 44]) line(q, 61, q, 150, 3); line(25, 61, 44, 61, 3); line(25, 150, 44, 150, 3); }
  // Cornisa
  const gy = 206; for (let y = gy; y < H; y++) for (let x = 0; x < W; x++) V[y * W + x] = y < gy + 3 ? (hash(x >> 1, t >> 2) > .5 ? 14 : 12) : dith([0, 6, 11], .75 - (y - gy) / 60 + (on && Math.abs(x - 40 - (y - gy) * .4) < 14 ? .3 : 0), x >> 1, y);
  for (let i = 0; i < 26; i++) { const p = (t + i * 7) % 26, x = hash(i, (t + i * 7) / 26 | 0) * W; if (p < 8) { px(x - p * .7, gy - p * .8 + p * p * .1, 15); px(x + p * .7, gy - p * .8 + p * p * .1, 14); } }
  // El androide, sentado, con la cabeza gacha. Luz de contorno: neón a la izquierda, fuego a la derecha
  const cx = 206, br = SIN(t / 190) * 1.2, nod = t > 1650 ? smooth((t - 1650) / 100) * 5 : 0;
  const coat = (l, rr) => (x, y) => { const u = (x - cx) / 46; return u < -.52 ? dith(R.neon, l * (-u - .35) * 1.7, x, y) : u > .55 ? dith(R.fire, rr * (u - .4) * 1.5, x, y) : dith([0, 6, 11, 12], .22 + .25 * SIN(x / 23 + y / 90) - Math.abs(u) * .2, x, y); };
  poly([[cx - 17, 124 + br], [cx - 38, 136 + br], [cx - 47, 172], [cx - 44, 207], [cx + 46, 207], [cx + 48, 172], [cx + 39, 136 + br], [cx + 17, 124 + br]], coat(1, 1));
  poly([[cx - 66, 207], [cx - 58, 192], [cx - 20, 176], [cx + 24, 188], [cx + 12, 207]], (x, y) => dith(R.neon, .42 - (x - cx + 66) / 150, x, y));       // piernas cruzadas
  poly([[cx + 68, 207], [cx + 58, 191], [cx + 18, 176], [cx - 18, 194], [cx - 6, 207]], (x, y) => dith(R.fire, (x - cx) / 125, x, y));
  poly([[cx - 40, 150], [cx - 46, 178], [cx - 10, 190], [cx - 6, 181], [cx - 30, 170], [cx - 26, 148]], (x, y) => dith(R.neon, .4 - (x - cx + 46) / 90, x, y)); // brazos
  poly([[cx + 40, 150], [cx + 46, 178], [cx + 10, 190], [cx + 6, 181], [cx + 30, 170], [cx + 26, 148]], (x, y) => dith(R.fire, .05 + (x - cx) / 100, x, y));
  poly([[cx - 19, 126 + br], [cx - 26, 116 + br], [cx - 8, 130 + br], [cx, 140 + br], [cx + 8, 130 + br], [cx + 26, 116 + br], [cx + 19, 126 + br], [cx, 158 + br]], (x, y) => x < cx ? dith(R.neon, .42, x, y) : dith(R.fire, .3, x, y)); // solapas
  const hy = 106 + br + (6 - nod);
  ell(cx, hy, 14.5, 19, (x, y) => { const u = (x - cx) / 14.5, v = (y - hy) / 19; return u < 0 ? dith([0, 6, 4, 10, 15, 1], .5 - u * .42 - v * .12 - (Math.abs(v - .05) < .1 && Math.abs(u + .42) < .24 ? .5 : 0) - (Math.abs(v - .55) < .05 && u > -.45 ? .4 : 0), x, y) : dith([0, 9, 2, 8, 10, 7], .2 + u * .62 - v * .1 - (Math.abs(v - .05) < .1 && Math.abs(u - .42) < .24 ? .5 : 0) - (Math.abs(v - .55) < .05 && u < .45 ? .4 : 0), x, y); });
  for (let y = hy - 2; y < hy + 15; y += 3) px(cx + 9 - (y & 1), y, PULSE > .3 || (t >> 4) % 3 ? 3 : 14); px(cx + 8, hy + 1, nod < 4.5 ? 3 : 2); // circuitos bajo la piel
  for (let i = -8; i <= 8; i++) { const x = cx + i * 1.75, h = 9 + hash(i, 7) * 6 - Math.abs(i) * .45; for (let j = 0; j < h; j++) px(x + (hash(i, 8) - .5) * j * .4, hy - 10 - j + Math.abs(i) * .55, j > h - 3 ? 1 : i < 0 ? 15 : 7); px(x + 1, hy - 10, 12); }
  // Su oveja eléctrica le hace compañía
  const sx = cx + 74; spr(SHEEP[0], sx, 169 + (t % 200 < 10 ? 1 : 0), 2, true); for (let i = 0; i < 60; i++) { const u = i / 60; px(sx + 54 + u * 60, 196 + 12 * u + 5 * SIN(u * 2), (i - (t >> 1)) % 20 === 0 ? 1 : 7); }
  // La paloma
  if (t < 1640) spr(BIRD[0], cx - 8, 180, 1); else { const q = t - 1640; spr(BIRD[(q >> 3) & 1], cx - 8 + 60 * SIN(q / 260) - q * .25, 180 - q * .72, 1 + q / 400); }
  rain(t * 1.1, 60, 15, 14);
};

/* ---------- Zoom infinito de dameros + vectorballs ---------- */
const SHAPES = (() => { const n = 90, S = [], g = 2.399963; const a = [], b = [], c = [], d = [];
  for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + .5) / n, r = Math.sqrt(1 - y * y); a.push([r * Math.cos(i * g), y, r * Math.sin(i * g)]);
    const u = i / n * 6.28319 * 9, w = i / n * 6.28319; b.push([(1 + .36 * Math.cos(u)) * Math.cos(w), .4 * Math.sin(u), (1 + .36 * Math.cos(u)) * Math.sin(w)]);
    const k = i / n * 2 - 1; c.push([Math.cos(k * 7 + (i & 1) * Math.PI) * .6, k * 1.25, Math.sin(k * 7 + (i & 1) * Math.PI) * .6]);
    if (i < 58) { const y2 = 1 - 2 * (i + .5) / 58, r2 = Math.sqrt(1 - y2 * y2); d.push([1.0 * r2 * Math.cos(i * g) - .15, .15 + .66 * y2, .62 * r2 * Math.sin(i * g)]); } else if (i < 74) { const j = i - 58, y2 = 1 - 2 * (j + .5) / 16, r2 = Math.sqrt(1 - y2 * y2); d.push([1.1 + .34 * r2 * Math.cos(j * g), .5 + .26 * y2, .25 * r2 * Math.sin(j * g)]); } else { const j = i - 74, l = j >> 2; d.push([(l & 1 ? .5 : -.7), -.6 - (j & 3) * .17, l & 2 ? .34 : -.34]); } }
  return [a, b, c, d]; })();
PART.damero = (t, len) => {
  const N = 5, z = t / 34, ls = []; for (let i = 0; i < N; i++) { const q = mod(i - z, N); ls.push([q, i]); } ls.sort((a, b) => a[0] - b[0]);
  const lay = ls.map(([q, i]) => { const s = 260 / Math.pow(1.75, q + .2), a = .25 * SIN(t / 700); return { s, ca: Math.cos(a), sa: Math.sin(a), ox: 90 * SIN(t / 310) * (q + .6) + 9999, oy: 60 * SIN(t / 230) * (q + .6) + 9999, c: [[4, 6], [6, 11], [6, 9], [11, 0], [6, 0]][Math.min(4, q | 0)][(i & 1) ^ 0], q }; });
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x += 2) {
    let c = 0; for (let i = 0; i < N; i++) { const l = lay[i], X = (x - 192), Y = (y - 136), u = (X * l.ca - Y * l.sa + l.ox) / l.s, v = (X * l.sa + Y * l.ca + l.oy) / l.s; if (((Math.floor(u) + Math.floor(v)) & 1) === 0) { if (l.q < 1 && BAY[(y & 3) * 4 + ((x >> 1) & 3)] > l.q + .05) continue; c = l.c; break; } }
    const o = y * W + x; V[o] = V[o + 1] = c;
  }
  const k = t / 192, a = SHAPES[(k | 0) % 4], b = SHAPES[((k | 0) + 1) % 4], m = smooth((k % 1 - .72) / .28), A = t * .03, B = .35 * SIN(t / 290);
  // Bolas claras sobre damero oscuro, con silueta negra; en la oveja, lana blanca y cabeza y patas doradas
  const sheep = (((k | 0) + (m > .5 ? 1 : 0)) % 4) === 3, col = (i, z) => sheep ? (i < 58 ? BALL.wool : BALL.gold2) : z < -.3 ? BALL.wool : z < .35 ? BALL.ice2 : BALL.pink;
  const wl = (k | 0) % 4 === 3 ? 1 - m : ((k | 0) + 1) % 4 === 3 ? m : 0;     // la lana se esponja al formarse la oveja
  const bs = a.map((p, i) => { const r = rot3([lerp(p[0], b[i][0], m), lerp(p[1], b[i][1], m), lerp(p[2], b[i][2], m)], A, B), f = 4 / (4 + r[2]), s = (86 + PULSE * 8) * f; return { z: r[2], f, g: f * (1 + (i < 58 ? .6 : .12) * wl), x: 192 + r[0] * s, y: 132 - r[1] * s, c: col(i, r[2]) }; }).sort((p, q) => q.z - p.z);
  for (const o of bs) ell(o.x, o.y, 8.4 * o.g + 4, 8.4 * o.g + 4, 0);
  for (const o of bs) spr(o.c, o.x - 8.4 * o.g, o.y - 8.4 * o.g, o.g * 1.05);
};

/* ---------- Plasma ---------- */
const S8 = '¿SUEÑAS?   TODO ESTO SON 16 COLORES, 9 VOCES Y UN MONTÓN DE CARIÑO...', S8END = S8.indexOf('CARIÑO');
PART.plasma = (t, len) => {
  const pal = [0, 6, 6, 4, 14, 14, 3, 13, 1, 13, 3, 14, 14, 4, 6, 6, 0, 9, 9, 2, 8, 8, 10, 7, 1, 7, 10, 8, 8, 2, 9, 9], n = pal.length;
  for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) { const v = SIN(x / 230 + t / 190) + SIN(y / 170 - t / 230) + SIN((x + y) / 290 + t / 310) + SIN(Math.hypot(x - 192 - 90 * SIN(t / 340), y - 136 - 60 * SIN(t / 270)) / 130 - t / 120), k = v * 5 + t * .12 + BAY[(y >> 1 & 3) * 4 + (x >> 1 & 3)], c = pal[mod(Math.floor(k), n)], o = y * W + x; V[o] = V[o + 1] = V[o + W] = V[o + W + 1] = c; }
  // entra ya empezado y frena con «CARIÑO...» entero (x = 32) antes de la transición
  const X0 = 250, s = scrollTo(t, 8, len - 80, 40, X0 + S8END * 32 - 32), am = 62 * (1 - .6 * smooth((t - len + 140) / 60)); for (let i = 0; i < S8.length; i++) { const x0 = X0 + i * 32 - s; if (x0 < -34 || x0 > W) continue; const g = FONT[S8[i]], o = g.length > 7 ? -2 : 0; for (const pass of [0, 1]) g.forEach((b, j) => { for (let q = 0; q < 8; q++) if (b & (128 >> q)) { const x = x0 + q * 4, y = 118 + am * SIN(x / 420 + t / 150) + (j + o) * 5; pass ? rect(x, y, 4, 5, R.metal[clamp(j + (o ? -1 : 1), 0, 6)]) : rect(x + 4, y + 4, 4, 5, 0); } }); }
};

/* ---------- Créditos ---------- */
const CRED = ['OVEJAS ELÉCTRICAS', '', '', '-IDEA Y PRODUCCIÓN', 'PABLO FELIP (AKA NEXUS 10)', '', '-CÓDIGO, GRÁFICOS Y MÚSICA', 'CLAUDE OPUS 5.6', '', '-CHIPS DE SONIDO', '3 X SID 6581 EMULADOS', 'SIN UN SOLO SAMPLE GRABADO', '', '-VOZ', 'SÍNTESIS POR FORMANTES', 'DIGI DE 6 BITS A 12 KHZ', '', '-MEMORIA', '38911 SUEÑOS LIBRES', '', '',
  '-GRACIAS A', 'PHILIP K. DICK', 'RIDLEY SCOTT', 'SYD MEAD', 'VANGELIS', '', 'BOB YANNES, PADRE DEL SID', 'ROB HUBBARD', 'MARTIN GALWAY', 'JEROEN TEL', '', '-SALUDOS A LA ESCENA', 'BOOZE DESIGN', 'CENSOR DESIGN', 'OXYRON', 'CREST', 'FAIRLIGHT', 'BLACKMAIL', 'Y A TI, POR MIRAR', '', '', '♥', 'EL C64 NUNCA MUERE', 'SOLO SUEÑA'];
PART.creditos = (t, len) => {
  skyline(t + 900, 500 - t * .45, { beams: 1 }); cars(t + 500, 3); rect(0, 242, W, 30, 0);
  for (let i = 0; i < 26; i++) { const p = t / 260 + i / 26; spr([BALL.fire, BALL.pink, BALL.neon][i % 3], 184 + 178 * SIN(p), 128 + 34 * SIN(p * 2 + t / 700) + 80 * SIN(t / 900)); }
  const o = Math.min(720, t * .49); CRED.forEach((l, i) => { const y = H + 6 + i * 13 - o | 0; if (y < -10 || y > H || !l) return; const h = l[0] === '-'; shadowText(h ? l.slice(1) : l, y, h ? 7 : i === 0 || l === '♥' ? 10 : y < 24 || y > 246 ? 14 : y < 40 || y > 232 ? 3 : 1); });
};

/* ---------- Final ---------- */
PART.fin = (t, len) => {
  if (t < 600) {
    const open = t < 330 ? 1 - .6 * smooth(t / 300) - .37 * bump(t, 150, 9) : .4 * (1 - smooth((t - 330) / 110));
    eye(t + 300, open, 0, 1); const fade = smooth((t - 470) / 110); if (fade > 0) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (BAY[(y & 3) * 4 + (x >> 1 & 3)] < fade) V[y * W + x] = 0;
    if (t > 440) spr(SHEEP[(t >> 3) % 3], -70 + (t - 440) * 2.9, 226, 1.5);
  } else { const q = t - 600; basicScreen(['', '?SUEÑO SIN DESPERTAR  ERROR'].concat(q > 40 ? ['READY.'] : [], q > 90 ? [''] : []), q); }
};
