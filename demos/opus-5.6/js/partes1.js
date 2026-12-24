/* partes1.js — Arranque, ojo, ciudad, túnel y vuelo.
   Cada parte es una función pura del frame local t (así se puede saltar a cualquier punto). */
const PART = {};
let PULSE = 0, SNARE = 0;                       // golpes de percusión (0..1), los fija main.js

/* ---------- Arranque ---------- */
function basicScreen(lines, t, bord = 14, cursor = true) {
  cls(6); border(bord);
  const y0 = BY; text('**** COMMODORE 64 BASIC V2 ****', BX + 32, y0 + 8, 14); text('64K RAM SYSTEM  38911 BASIC BYTES FREE', BX + 8, y0 + 24, 14);
  lines.forEach((l, i) => text(l, BX, y0 + 40 + i * 8, 14));
  if (cursor && (t >> 4) % 2 === 0) rect(BX, y0 + 40 + lines.length * 8, 8, 8, 14);
}
PART.boot = t => {
  const cmd = 'LOAD"OVEJAS",8,1', L = ['READY.'];
  if (t > 106) L.push(cmd.slice(0, Math.max(0, (t - 104) / 4 | 0)));
  if (t > 182) L.push('', 'SEARCHING FOR OVEJAS'); if (t > 206) L.push('LOADING');
  if (t > 336) L.push('READY.', 'RUN');
  basicScreen(L, t, 14, t < 106 || (t > 176 && t < 182));
  if (t > 210 && t < 336) {                     // rayas del cargador turbo
    let y = 0, k = 0; const c = [6, 14, 11, 4, 9, 2, 12, 5];
    while (y < H) { const h = 5 + hash(k, t >> 2) * 14 | 0, q = c[hash(k + 7, t >> 2) * 8 | 0]; if (y + h < BY || y > BY + 200) rect(0, y, W, h, q); else { rect(0, y, BX, h, q); rect(BX + 320, y, BX, h, q); } y += h; k++; }
  }
  if (t > 352) { const h = smooth((t - 352) / 30) * H / 2; rect(0, 0, W, h, 0); rect(0, H - h, W, h + 1, 0); }
};

