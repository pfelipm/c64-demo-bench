/* partes2.js — Origami 3D, contando ovejas, kefrens, twister y rotozoom */
const DARK = [0, 3, 9, 14, 6, 11, 0, 10, 9, 0, 4, 6, 11, 5, 6, 14];

/* ---------- Mini motor 3D ---------- */
function rot3(p, a, b, c = 0) { let [x, y, z] = p, s = Math.sin(a), k = Math.cos(a);[x, z] = [x * k + z * s, z * k - x * s]; s = Math.sin(b); k = Math.cos(b);[y, z] = [y * k - z * s, z * k + y * s]; s = Math.sin(c); k = Math.cos(c); return [x * k - y * s, x * s + y * k, z]; }
function mesh(M, a, b, c, scale, cx, cy, ramps, dist = 5.5) {
  const v = M.v.map(p => rot3(p, a, b, c)), s = v.map(p => { const f = scale * dist / (dist + p[2]); return [cx + p[0] * f, cy - p[1] * f]; });
  M.f.map(f => ({ f, z: f.slice(0, 3).reduce((q, i) => q + v[i][2], 0) / 3 })).sort((m, n) => n.z - m.z).forEach(({ f }) => {
    const [A, B, C] = f.map(i => v[i]), u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], w = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
    let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...n) || 1; n = n.map(q => q / l * (n[2] > 0 ? -1 : 1));
    const li = clamp(.2 + .8 * Math.max(0, n[0] * -.45 + n[1] * .62 + n[2] * -.64) + .12 * Math.max(0, n[0]), 0, 1);
    const r = ramps[f[3] || 0]; poly(f.slice(0, 3).map(i => s[i]), (x, y) => dith(r, li, x, y));
  });
}
const UNI = (() => { const v = [], f = [], P = (x, y, z) => v.push([x - .25, y - .1, z]) - 1, F = (a, b, c, m = 0) => f.push([a, b, c, m]);
  const wi = P(.9, .62, 0), ru = P(-1.05, .55, 0), nk = P(1.5, 1.42, 0), po = P(1.42, 1.62, 0), mu = P(2.22, 1.02, 0), ch = P(1.2, .1, 0);
  for (const s of [-1, 1]) {
    const sh = P(.82, -.12, .36 * s), hi = P(-.95, -.08, .38 * s), be = P(0, -.34, .22 * s), md = P(-.1, .3, .3 * s), ja = P(1.72, .98, .22 * s), nb = P(1.12, .72, .2 * s);
    F(wi, ru, md); F(wi, md, sh); F(ru, hi, md); F(md, hi, be); F(md, be, sh);           // cuerpo
    F(wi, nk, nb); F(nk, ch, nb); F(wi, nb, sh); F(nb, ch, sh);                             // cuello
    F(po, mu, ja); F(nk, po, ja); F(nk, ja, mu);                                           // cabeza
    const e = P(1.26, 1.82, .13 * s); F(po, nk, e);
    const k = s > 0 ? P(1.42, -.5, .3) : P(.8, -.75, -.3), ft = s > 0 ? P(1.2, -1.12, .28) : P(.92, -1.62, -.3), i1 = P(.5, -.22, .22 * s); F(sh, i1, k); F(sh, k, ft); F(i1, k, ft); // patas delanteras
    const hk = P(-1.22, -.8, .32 * s), hf = P(-.98 + .1 * s, -1.62, .3 * s), i2 = P(-.5, -.3, .22 * s); F(hi, i2, hk); F(hk, i2, hf); F(hi, hk, hf);
    const t1 = P(-1.75, .2, .05 * s), t2 = P(-1.62, -.75, .12 * s); F(ru, t1, t2); F(ru, t2, hi);
  }
  const h1 = P(1.6, 1.44, .1), h2 = P(1.6, 1.44, -.1), h3 = P(1.86, 1.26, 0), h4 = P(2.45, 2.5, 0); F(h1, h2, h4, 1); F(h1, h3, h4, 1); F(h2, h3, h4, 1);
  const m1 = P(.78, 1.1, 0); F(wi, m1, nk, 1); return { v, f }; })();
