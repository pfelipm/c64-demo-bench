/* ============================================================================
   sid.js — Emulación del MOS 6581/8580 (x3) + rutina de player a 50 Hz.
   Todo vive dentro de una única función para poder enviarla como texto a un
   AudioWorklet mediante un Blob (así funciona también con file://).
   ========================================================================== */
function SIDFactory() {
  'use strict';
  const CLOCK = 985248;            // 6510 PAL
  const OS = 4;                    // sobremuestreo
  // Ciclos por paso de envolvente (tabla del chip real)
  const RATE = [9, 32, 63, 95, 149, 220, 267, 313, 392, 977, 1954, 3126, 3907, 11720, 19532, 31251];
  const TRI = 0x10, SAW = 0x20, PUL = 0x40, NOI = 0x80, RING = 4, SYNC = 2;
  const M24 = 16777216;
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);

  class Voice {
    constructor() {
      this.acc = 0; this.inc = 0; this.freq = 0; this.pw = 2048; this.ctrl = 0;
      this.lfsr = 0x7ffff8; this.nout = 0; this.wrapped = false;
      this.env = 0; this.state = 2; this.cnt = 0; this.exp = 0;
      this.a = 0; this.d = 0; this.s = 0; this.r = 0;
    }
    gate(on) {
      if (on) { this.state = 0; this.cnt = 0; } else if (this.state !== 2) { this.state = 2; this.cnt = 0; }
    }
  }

  class Chip {
    constructor(sr) {
      this.cyc = CLOCK / (sr * OS); this.srOS = sr * OS;
      this.v = [new Voice(), new Voice(), new Voice()];
      this.v[0].src = this.v[2]; this.v[1].src = this.v[0]; this.v[2].src = this.v[1];
      this.lp = 0; this.bp = 0; this.route = 0; this.mode = 1; this.cut = 1000; this.cutT = 1000; this.q = 1;
      // FIR de diezmado (sinc enventanado)
      const N = this.N = 48; this.h = new Float32Array(N); let sum = 0;
      for (let i = 0; i < N; i++) {
        const x = i - (N - 1) / 2, fc = 0.42 / OS;
        const w = 0.42 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1)) + 0.08 * Math.cos(4 * Math.PI * i / (N - 1));
        sum += this.h[i] = Math.sin(2 * Math.PI * fc * x) / (Math.PI * x) * w;
      }
      for (let i = 0; i < N; i++) this.h[i] /= sum;
      this.buf = new Float32Array(N * 2); this.bi = 0;
    }
    envStep(v) {
      v.cnt += this.cyc;
      const p = RATE[v.state === 0 ? v.a : v.state === 1 ? v.d : v.r];
      while (v.cnt >= p) {
        v.cnt -= p;
        if (v.state === 0) { if (++v.env >= 255) { v.env = 255; v.state = 1; v.exp = 0; } continue; }
        const e = v.env, div = e > 93 ? 1 : e > 54 ? 2 : e > 26 ? 4 : e > 14 ? 8 : e > 6 ? 16 : 30;
        if (++v.exp >= div) {
          v.exp = 0;
          if (v.state === 1) { if (v.env > v.s * 17) v.env--; } else if (v.env > 0) v.env--;
        }
      }
    }
    osc(v) {
      const c = v.ctrl;
      let a = v.acc + v.inc; const old = v.acc;
      v.wrapped = false;
      if (a >= M24) { a -= M24; v.wrapped = true; }
      if ((c & SYNC) && v.src.wrapped) a = 0;
      v.acc = a;
      let out;
      if (c & NOI) {
        if (((old >> 19) & 1) === 0 && ((a >> 19) & 1) === 1) {
          const l = v.lfsr; v.lfsr = ((l << 1) & 0x7fffff) | (((l >> 22) ^ (l >> 17)) & 1);
          const s = v.lfsr;
          v.nout = ((s >> 9) & 0x800) | ((s >> 8) & 0x400) | ((s >> 5) & 0x200) | ((s >> 3) & 0x100) |
                   ((s >> 2) & 0x80) | ((s << 1) & 0x40) | ((s << 3) & 0x20) | ((s << 4) & 0x10);
        }
        out = v.nout;
      } else {
        out = 4095;
        if (c & TRI) {
          let m = a >= 8388608; if ((c & RING) && v.src.acc >= 8388608) m = !m;
          const t = (a >> 11) & 0xfff; out &= m ? (~t & 0xfff) : t;
        }
        if (c & SAW) out &= (a >> 12) & 0xfff;
        if (c & PUL) out &= (a >> 12) >= v.pw ? 4095 : 0;
        if (!(c & 0x70)) out = 2048;
      }
      return (out - 2048) / 2048;
    }
    sample() {
      const V = this.v, buf = this.buf, N = this.N;
      this.cut += (this.cutT - this.cut) * 0.01;
      const f = 2 * Math.sin(Math.PI * Math.min(this.cut, 18000) / this.srOS), q = this.q;
      for (let k = 0; k < OS; k++) {
        let dry = 0, wet = 0;
        for (let i = 0; i < 3; i++) {
          const v = V[i]; this.envStep(v);
          const o = this.osc(v) * v.env / 255 * v.gain;
          if (this.route >> i & 1) wet += o; else dry += o;
        }
        // Filtro de estado variable con ligera saturación, a la manera del 6581
        const hp = wet - this.lp - q * this.bp;
        this.bp += f * hp; this.bp -= this.bp * this.bp * this.bp * 0.004;
        this.lp += f * this.bp;
        let y = dry;
        if (this.mode & 1) y += this.lp; if (this.mode & 2) y += this.bp; if (this.mode & 4) y += hp;
        buf[this.bi] = buf[this.bi + N] = y; this.bi = (this.bi + 1) % N;
      }
      let s = 0; const h = this.h, b = this.bi;
      for (let i = 0; i < N; i++) s += buf[b + i] * h[i];
      return s * 0.4;
    }
  }

  /* Reverb de placa (topología Dattorro). El SID no la tiene, Vangelis sí. */
  class Plate {
    constructor(sr) {
      const k = sr / 29761, D = n => ({ b: new Float32Array(Math.ceil(n * k) + 40), i: 0, n: Math.round(n * k) });
      this.k = k; this.pre = D(1200);
      this.ap = [D(142), D(107), D(379), D(277)]; this.ag = [.75, .75, .625, .625];
      this.a1 = D(672); this.d1 = D(4453); this.a2 = D(1800); this.d2 = D(3720);
      this.b1 = D(908); this.e1 = D(4217); this.b2 = D(2656); this.e2 = D(3163);
      this.l1 = this.l2 = this.bw = 0; this.decay = 0.83; this.damp = 0.28; this.ph = 0; this.L = this.R = 0;
    }
    static rd(d) { return d.b[d.i]; }
    static wr(d, x) { d.b[d.i] = x; if (++d.i >= d.n) d.i = 0; }
    static tap(d, n) { let j = d.i - 1 - n; while (j < 0) j += d.n; return d.b[j]; }
    static allp(d, x, g) { const y = d.b[d.i], w = x - g * y; d.b[d.i] = w; if (++d.i >= d.n) d.i = 0; return y + g * w; }
    run(x) {
      const P = Plate, t = n => Math.round(n * this.k);
      let s = P.rd(this.pre); P.wr(this.pre, x);
      this.bw += 0.7 * (s - this.bw); s = this.bw;
      for (let i = 0; i < 4; i++) s = P.allp(this.ap[i], s, this.ag[i]);
      const fl = P.rd(this.d2), fr = P.rd(this.e2);
      let a = P.allp(this.a1, s + this.decay * fr, -0.7), o = P.rd(this.d1); P.wr(this.d1, a);
      this.l1 += (1 - this.damp) * (o - this.l1); P.wr(this.d2, P.allp(this.a2, this.l1 * this.decay, 0.5));
      a = P.allp(this.b1, s + this.decay * fl, -0.7); o = P.rd(this.e1); P.wr(this.e1, a);
      this.l2 += (1 - this.damp) * (o - this.l2); P.wr(this.e2, P.allp(this.b2, this.l2 * this.decay, 0.5));
      if (this.T === undefined) this.T = [266, 2974, 1913, 1996, 1990, 187, 1066, 353, 3627, 1228, 2673, 2111, 335, 121].map(t);
      const T = this.T;
      this.L = .6 * (P.tap(this.e1, T[0]) + P.tap(this.e1, T[1]) - P.tap(this.b2, T[2]) + P.tap(this.e2, T[3]) - P.tap(this.d1, T[4]) - P.tap(this.a2, T[5]) - P.tap(this.d2, T[6]));
      this.R = .6 * (P.tap(this.d1, T[7]) + P.tap(this.d1, T[8]) - P.tap(this.a2, T[9]) + P.tap(this.d2, T[10]) - P.tap(this.e1, T[11]) - P.tap(this.b2, T[12]) - P.tap(this.e2, T[13]));
    }
  }

  class Engine {
    constructor(sr, song) {
      this.sr = sr; this.song = song; this.chips = [0, 1, 2].map(() => new Chip(sr));
      this.plate = new Plate(sr); this.fx = true; this.fxG = 1; this.loK = 1 - Math.exp(-2 * Math.PI * 200 / sr);
      const dl = Math.round(sr * 0.36); this.dA = new Float32Array(dl); this.dB = new Float32Array(dl); this.di = 0;
      this.speech = []; this.sp = null; this.duck = this.duckT = 1; this.loL = this.loR = 0; this.dcL = this.dcR = this.pxL = this.pxR = 0; this.fade = 1;
      this.seek(0);
    }
    seek(frame) {
      this.frame = frame; this.acc = 0; this.sp = null;
      this.tr = this.song.tracks.map(t => {
        let i = 0; while (i < t.length && t[i].f < frame) i++;
        return { i, ev: null, age: 0, last: 0 };
      });
      this.fe = [0, 1, 2].map(() => ({ age: 9999, lvl: 0 }));
      for (const c of this.chips) for (const v of c.v) { v.gate(false); v.r = 3; v.gain = 1; }
    }
    /* Atenuación de la música (dB) en el frame F: empieza a bajar 1 s antes de la frase y vuelve en 1,6 s.
       Las frases muy seguidas comparten la misma bajada para que el volumen no "bombee". */
    duckAt(F) {
      const S = t => (t = Math.max(0, Math.min(1, t)), t * t * (3 - 2 * t));
      if (!this.zones || this.zones.of !== this.speech) {
        this.zones = []; this.zones.of = this.speech;
        for (const s of this.speech) {
          const e = s.f + s.data.length / s.rate * 50, z = this.zones[this.zones.length - 1];
          if (z && s.f - z.b < 100) { z.b = e; z.dB = Math.max(z.dB, s.duck || 6); } else this.zones.push({ a: s.f, b: e, dB: s.duck || 6 });
        }
      }
      let d = 0; for (const z of this.zones) if (F > z.a - 55 && F < z.b + 85) d = Math.max(d, z.dB * S((F - z.a + 53) / 50) * (1 - S((F - z.b) / 80)));
      return Math.pow(10, -d / 20);
    }
    /* Rutina de interrupción: se ejecuta 50 veces por segundo y solo escribe "registros" */
    tick() {
      const F = this.frame++, S = this.song; this.duckT = this.duckAt(F);
      for (let n = 0; n < 9; n++) {
        const t = this.tr[n], list = S.tracks[n], v = this.chips[n / 3 | 0].v[n % 3];
        if (t.i < list.length && list[t.i].f <= F) {
          const e = list[t.i++], I = S.inst[e.i]; t.last = t.ev ? t.ev.n : e.n; t.ev = e; t.age = 0; t.I = I;
          v.a = I.ad[0]; v.d = I.ad[1]; v.s = I.sr[0]; v.r = I.sr[1]; v.gain = (I.g || 1) * (e.v || 1); v.gate(true);
          const fs = this.seg(n / 3 | 0, F); if (fs && (fs.trig >> (n % 3) & 1)) this.fe[n / 3 | 0].age = 0;
        }
        const e = t.ev; if (!e) continue;
        const I = t.I, a = t.age++;
        if (a >= e.l) { if (a === e.l) v.gate(false); }
        let note = e.n, wave = I.w;
        if (I.wt && (a < I.wt.length)) { const s = I.wt[a]; wave = s[0]; note = s[2] ? s[1] : note + s[1]; }
        else if (I.wt && I.hold) { const s = I.wt[I.wt.length - 1]; wave = s[0]; note = s[2] ? s[1] : note + s[1]; }
        if (e.arp) note += e.arp[(a / (I.as || 1) | 0) % e.arp.length];
        if (I.port && a < I.port && t.last) note += (t.last - e.n) * Math.pow(1 - a / I.port, 2);
        if (I.scoop && a < 7) note += I.scoop * (1 - a / 7);
        if (I.rise) note += I.rise * a / e.l;
        if (I.vib && a > I.vib[0]) note += Math.sin((a - I.vib[0]) * I.vib[2]) * I.vib[1] * Math.min(1, (a - I.vib[0]) / 25);
        note += (I.det || 0) + (e.det || 0);
        v.freq = Math.min(65535, Math.round(hz(note) * M24 / CLOCK)); v.inc = v.freq * this.chips[0].cyc;
        v.ctrl = wave;
        if (I.pw) v.pw = Math.max(60, Math.min(4035, I.pw[0] + I.pw[1] * Math.sin(F * I.pw[2] + n)));
      }
      for (let c = 0; c < 3; c++) {
        const s = this.seg(c, F), e = this.fe[c], ch = this.chips[c]; if (!s) continue;
        e.age++;
        const at = s.att || 1, target = e.age < at ? e.age / at : (s.sus || 0) + (1 - (s.sus || 0)) * Math.exp(-(e.age - at) / (s.dec || 20));
        e.lvl += (target - e.lvl) * 0.6;
        const p = (F - s.f) / Math.max(1, s.end - s.f), base = s.to ? s.cut * Math.pow(s.to / s.cut, p) : s.cut;
        ch.cutT = Math.max(40, Math.min(16000, base * Math.pow(2, e.lvl * (s.env || 0) + (s.lfo ? s.lfo[0] * Math.sin(F * s.lfo[1]) : 0))));
        ch.mode = s.mode; ch.route = s.route; ch.q = 1 / (0.7 + s.res / 15 * 4);
      }
      for (const s of this.speech) if (s.f === F) this.sp = { d: s.data, p: 0, inc: s.rate / this.sr };
    }
    seg(c, F) { const l = this.song.filt[c]; let r = l[0]; for (const s of l) { if (s.f <= F) r = s; else break; } return r; }
    process(L, R) {
      const spf = this.sr / 50, C = this.chips, P = this.plate;
      for (let i = 0; i < L.length; i++) {
        if (this.frame < this.song.frames || this.acc > 0) { if (this.acc <= 0) { this.acc += spf; if (this.frame < this.song.frames) this.tick(); } this.acc--; }
        const a = C[0].sample(), b = C[1].sample(), c = C[2].sample();
        let sp = 0;
        if (this.sp) { const s = this.sp; sp = s.d[s.p | 0] || 0; s.p += s.inc; if (s.p >= s.d.length) this.sp = null; }
        this.duck += (this.duckT - this.duck) * 0.002;
        this.fxG += ((this.fx ? 1 : 0) - this.fxG) * 0.0005;
        const g = this.duck, w = this.fxG;
        // Eco ping-pong en corchea con puntillo
        const dA = this.dA, dB = this.dB, di = this.di, ea = dA[di], eb = dB[di];
        dA[di] = (b * .30 + c * .10) * w + eb * .42; dB[di] = ea * .42 + a * .05 * w; if (++this.di >= dA.length) this.di = 0;
        P.run((a * .55 + b * .62 + c * .22 + sp * .30 + (ea + eb) * .3) * w);
        let l = a * .80 + b * .62 + c * .85 + ea * .5 + P.L * .36, r = a * .50 + b * .80 + c * .85 + eb * .5 + P.R * .36;
        // Bajo 200 Hz la música cede solo la mitad (en dB): la voz queda libre y los graves siguen ahí
        this.loL += (l - this.loL) * this.loK; this.loR += (r - this.loR) * this.loK;
        const gl = Math.sqrt(g); l = l * g + this.loL * (gl - g) + sp * .85; r = r * g + this.loR * (gl - g) + sp * .85;
        this.dcL += (l - this.dcL) * 0.0008; this.dcR += (r - this.dcR) * 0.0008;
        L[i] = Math.tanh((l - this.dcL) * .62); R[i] = Math.tanh((r - this.dcR) * .62);
      }
    }
  }
  return { Engine };
}

/* Código que corre dentro del AudioWorklet */
const SID_WORKLET = '(' + function (F) {
  const { Engine } = F();
  registerProcessor('sid3', class extends AudioWorkletProcessor {
    constructor(o) {
      super(); this.e = new Engine(sampleRate, o.processorOptions.song); this.e.speech = o.processorOptions.speech; this.on = false;
      this.port.onmessage = m => {
        const d = m.data;
        if ('seek' in d) { this.e.seek(d.seek); this.on = true; this.port.postMessage({ t: currentTime, frame: d.seek }); }
        if ('fx' in d) this.e.fx = d.fx;
      };
    }
    process(i, out) { if (this.on) this.e.process(out[0][0], out[0][1] || out[0][0]); return true; }
  });
}.toString() + ')(' + SIDFactory.toString() + ')';