/* ---------- Ojo ---------- */
const IRIS = (() => { const a = new Float32Array(512 * 64); for (let i = 0; i < 512; i++) for (let r = 0; r < 64; r++) { const w = i / 512, s = k => { const u = w * k; return noise(u, r * .09 + k) * (1 - w) + noise(u - k, r * .09 + k) * w; }; a[r * 512 + i] = s(46) * .6 + s(110) * .4; } return a; })();
PART.ojo = (t, len) => eye(t, smooth((t - 40) / 150) * (1 - .97 * Math.max(bump(t, 250, 9), bump(t, 520, 8))), t > len - 120 ? Math.pow((t - len + 120) / 120, 3) * 14 : 0, 1);
const bump = (t, c, w) => Math.max(0, 1 - Math.abs(t - c) / w);
function eye(t, open, zoom, fire) {
  cls(0);
  const k = 1 / (1 + zoom), cx = 192, cy = 132, pr = 21 + 4 * SIN(t / 260) + PULSE * 3, gx = 5 * SIN(t / 410) * k, drift = 1 - t * .00008;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x += 2) {
    const X = (x - cx) * k * drift, Y = (y - cy) * k * drift, q = X / 172, e = 1 - q * q;
    const up = -78 * Math.pow(Math.max(0, e), .8) * open + 16 * (1 - open), lo = 52 * Math.pow(Math.max(0, e), .9) * (.45 + .55 * open);
    let c = 0;
    if (e > 0 && Y > up && Y < lo) {
      const dx = X - gx, dy = Y + 6, r = Math.sqrt(dx * dx + dy * dy), sh = clamp((Y - up) / 26, .15, 1);
      if (r < 66) {
        const refl = -dy - 14;                    // horizonte de fuego reflejado en la córnea
        if (r < pr) { c = 0; } else {
          const a = (Math.atan2(dy, dx) / 6.28319 + .5) * 512 & 511, u = (r - pr) / (66 - pr);
          const f = IRIS[Math.min(63, u * 60 | 0) * 512 + a];
          c = dith(R.ice, (f * 1.05 + (u < .22 ? .28 : 0) - Math.pow(u, 6) * .9) * sh * .92, x >> 1, y);
        }
        if (fire && r < 58 && refl > 0) {
          const col = dx / 5 + 40 | 0, hh = 3 + hash(col, 3) * 11 | 0;
          if (refl < hh) c = hash(dx * .7 | 0, refl * .7 | 0) > .82 ? 7 : 0;
          else { const g = noise(dx * .11, refl * .1 + t * .06) * Math.max(0, bump(dx, -26, 13) + bump(dx, 20, 10)) * (2.1 + PULSE) - (refl - hh) * .02; if (g > .26) c = dith(R.fire, g, x >> 1, y); }
        }
        const s1 = (dx + 24) ** 2 + (dy + 30) ** 2; if (s1 < 40) c = 1;
      } else c = dith(R.grey, (.86 - Math.abs(X) / 260 - (r < 72 ? .25 : 0) - (noise(X * .06 + 9, Y * .3) > .74 ? .18 : 0)) * sh, x >> 1, y);
    } else {
      // Más allá del lagrimal (out > 0) párpado superior e inferior se funden poco a poco y el pliegue se desvanece
      const out = Math.max(0, Math.abs(q) - 1) * 172, top = Y <= up, dT = Math.max(0, up - Y), dB = Math.max(0, Y - lo);
      const m = out ? smooth((Y - up) / (2 + out * 2.2) + .5) : top ? 0 : 1, crease = Math.abs(dT - 24 - 12 * open), cf = 1 - smooth((Math.abs(q) - .86) / .16);
      let lt = .5 - dT * .0035 + .06 * SIN(dT / 90); if (crease < 5) lt -= .22 * (1 - crease / 5) * cf;
      let l = lerp(lt, .42 - dB * .004, m) + (noise(X * .05, Y * .08) - .5) * .12 - Math.abs(X) * .0011;
      if (e > 0) { if (top && dT < 4) l = .02; else if (!top && dB < 4) l = .5; }
      c = dith(R.dusk, l, x >> 1, y);
    }
    const o = y * W + x; V[o] = c; V[o + 1] = c;
  }
  if (!zoom) for (let i = -13; i <= 13; i++) {      // pestañas
    const q = i / 14, e = 1 - q * q, x = cx + q * 172 / drift, y = cy + (-78 * Math.pow(e, .8) * open + 16 * (1 - open)) / drift, l = 15 + 7 * e, dir = open * 1.6 - .8;
    for (const o of [0, 1, 2]) line(x + o, y + 1, x + q * 20, y - l * dir, 0);
  }
}