const OVE = (() => { const v = [], f = [], r = rng(5);
  const blob = (cx, cy, cz, a, b, c, nu, nv, j, m) => { const o = v.length; for (let i = 0; i <= nv; i++) for (let k = 0; k < nu; k++) { const t = i / nv * Math.PI, p = (k + (i & 1) * .5) / nu * 6.28319, q = 1 + (i && i < nv ? (r() - .5) * j : 0); v.push([cx + a * q * Math.sin(t) * Math.cos(p), cy + b * q * Math.cos(t), cz + c * q * Math.sin(t) * Math.sin(p)]); }
    for (let i = 0; i < nv; i++) for (let k = 0; k < nu; k++) { const n = (k + 1) % nu, A = o + i * nu + k, B = o + i * nu + n, C = A + nu, D = B + nu; f.push([A, B, i & 1 ? D : C, m], [i & 1 ? A : B, C, D, m]); } };
  blob(0, .15, 0, 1.25, .9, .85, 10, 6, .3, 0); blob(1.42, .55, 0, .46, .36, .32, 7, 4, .05, 2); blob(1.12, .98, 0, .34, .24, .34, 6, 3, .2, 0);
  for (const s of [-1, 1]) { const e = v.length; v.push([1.2, .8, .25 * s], [1.0, .72, .72 * s], [1.3, .55, .3 * s]); f.push([e, e + 1, e + 2, 2]); for (const x of [-.62, .62]) blob(x, -.98, .42 * s, .13, .55, .13, 5, 2, 0, 2); }
  return { v, f }; })();
PART.origami = (t, len, F) => {
  const hor = 184, half = t < len / 2, q = half ? t : t - len / 2, zi = smooth(q / 50), zo = smooth((len / 2 - q) / 40), sc = 52 * zi * zo + .01;
  for (let y = 0; y < hor; y++) { const v = Math.pow(y / hor, 2.4) * .62; for (let x = 0; x < W; x++) V[y * W + x] = dith(half ? R.dusk : R.blue, v, x >> 1, y); }
  for (let i = 0; i < 90; i++) { const x = mod(hash(i, 1) * W - t * (.2 + hash(i, 4) * .5), W); px(x, hash(i, 2) * 150, [14, 15, 1][i % 3]); }
  // Barras de ráster entrelazadas por detrás
  for (let b = 0; b < 7; b++) { const y = 74 + 52 * SIN(t / 210 + b * .055), r = half ? R.neon : R.fire; for (let j = -5; j <= 5; j++) { const Y = y + j | 0; if (Y >= 0 && Y < hor) V.fill(r[clamp(5 - Math.abs(j), 0, r.length - 1)], Y * W, Y * W + W); } }
  ell(192, 108, 86, 86, (x, y) => ((y + t / 6 | 0) % 14) > 1 + (y - 40) / 16 ? dith(half ? R.fire : R.neon, .92 - (y - 30) / 210, x, y) : V[y * W + x]);
  const bob = 5 * SIN(t / 150);
  if (half) mesh(UNI, t * .026, .22 + .16 * SIN(t / 270), 0, sc * .8, 192, 124 + bob, [R.grey, R.gold.slice(0, 5)]); else mesh(OVE, t * .026, .25 + .14 * SIN(t / 270), 0, sc * 1.02, 192, 110 + bob, [[12, 15, 1, 1], R.gold, [0, 11, 12, 15]]);
  // Lago: la mitad inferior es un espejo de la superior con ondas de ráster
  for (let y = hor; y < H; y++) { const d = y - hor, w = 1 + d * .11, sx = w * SIN(t / 55 + d / (5 + d * .13)) + PULSE * 3 * SIN(d / 7) | 0, sy = clamp(hor - 1 - d * 2 + 2 * SIN(t / 70 + d / 11) | 0, 0, hor - 1); for (let x = 0; x < W; x++) V[y * W + x] = DARK[V[sy * W + clamp(x + sx, 0, W - 1)]]; }
  rect(0, hor, W, 1, half ? 10 : 14);
  shadowText((half ? 'PAPEL DE PLATA' : 'LANA SINTÉTICA').slice(0, Math.max(0, (q - 30) / 4)), 250, half ? 7 : 13);
};

