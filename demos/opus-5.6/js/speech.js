/* ============================================================================
   speech.js — Sintetizador de voz por formantes en español, en el espíritu de
   SAM / Speak & Spell. Texto -> fonemas -> formantes -> digi de 6 bits.
   ========================================================================== */
const Speech = (() => {
  const RATE = 12000;
  // [F1,F2,F3, ms, vozAmp, ruidoAmp, ruidoHz, ruidoAncho]
  const PH = {
    a: [760, 1300, 2550, 105, 1, 0], e: [470, 1900, 2600, 95, .95, 0], i: [290, 2250, 3000, 85, .8, 0],
    o: [480, 920, 2500, 100, .95, 0], u: [320, 760, 2400, 90, .85, 0],
    j: [280, 2200, 3000, 50, .7, 0], w: [300, 680, 2300, 50, .7, 0],          // semivocales
    m: [260, 1000, 2200, 75, .42, 0], n: [270, 1500, 2500, 70, .42, 0], N: [270, 2100, 2800, 95, .45, 0],
    l: [350, 1350, 2700, 65, .6, 0], r: [400, 1400, 2300, 28, .28, 0], R: [420, 1350, 2200, 100, .6, 0],
    b: [280, 850, 2300, 60, .34, 0], d: [290, 1650, 2650, 55, .34, 0], g: [290, 1500, 2300, 60, .34, 0],
    y: [280, 2200, 3000, 70, .5, .05, 3000, 900],
    s: [300, 1700, 2600, 105, 0, .55, 4700, 1100], z: [300, 1400, 2600, 95, 0, .28, 4200, 2200],
    f: [300, 1100, 2400, 90, 0, .22, 3300, 3000], x: [400, 1500, 2400, 90, 0, .42, 1700, 900],
    C: [300, 2000, 2800, 85, 0, .6, 3000, 900],
    p: [300, 800, 2300, 14, 0, .5, 900, 900], t: [300, 1700, 2700, 14, 0, .6, 3600, 1500], k: [300, 1600, 2300, 22, 0, .6, 1900, 700],
    _: [400, 1400, 2500, 55, 0, 0], ',': [400, 1400, 2500, 260, 0, 0]
  };
  const VOW = 'aeiou';
  function phonemes(text) {
    const out = [];
    for (let tok of text.toLowerCase().replace(/[¿¡"]/g, '').match(/[a-záéíóúüñ]+|[.,?!…:]+/g) || []) {
      if (!/[a-zñáéíóúü]/.test(tok)) { out.push({ p: ',' }); continue; }
      const bare = tok.replace(/[áéíóú]/g, c => 'aeiou'['áéíóú'.indexOf(c)]);
      const L = []; const push = (p, src) => L.push({ p, src });
      for (let i = 0; i < bare.length; i++) {
        const c = bare[i], n = bare[i + 1] || '', acc = 'áéíóú'.includes(tok[i]);
        if (c === 'c') { if (n === 'h') { push('C'); i++; } else push('ei'.includes(n) && n ? 'z' : 'k'); }
        else if (c === 'q') { push('k'); if (n === 'u') i++; }
        else if (c === 'g') { if (n && 'ei'.includes(n)) push('x'); else { push('g'); if (n === 'u' && 'ei'.includes(bare[i + 2] || '-')) i++; } }
        else if (c === 'l' && n === 'l') { push('y'); i++; }
        else if (c === 'r') { if (n === 'r') { push('R'); i++; } else push(i === 0 ? 'R' : 'r'); }
        else if (c === 'h') continue;
        else if (c === 'j') push('x'); else if (c === 'ñ') push('N'); else if (c === 'v') push('b'); else if (c === 'z') push('z');
        else if (c === 'x') { push('k'); push('s'); } else if (c === 'ü') push('w');
        else if (c === 'y') push(n && VOW.includes(n) ? 'y' : 'i');
        else if ((c === 'i' || c === 'u') && !acc && ((n && VOW.includes(n)) || (i && VOW.includes(bare[i - 1])))) push(c === 'i' ? 'j' : 'w');
        else { push(c); if (acc) L[L.length - 1].st = 1; }
      }
      const vs = L.filter(q => VOW.includes(q.p));
      if (vs.length && !vs.some(q => q.st) && bare.length > 3) (/[aeiouns]$/.test(bare) && vs.length > 1 ? vs[vs.length - 2] : vs[vs.length - 1]).st = 1;
      out.push(...L);
      if (!VOW.includes(L[L.length - 1].p)) out.push({ p: '_', ms: 12 });
    }
    return out;
  }
  function say(text, o = {}) {
    const f0 = o.f0 || 92, speed = o.speed || 1, ph = phonemes(text), seg = [];
    const ask = /\?/.test(text);
    for (let i = 0; i < ph.length; i++) {
      const q = ph[i], d = PH[q.p]; if (!d) continue;
      if ('ptkC'.includes(q.p)) seg.push({ d: PH._, ms: 52, st: 0 });
      let ms = q.ms || d[3]; if (q.st) ms *= 1.38; if (i === ph.length - 1 || (ph[i + 1] && ph[i + 1].p === ',')) ms *= 1.3;
      seg.push({ d, ms, st: q.st || 0, p: q.p });
    }
    for (const s of seg) s.n = Math.round(s.ms / 1000 * RATE / speed);
    const total = seg.reduce((a, s) => a + s.n, 0) + 1200, out = new Float32Array(total);
    // Parámetros suavizados + tres resonadores en cascada + resonador de ruido
    let c = [500, 1500, 2500], av = 0, an = 0, nf = 3000, nb = 1000, pitch = f0, ph1 = 0, ph2 = 0, pos = 0, lpG = 0, seed = 1;
    const st = [0, 0, 0, 0].map(() => [0, 0]);
    const reso = (k, x, F, B) => {
      const r = Math.exp(-Math.PI * B / RATE), b1 = 2 * r * Math.cos(2 * Math.PI * Math.min(F, 5700) / RATE), b2 = -r * r, s = st[k];
      const y = (1 - b1 - b2) * x + b1 * s[0] + b2 * s[1]; s[1] = s[0]; s[0] = y; return y;
    };
    const last = seg.length - 1;
    for (let si = 0; si <= last + 1; si++) {
      const s = seg[si] || { d: PH._, n: 1200, st: 0 }, d = s.d, nx = seg[si + 1] || s;
      for (let i = 0; i < s.n && pos < total; i++, pos++) {
        const u = i / s.n, blend = u > .65 ? (u - .65) * .9 : 0;               // coarticulación
        for (let k = 0; k < 3; k++) c[k] += ((d[k] + (nx.d[k] - d[k]) * blend) - c[k]) * .0085;
        let tv = d[4] * (s.st ? 1.12 : .92);
        if (s.p === 'R') tv *= (Math.sin(u * Math.PI * 6) > -.1 ? 1 : .12);
        av += (tv - av) * (tv > av ? .02 : .025); an += (d[5] - an) * (s.n < 300 ? .06 : .012);
        if (d[5]) { nf = d[6]; nb = d[7]; }
        const prog = pos / total;
        const tgt = f0 * (1.1 - .2 * prog + (s.st ? .1 : 0) + (ask && prog > .82 ? (prog - .82) * 1.7 : 0));
        pitch += (tgt - pitch) * .0012;
        ph1 += pitch / RATE; if (ph1 >= 1) ph1 -= 1; ph2 += pitch * .502 / RATE; if (ph2 >= 1) ph2 -= 1;
        const gl = p => p < .4 ? Math.sin(Math.PI * p / .4) ** 2 : p < .55 ? -.55 * Math.sin(Math.PI * (p - .4) / .15) : 0;
        const src = gl(ph1) + .35 * gl(ph2);
        const pre = src - .72 * lpG; lpG = src;
        seed = (seed * 16807) % 2147483647; const wn = seed / 1073741823 - 1;
        const x = (pre + wn * .015) * av;
        const y = reso(2, reso(1, reso(0, x, c[0], 70), c[1], 95), c[2], 150);
        const direct = reso(3, wn * an, nf, nb);
        out[pos] = y * 1.9 + direct * .42;
      }
    }
    // Normaliza, comprime y cuantiza a 6 bits: digi "a la Mahoney"
    let pk = 0; for (const x of out) pk = Math.max(pk, Math.abs(x));
    for (let i = 0; i < total; i++) out[i] = Math.round(Math.tanh(out[i] / pk * 2.6) * 31) / 31;
    return { data: out, rate: RATE };
  }
  return { say, phonemes };
})();