/* ---------- Ciudad ---------- */
function cityLayer(w, h, seed, o) {
  const r = rng(seed), d = new Uint8Array(w * h).fill(255), put = (x, y, c) => { if (y >= 0 && y < h) d[y * w + mod(x | 0, w)] = c; };
  for (let x = 0; x < w;) {
    const bw = o.bw[0] + r() * o.bw[1] | 0, bh = h * (o.bh[0] + r() * r() * o.bh[1]) | 0, lit = o.win[r() * o.win.length | 0], dens = r() * o.dens, st = r() < .4 ? 4 + r() * 10 | 0 : 0;
    for (let i = 0; i < bw; i++) { const top = h - bh + (st && (i < st || i > bw - st) ? 10 + (st & 7) * 2 : 0); for (let y = top; y < h; y++) put(x + i, y, i === 0 || y === top ? o.edge : i > bw * .7 ? o.dark : (o.tex && hash(i, y) > .93 ? o.edge : o.body)); }
    for (let y = h - bh + 6; y < h - 2; y += o.sy) for (let i = 3; i < bw - 3; i += o.sx) { if (r() < dens) for (let a = 0; a < o.ww; a++) for (let b = 0; b < o.wh; b++) if (d[(y + b) * w + mod(x + i, w)] !== 255) put(x + i + a, y + b, r() < .12 ? 1 : lit); }
    if (r() < .55) { const ah = 6 + r() * 16 | 0, ax = x + (bw >> 1); for (let y = 0; y < ah; y++) put(ax, h - bh - y, o.edge); put(ax, h - bh - ah, 10); }
    x += bw + (r() * o.gap | 0);
  }
  return { w, h, d };
}
function blit(L, sx, y, map) { sx = mod(sx | 0, L.w); for (let j = 0; j < L.h; j++) { const Y = y + j; if (Y < 0 || Y >= H) continue; let s = sx; const r = j * L.w; for (let x = 0; x < W; x++) { const c = L.d[r + s]; if (c !== 255) V[Y * W + x] = c; if (++s >= L.w) s = 0; } } }
const C_FAR = cityLayer(640, 92, 11, { bw: [10, 22], bh: [.25, .75], win: [8, 9, 4], dens: .22, sx: 3, sy: 4, ww: 1, wh: 1, gap: 4, body: 6, dark: 6, edge: 4 });
const C_MID = cityLayer(768, 118, 5, { bw: [22, 34], bh: [.28, .7], win: [7, 10, 3], dens: .3, sx: 4, sy: 5, ww: 2, wh: 2, gap: 14, body: 11, dark: 0, edge: 12, tex: 0 });
const C_NEAR = cityLayer(896, 104, 23, { bw: [44, 60], bh: [.3, .62], win: [7, 8, 14], dens: .2, sx: 7, sy: 8, ww: 4, wh: 3, gap: 46, body: 0, dark: 0, edge: 6 });
const SPINNER = sprite(['.........KKKKK............', '.......KKCCCCCKK..........', '.....KKCWCCCCCCCKKKK......', '..KKKGGGGCCCCCGGGGGGKKK...', '.KGGGGGGGGGGGGGGGGGGGGGKK.', 'KRGGLLLLGGGGGGGLLLLLGGGYYK', 'KRKKKKKKKKKKKKKKKKKKKKKYYK', '..KBBBK..........KBBBK....', '...KKK............KKK.....'], { K: 0, G: 12, C: 14, W: 1, L: 15, R: 2, Y: 7, B: 6 });
function flame(x, y, h, t, k) { for (let j = 0; j < h; j++) { const u = j / h, w = (3 + 7 * Math.sin(Math.min(1, u * 1.5) * 2.6)) * (1 - u * .5); for (let i = -w - 3; i <= w + 3; i++) { const X = x + i + 3 * u * SIN(t / 37 + k), n = noise(i * .22 + k * 9, j * .16 + t * .17), v = (1 - Math.abs(i) / (w + 1)) * 1.1 + n * .7 - u * 1.15; if (v > .28) px(X, y - j, dith(R.fire, v, X & 3, j)); } } }
function skyline(t, scroll, o = {}) {
  for (let y = 0; y < H; y++) { const v = y < 200 ? Math.pow(y / 190, 1.7) * .92 : .12, r = R.dusk; for (let x = 0; x < W; x++) V[y * W + x] = dith(r, v + (y > 60 ? (noise(x * .012 + t * .004, y * .06) - .5) * .16 : 0), x >> 1, y); }
  if (!o.nostar) for (let i = 0; i < 40; i++) if ((t + i * 13) % 90 > 8) px(hash(i, 1) * W, hash(i, 2) * 60, i % 3 ? 14 : 15);
  // Dos zigurats corporativos
  for (const [bx, s, z] of [[250, 1, .12], [118, .62, .08]]) {
    const cx = bx - scroll * z, y1 = 206, h = 104 * s, w = 104 * s;
    for (let j = 0; j < h; j++) { const u = j / h, hw = (.3 + .7 * u) * w, y = y1 - h + j; for (let i = -hw; i < hw; i++) { const X = cx + i | 0; if (X < 0 || X >= W) continue; const side = i > hw * .25, ln = (j % 7) === 0; V[(y | 0) * W + X] = ln ? (side ? 9 : 8) : hash(i / 2 | 0, j / 2 | 0) > (side ? .95 : .86) ? (hash(i | 0, t >> 5) > .1 ? 7 : 9) : side ? 0 : 9; } }
    rect(cx - .3 * w, y1 - h - 2, .6 * w, 2, 10); if (t % 60 < 30) px(cx, y1 - h - 4, 1);
    if (o.beams) for (const q of [-1, 1]) { const a = q * .25 + .22 * SIN(t / 330 + bx); for (let j = 0; j < 130; j++) { const y = y1 - h - 3 - j, c = cx + q * 20 * s + a * j; for (let i = -j * .05; i <= j * .05; i++) if (((c + i | 0) + (y | 0) & 1) === 0 && j < 126 - (i & 3) * 9) px(c + i, y, j < 50 ? 7 : 10); } }
  }
  blit(C_FAR, scroll * .28, 128);
  for (const [fx, k, per] of [[90, 1, 170], [330, 2, 230], [560, 3, 290]]) { const x = mod(fx - scroll * .4, 640) - 60, p = (t + k * 71) % per, h = p < 70 ? 62 * Math.sin(p / 70 * Math.PI) + PULSE * 6 : 7; rect(x - 3, 150, 7, 60, 0); rect(x - 4, 148, 9, 3, 11); flame(x, 148, h | 0, t, k); }
  blit(C_MID, scroll * .62, 124); rect(0, 242, W, 30, 0);
  // Neones
  for (const [nx, s, c, k] of [[120, 'SUEÑOS', 3, 1], [420, 'OVEJAS', 10, 2], [640, '6510', 13, 3]]) { const x = mod(nx - scroll * .62, 768) - 60, on = hash(t >> 2, k) > .06; rect(x - 3, 160, 14, s.length * 9 + 5, 0); if (on) { [...s].forEach((g, i) => chr(g, x, 163 + i * 9, c)); for (const a of [-4, 11]) line(x + a, 159, x + a, 165 + s.length * 9, c); } }
}
function cars(t, n = 4) { for (let i = 0; i < n; i++) { const sp = 1.1 + hash(i, 5) * 1.6, dir = i & 1 ? -1 : 1, x = mod(hash(i, 6) * 600 + t * sp * dir, 560) - 90, y = 58 + i * 23 + 7 * SIN(t / 190 + i * .3); if (i % 2 === 0) for (let j = 0; j < 46; j++) for (let q = -j * .22; q < j * .22; q++) if (((x + 26 + j | 0) + (y + 6 + q | 0) & 1) === 0 && hash(j, 1) > j / 60) px(x + 26 + j, y + 6 + q, j < 18 ? 7 : 8); spr(SPINNER, x, y, 1, dir < 0); if ((t >> 3) % 4 === i % 4) rect(x + 11, y - 2, 4, 2, i & 1 ? 14 : 2); } }
function rain(t, n, c1 = 14, c2 = 12, w = 2) { for (let i = 0; i < n; i++) { const s = 7 + hash(i, 2) * 5, l = 5 + hash(i, 3) * 9, y = mod(hash(i, 1) * 400 + t * s, H + 40) - 20, x = mod(hash(i, 4) * 500 - (y * .22), W + 20) - 10; line(x, y, x - l * .22, y + l, i % 3 ? c2 : c1); } }
const LG1 = logo('OVEJAS'), LG2 = logo('ELÉCTRICAS');
const shine = (ramp, t, s = 3) => (x, y) => ramp[mod((x * .5 + y * 1.5 - t * s) / 10 | 0, ramp.length * 4) < ramp.length ? mod((x * .5 + y * 1.5 - t * s) / 10 | 0, ramp.length * 4) : clamp(y / 40 * ramp.length | 0, 0, ramp.length - 1)];
PART.ciudad = (t, len) => {
  const s = t * .8; skyline(t, s, { beams: 1 }); cars(t); blit(C_NEAR, s * 1.3, 168); rain(t, 90);
  const cap = [[60, 330, 'UNA PRODUCCIÓN DE 2026', 'PARA UNA MÁQUINA DE 1982'], [1010, 1240, 'IDEA', 'PABLO FELIP (AKA NEXUS 10)'], [1270, 1500, 'CÓDIGO  GRÁFICOS  MÚSICA', 'CLAUDE'], [1530, 1800, 'HOMENAJE A LA DEMOSCENE', 'Y A PHILIP K. DICK']];
  for (const [a, b, l1, l2] of cap) if (t > a && t < b) { const k = Math.min(t - a, b - t) / 24, ch = l => [...l].map((c, i) => hash(i, 9) < k ? c : ' ').join(''); shadowText(ch(l1), 40, 14); shadowText(ch(l2), 54, 1); }
  if (t > 380 && t < 980) {
    const i1 = Math.pow(1 - clamp((t - 380) / 60, 0, 1), 3) * 420, i2 = Math.pow(1 - clamp((t - 420) / 60, 0, 1), 3) * 420, o = Math.pow(clamp((t - 930) / 50, 0, 1), 3) * 420;
    const wb = j => 3 * SIN(j / 50 + t / 100) * SIN(t / 300);
    drawLogo(LG1, 92 - i1 - o, 22, shine(R.ice.slice(2), t), 1, wb); drawLogo(LG2, 28 + i2 + o, 64, shine(R.fire.slice(1), t), 1, wb);
  }
};