/* ---------- Contando ovejas ---------- */
const S5 = 'UN HUMANO CUENTA OVEJAS PARA DORMIR...  ¿QUÉ CUENTA UN ANDROIDE?   PUES LO MISMO, PERO EN HEXADECIMAL.   ESTAS NO COMEN HIERBA: VAN A 220 V.   NO PISEN EL CABLE.   MÁXIMO 8 SPRITES POR LÍNEA... O ESO DECÍA EL MANUAL.   BEEEEE!   ';
function bolt(x0, y0, x1, y1, t, c) { let x = x0, y = y0; for (let i = 1; i <= 7; i++) { const u = i / 7, a = lerp(x0, x1, u) + (hash(i, t) - .5) * (i < 7 ? 16 : 0), b = lerp(y0, y1, u) + (hash(i + 9, t) - .5) * (i < 7 ? 9 : 0); line(x, y, a, b, c); line(x, y + 1, a, b + 1, 1); x = a; y = b; } }
PART.ovejas = (t, len) => {
  for (let y = 0; y < 180; y++) for (let x = 0; x < W; x++) V[y * W + x] = dith(R.blue, .03 + Math.pow(y / 180, 2) * .5, x >> 1, y);
  for (let i = 0; i < 70; i++) if ((t + i * 17) % 110 > 9) px(hash(i, 1) * W, 10 + hash(i, 2) * 110, i % 4 ? 14 : 1);
  const mx = 306, my = 62; ell(mx, my, 31, 31, (x, y) => dith(R.gold.slice(1, 5), 1.05 - Math.hypot(x - mx + 9, y - my + 9) / 62 - (noise(x * .16, y * .16) > .62 ? .25 : 0), x, y));
  rect(mx - 14, my - 6, 9, 2, 9); rect(mx + 5, my - 6, 9, 2, 9); for (let i = -7; i < 8; i++) px(mx + i, my + 9 + Math.sqrt(64 - i * i) * .5, 9);
  text('Z', mx + 36 + 2 * SIN(t / 70), my - 30 - (t / 3 % 14), 15); text('Z', mx + 46, my - 44 - (t / 3 % 14), 12);
  for (const [k, y0, a, r, l] of [[.15, 150, 16, [0, 6, 11, 14], .5], [.35, 172, 13, [0, 9, 11, 5], .7], [.8, 196, 7, [9, 11, 5, 13], .8]]) for (let x = 0; x < W; x++) { const X = x + t * k, h = y0 + a * SIN(X / 290) + a * .5 * SIN(X / 131 + .3); for (let y = Math.max(0, h | 0); y < H; y++) V[y * W + x] = dith(r, l - (y - h) / 75 + (y - h < 2 ? .3 : 0), x >> 1, y); }
  const gy = 214;
  for (let x = 0; x < W; x += 4) { const X = Math.floor(x + t * .8); if (hash(X >> 2, 1) > .6) { const q = gy - 8 + hash(X >> 2, 2) * 34; px(x, q, 13); px(x + 1, q - 1, 13); } }
  // Valla electrificada
  const vx = 192, zap = t % 48 > 14 && t % 48 < 32;
  const post = x => { rect(x, 176, 6, 42, 9); rect(x, 176, 2, 42, 8); rect(x - 1, 174, 8, 3, 15); };
  // Rebaño: un salto por cada dos tiempos, exacto con el bombo; luego llegan refuerzos
  const jump = (id, k, sp, yb, back) => { const u = (t / 48 - id) * sp; const x = vx - 14 * k + u * 118; if (x < -60 || x > W + 40) return; const a = Math.abs(u) < .5 ? Math.cos(u * Math.PI) * 58 : 0; const f = a > 6 ? 1 : 1 + ((t >> 2) & 1); spr(SHEEP[a > 6 ? 1 : ((t >> 3) & 1) * 2], x, yb - 19 * k - a - (a ? 0 : Math.abs(SIN(t / 24)) * 3), k); };
  if (t > 768) for (let i = 0; i < 9; i++) { const x = mod(i * 58 - t * (1.7 + (i % 3) * .3), 560) - 80; spr(SHEEP[((t >> 2) + i) % 3], x, 160 - (i % 3) * 5 - 5 * Math.abs(SIN(t / 40 + i * .2)), 1, true); }
  post(vx - 34); post(vx + 28); for (const y of [184, 196, 208]) { rect(vx - 30, y, 60, 2, 12); rect(vx - 30, y, 60, 1, zap && hash(t >> 1, y) > .4 ? 7 : 15); }
  const n = Math.floor(t / 48 + .5); for (let i = Math.max(1, n - 3); i <= n + 3; i++) if (i < 31) jump(i, 1.5, 1, gy + 4);
  if (zap && n > 0 && n < 31) { bolt(vx - 30, 176, vx + 30, 176, t >> 1, 3); if (t % 48 < 26) bolt(vx + (hash(t >> 2, 4) - .5) * 50, 176, vx + 8, 150, t >> 1, 14); }
  if (t > 1100) for (let i = 0; i < 4; i++) { const x = mod(t * 3.1 + i * 170, 680) - 120; spr(SHEEP[((t >> 2) + i) % 3], x, 196 + i % 2 * 8 - 9 * Math.abs(SIN(t / 48 + i * .3)), 2.5); }
  // Contador
  const cnt = n + (t > 768 ? (t - 768 >> 2) : 0) + (t > 1100 ? (t - 1100) * 7 : 0); rect(28, 26, 136, 27, 0); rect(29, 27, 134, 25, 6); text('OVEJAS CONTADAS', 34, 31, 14); text(cnt > 4095 ? '?OVERFLOW ERROR' : '$' + cnt.toString(16).toUpperCase().padStart(4, '0') + '  #' + cnt, 34, 42, cnt > 4095 ? ((t >> 4) & 1 ? 10 : 1) : 7);
  rect(0, 250, W, 14, 0); const sx = Math.max(0, t - 10) * 1.5; text(S5, W - sx, 254, (x, y) => R.rain[mod((x >> 3) + (t >> 2), 10)]);
};

/* ---------- Kefrens ---------- */
PART.kefrens = (t, len) => {
  const L = new Uint8Array(W), bg = R.blue, bars = [[0, 6, 6, 4, 14, 14, 3, 1, 1, 3, 14, 14, 4, 6, 6, 0], [0, 9, 9, 2, 8, 10, 7, 1, 1, 7, 10, 8, 2, 9, 9, 0], [0, 9, 11, 11, 5, 5, 13, 1, 1, 13, 5, 5, 11, 11, 9, 0]];
  for (let y = 0; y < H; y++) { const k = bg[clamp(3.2 * Math.abs(SIN(y / 300 + t / 400)) | 0, 0, 2)]; for (let x = 0; x < W; x++) V[y * W + x] = (x + y) & 1 ? k : 0; }
  const have = new Uint8Array(W), A = 60 + 40 * SIN(t / 260);
  for (let y = 0; y < H; y++) {
    for (let k = 0; k < 2; k++) { const x = 184 + A * SIN(y / 190 + t / 97 + k * .5) + 58 * SIN(y / (120 + 30 * SIN(t / 500)) - t / 143 + k * .13) + 24 * SIN(y / 47 + t / 61 + k * .5) | 0, b = bars[(k + (y + t >> 7)) % 3]; for (let i = 0; i < 16; i++) if (x + i >= 0 && x + i < W) { L[x + i] = b[i]; have[x + i] = 1; } }
    for (let x = 0; x < W; x++) if (have[x]) V[y * W + x] = L[x];
  }
  for (let i = 0; i < 24; i++) { const a = t / 170 + i / 24; spr(i & 1 ? BALL.fire : BALL.neon, 184 + 172 * SIN(a * 1) * Math.cos(t / 300), 128 + 116 * SIN(a * 2 + t / 410)); }
};