/* ---------- Túnel ---------- */
const TW = 288, TH = 208, TMAP = (() => { const a = new Uint8Array(TW * TH), d = new Uint16Array(TW * TH), s = new Float32Array(TW * TH); for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) { const X = x - TW / 2 + .5, Y = y - TH / 2 + .5, r = Math.hypot(X, Y) * (1 + .06 * Math.cos(4 * Math.atan2(Y, X))), i = y * TW + x; a[i] = (Math.atan2(Y, X) / 6.28319 + .5) * 256; d[i] = 2600 / (r + 2); s[i] = clamp(r / 88, 0, 1); } return { a, d, s }; })();
const CIRC = (() => { const t = new Float32Array(64 * 64).fill(.34), r = rng(77); for (let i = 0; i < 64; i++) for (let j = 0; j < 64; j++) if (i % 32 === 0 || j % 32 === 0) t[j * 64 + i] = .05; for (let n = 0; n < 34; n++) { let x = r() * 16 | 0, y = r() * 16 | 0, d = r() * 4 | 0; for (let k = 0; k < 5; k++) { for (let q = 0; q < 4; q++) { t[mod(y * 4 + 2, 64) * 64 + mod(x * 4 + 2, 64)] = .78; const [a, b] = [[1, 0], [0, 1], [-1, 0], [0, -1]][d]; for (let z = 0; z < 4; z++) t[mod(y * 4 + 2 + b * z, 64) * 64 + mod(x * 4 + 2 + a * z, 64)] = .78; x += a; y += b; if (r() < .5) break; } if (r() < .4) d = (d + 1) % 4; } for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) t[mod(y * 4 + 2 + b, 64) * 64 + mod(x * 4 + 2 + a, 64)] = 1; } return t; })();
PART.tunel = (t, len) => {
  const cx = 48 + 40 * SIN(t / 310) | 0, cy = 36 + 30 * SIN(t / 230 + .2) | 0, rot = t * .5 + 30 * SIN(t / 400), z = t * 1.15, r = [R.neon, R.ice, R.fire, R.green][(t / 192 | 0) % 4];
  for (let y = 0; y < 136; y++) for (let x = 0; x < 192; x++) {
    const i = (y + cy) * TW + x + cx, u = TMAP.a[i] + rot & 63, v = TMAP.d[i] + z & 63, k = CIRC[v * 64 + u], pulse = k > .7 ? .35 * Math.max(0, SIN((TMAP.d[i] - t * 1.4) / 90)) : 0;
    const c = dith(r, (k + pulse + PULSE * .12) * TMAP.s[i] * 1.12, x, y), o = y * 2 * W + x * 2; V[o] = V[o + 1] = V[o + W] = V[o + W + 1] = c;
  }
  const fase = ['VIGILIA', 'SUEÑO LIGERO', 'SUEÑO PROFUNDO', 'FASE REM'][Math.min(3, t / 192 | 0)], q = t % 192; if (q > 16 && q < 150) shadowText(fase.slice(0, (q - 16) / 3), 240, 1);
};

/* ---------- Vuelo (vóxeles) ---------- */
const bh = (cx, cy) => { const h = hash(cx, cy); return h < .16 ? 0 : 12 + Math.pow(hash(cx + 91, cy), 2.6) * 92; };
const YB = new Int16Array(192);
PART.vuelo = (t, len) => {
  const px0 = 60 * SIN(t / 700), dir = .12 * Math.cos(t / 700 * 6.283), cz = t * 1.35, bank = .16 * SIN(t / 350 + .1), ch = 66 + 16 * SIN(t / 520 + .1), hor = 92, sc = 150;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) V[y * W + x] = dith(R.blue, y < 150 ? .02 + Math.pow(y / 150, 3) * .55 : .12, x >> 1, y);
  for (let i = 0; i < 60; i++) px(hash(i, 1) * W, hash(i, 2) * 90, i & 3 ? 14 : 1);
  ell(286 - dir * 200, 52, 27, 27, (x, y) => dith(R.dusk, .95 - Math.hypot(x - 278 + dir * 200, y - 44) / 60 - (noise(x * .13, y * .13) > .6 ? .13 : 0), x, y));
  YB.fill(H);
  for (let z = 7, dz = .5; z < 330; z += dz, dz = Math.max(.5, z * .013)) {
    const f = sc / z, fog = clamp(1 - z / 330, 0, 1);
    for (let c = 0; c < 192; c++) {
      if (YB[c] <= 0) continue; const sx = (c - 96) * 2, wx = px0 + 1000 + sx / sc * z + dir * z, wz = cz + z, cx = Math.floor(wx / 20), cy = Math.floor(wz / 20), fx = wx - cx * 20, fy = wz - cy * 20;
      let h = 0; if (fx > 4 && fy > 4) h = bh(cx, cy); { const nr = Math.abs(cx * 20 + 10 - 1000); if (nr < 85) h = Math.min(h, 6 + nr * .42); } if (h && fx > 8 && fy > 8 && fx < 16 && fy < 16 && hash(cx, cy + 50) > .5) h += 9;
      const y = Math.max(0, hor + (ch - h) * f + sx * bank | 0); if (y >= YB[c]) continue;
      const tint = hash(cx + 5, cy + 3), wc = tint < .4 ? 7 : tint < .65 ? 3 : tint < .85 ? 10 : 13, edge = h && (fy < 4.9 + dz * .6);
      for (let q = y; q < YB[c]; q++) {
        let col; if (h) {
          const wh = ch - (q - hor - sx * bank) / f, a = fy < 4.8 + dz ? fx : fy, w = hash(Math.floor(a / 1.6) + cx * 31, Math.floor(wh / 2.6) + cy * 17);
          if (q < y + 2 && z < 200) col = tint > .65 ? 3 : 14; else if (w > .66 && (z > 120 || (mod(a, 1.6) > .35 && mod(wh, 2.6) > .7))) col = fog > .3 ? wc : 8; else col = dith([0, 6, 11, 12], fog * (edge ? .62 : .34), c, q);
        } else { const lane = fx < 4 ? fx : fy; const car = hash(Math.floor(((fx < 4 ? wz : wx) + t * (lane < 2 ? .9 : -.9)) / 4), fx < 4 ? cx : cy + 77) > .6; col = car && Math.abs(lane - 2) > .5 && Math.abs(lane - 2) < 1.4 ? (lane < 2 ? 2 : 7) : 0; }
        V[q * W + c * 2] = V[q * W + c * 2 + 1] = col;
      }
      YB[c] = y;
    }
  }
  // Nuestro coche volador, visto desde atrás
  const x = 192 - bank * 260, y = 206 + 5 * SIN(t / 90), b = bank * 60, P = (a, c) => [x + a, y + c + a * b / 60];
  poly([P(-46, 12), P(-34, -2), P(34, -2), P(46, 12), P(40, 24), P(-40, 24)], (X, Y) => dith(R.grey, .62 - (Y - y) / 46, X, Y));
  poly([P(-26, -2), P(-16, -17), P(16, -17), P(26, -2)], (X, Y) => dith(R.ice, .3 + (y - Y) / 30 + (X - x) / 120, X, Y));
  poly([P(-58, 20), P(-44, 8), P(-36, 26), P(-52, 32)], 11); poly([P(58, 20), P(44, 8), P(36, 26), P(52, 32)], 11);
  for (const s of [-1, 1]) { poly([P(s * 40 - 7, 11), P(s * 40 + 7, 11), P(s * 40 + 7, 16), P(s * 40 - 7, 16)], PULSE > .4 ? 10 : 2); const q = 8 + hash(t, s + 3) * 9; poly([P(s * 46 - 6, 29), P(s * 46 + 6, 29), P(s * 46, 30 + q)], (X, Y) => dith(R.neon, 1 - (Y - y - 26) / 24, X, Y)); }
  if ((t >> 3) & 1) rect(x - 9, y - 21, 8, 3, 2); else rect(x + 1, y - 21, 8, 3, 14);
};