/* ---------- Twister + DYCP ---------- */
const S6 = 'SALUDOS A TODA LA GENTE DEL TUBO DE RAYOS CATÓDICOS: SI ALGUNA VEZ CONTASTE CICLOS, ESTO VA POR TI!  ♥';
// Recorrido del texto: velocidad constante, frenada suave y el remate queda centrado y quieto para leerlo
const S6END = 'ESTO VA POR TI!  ♥'.length * 16;
const scrollTo = (t, t0, t1, brake, dist) => { const v = dist / (t1 - t0 - brake / 2), u = clamp(t - t0, 0, t1 - t0), b = Math.max(0, u - (t1 - t0 - brake)); return v * (u - b * b / (2 * brake)); };
PART.twister = (t, len) => {
  for (let y = 0; y < H; y++) { const v = .5 + .5 * SIN(y / 136 + t / 130), c = [6, 11, 4, 14][clamp(v * v * 3.4 | 0, 0, 3)], d = [0, 6, 6, 11][clamp(v * 3.6 | 0, 0, 3)]; V.fill(d, y * W, y * W + W); if ((y + t) % 16 === 0) V.fill(c, y * W, y * W + W); }
  for (const [cx, ph, r1, r2, wd] of [[96, 0, R.fire, R.neon, 50], [288, .37, R.neon, R.green, 50]]) for (let y = 0; y < H; y++) {
    const a = t / 140 + ph + .42 * SIN(y / 420 + t / 310) + .2 * SIN(t / 190 + y / 260), w = wd + 10 * SIN(y / 150 - t / 90) + PULSE * 5, ox = cx + 14 * SIN(y / 280 + t / 170);
    for (let k = 0; k < 4; k++) { const x0 = ox + w * Math.cos((a + k / 4) * 6.28319), x1 = ox + w * Math.cos((a + (k + 1) / 4) * 6.28319); if (x1 <= x0) continue; const li = (x1 - x0) / (w * 1.414), r = k & 1 ? r1 : r2; for (let x = Math.max(0, x0 | 0); x < Math.min(W, x1); x++) { const u = (x - x0) / (x1 - x0), e = u < .05 || u > .95, ck = ((u * 4 | 0) + (y + t * 1.5 >> 4)) & 1; V[y * W + x] = e ? 1 : dith(r, li * (ck ? .92 : .5), x, y); } }
  }
  const X0 = 250, s = scrollTo(t, 24, len - 76, 40, X0 + S6.length * 16 - (W + S6END) / 2), am = 1 - .72 * smooth((t - len + 130) / 60); for (let i = 0; i < S6.length; i++) { const x = X0 + i * 16 - s; if (x < -20 || x > W) continue; const y = 128 + am * (46 * SIN(x / 330 + t / 120) + 14 * SIN(x / 140 - t / 75)), g = FONT[S6[i]]; const o = g.length > 7 ? -4 : 0; g.forEach((b, j) => { for (let q = 0; q < 8; q++) if (b & (128 >> q)) rect(x + q * 2 - 2, y + o + j * 2 - 2, 7, 7, 0); }); g.forEach((b, j) => { for (let q = 0; q < 8; q++) if (b & (128 >> q)) rect(x + q * 2, y + o + j * 2, 2, 2, R.gold[clamp(j + 1, 0, 8)]); }); }
};

/* ---------- Rotozoom ---------- */
const RTEX = (() => { const save = V.slice(); const T = 64, d = new Uint8Array(T * T); for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) V[y * W + x] = ((x >> 5) + (y >> 5)) & 1 ? (((x + y) & 1) ? 6 : 4) : ((x & 3) === 0 && (y & 3) === 0 ? 14 : 6); spr(SHEEP[0], 2, 7); spr(SHEEP[2], 34, 39, 1, true); text('?', 44, 12, 7); text('♥', 12, 44, 10); for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) d[y * T + x] = V[y * W + x]; V.set(save); return d; })();
PART.roto = (t, len) => {
  const a = t / 260 * 6.283 * .7 + 1.1 * SIN(t / 420), z = 1.05 + .85 * SIN(t / 288 - .2) + (t > len - 90 ? Math.pow((t - len + 90) / 40, 3) : 0) - PULSE * .08, ca = Math.cos(a) * z, sa = Math.sin(a) * z, ox = t * .9, oy = 40 * SIN(t / 200);
  for (let y = 0; y < H; y++) { const Y = y - 136 + 7 * SIN(y / 90 + t / 80); for (let x = 0; x < W; x += 2) { const X = x - 192, u = X * ca - Y * sa + ox, v = X * sa + Y * ca + oy, c = RTEX[((v | 0) & 63) * 64 + ((u | 0) & 63)], o = y * W + x; V[o] = V[o + 1] = c; } }
  for (let i = 0; i < 28; i++) { const p = t / 190 + i / 28; spr([BALL.fire, BALL.green, BALL.gold, BALL.ice][i & 3], 184 + 170 * SIN(p * 2 + .1) * (.7 + .3 * SIN(t / 333)), 128 + 118 * SIN(p * 3)); }
};
