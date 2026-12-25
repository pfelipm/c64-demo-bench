(function (global) {
  'use strict';

  const C64 = (global.C64Demo = global.C64Demo || {});

  // Pure-JS Klatt/SAM Cascade Formant Speech Synthesizer -> quantized C64 $D418 Digi
  // Uses true series (cascade) unit-DC-gain 2-pole resonators (Klatt 1980) for
  // crystal-clear vowel acoustics + dedicated bandpass fricative/plosive branch.
  const SAMPLE_RATE = 11025;

  // Phoneme table:
  // dur: ms (clear, deliberate robotic cadence)
  // v: voiced glottal amplitude (0..1)
  // f: fricative/aspiration noise amplitude (0..1), fc: noise bandpass center (Hz), fbw: noise bw (Hz)
  // f1,f2,f3: formant targets (Hz); optional f1e,f2e,f3e for diphthong glides
  // b1,b2,b3: formant bandwidths (Hz)
  // stop: true -> closure silence/murmur followed by crisp plosive burst
  const PHONEMES = {
    '_':  { dur: 110, v: 0,    f: 0,    f1: 500, f2: 1500, f3: 2500, b1: 80,  b2: 110, b3: 150 },
    '__': { dur: 280, v: 0,    f: 0,    f1: 500, f2: 1500, f3: 2500, b1: 80,  b2: 110, b3: 150 },

    // Pure vowels (calibrated Peterson-Barney / Klatt adult male formants)
    'IY': { dur: 155, v: 1.0,  f: 0,    f1: 270, f2: 2290, f3: 3010, b1: 55,  b2: 90,  b3: 140 }, // sheep, dream
    'IH': { dur: 110, v: 0.95, f: 0,    f1: 390, f2: 1990, f3: 2550, b1: 60,  b2: 95,  b3: 140 }, // electric, in, will
    'EH': { dur: 125, v: 1.0,  f: 0,    f1: 530, f2: 1840, f3: 2480, b1: 65,  b2: 100, b3: 145 }, // ready, test, electric
    'AE': { dur: 145, v: 1.0,  f: 0,    f1: 660, f2: 1720, f3: 2410, b1: 75,  b2: 110, b3: 155 }, // androids, kampff, than
    'AA': { dur: 145, v: 1.0,  f: 0,    f1: 730, f2: 1090, f3: 2440, b1: 75,  b2: 105, b3: 150 }, // father
    'AO': { dur: 160, v: 1.0,  f: 0,    f1: 570, f2: 840,  f3: 2410, b1: 70,  b2: 95,  b3: 145 }, // all, more, lost
    'AH': { dur: 105, v: 0.92, f: 0,    f1: 550, f2: 1200, f3: 2400, b1: 70,  b2: 105, b3: 150 }, // of, human, moments
    'UW': { dur: 150, v: 1.0,  f: 0,    f1: 300, f2: 870,  f3: 2240, b1: 60,  b2: 90,  b3: 140 }, // do, human

    // Diphthongs (smooth formant glides -> huge intelligibility boost!)
    'EY': { dur: 205, v: 1.0,  f: 0,    f1: 530, f2: 1850, f3: 2500, f1e: 290, f2e: 2260, f3e: 2900, b1: 65, b2: 95,  b3: 145 }, // rain
    'AY': { dur: 210, v: 1.0,  f: 0,    f1: 730, f2: 1100, f3: 2450, f1e: 310, f2e: 2200, f3e: 2800, b1: 70, b2: 100, b3: 145 }, // like, time
    'OY': { dur: 215, v: 1.0,  f: 0,    f1: 560, f2: 860,  f3: 2400, f1e: 300, f2e: 2240, f3e: 2850, b1: 70, b2: 100, b3: 145 }, // androids, voight
    'OW': { dur: 195, v: 1.0,  f: 0,    f1: 520, f2: 920,  f3: 2350, f1e: 320, f2e: 760,  f3e: 2250, b1: 65, b2: 95,  b3: 145 }, // those, moments

    // Liquids & Glides (R has iconic low F3 ~1550 Hz!)
    'R':  { dur: 95,  v: 0.85, f: 0,    f1: 420, f2: 1300, f3: 1560, b1: 70,  b2: 100, b3: 120 },
    'L':  { dur: 95,  v: 0.85, f: 0,    f1: 350, f2: 1050, f3: 2650, b1: 70,  b2: 100, b3: 150 },
    'W':  { dur: 90,  v: 0.85, f: 0,    f1: 300, f2: 720,  f3: 2200, b1: 65,  b2: 90,  b3: 145 },
    'Y':  { dur: 85,  v: 0.88, f: 0,    f1: 280, f2: 2250, f3: 2950, b1: 60,  b2: 95,  b3: 145 },

    // Nasals (clear low F1 murmur + labial/alveolar F2 locus)
    'M':  { dur: 95,  v: 0.78, f: 0,    f1: 270, f2: 900,  f3: 2200, b1: 85,  b2: 160, b3: 210 },
    'N':  { dur: 90,  v: 0.78, f: 0,    f1: 270, f2: 1680, f3: 2500, b1: 85,  b2: 160, b3: 210 },

    // Fricatives (dedicated bandpass frication center fc/fbw)
    'S':  { dur: 120, v: 0,    f: 0.82, fc: 4400, fbw: 1100, f1: 350, f2: 1750, f3: 2600, b1: 90, b2: 140, b3: 180 },
    'SH': { dur: 135, v: 0,    f: 0.88, fc: 2500, fbw: 950,  f1: 350, f2: 1950, f3: 2600, b1: 90, b2: 140, b3: 180 },
    'Z':  { dur: 105, v: 0.42, f: 0.58, fc: 4200, fbw: 1100, f1: 320, f2: 1750, f3: 2600, b1: 90, b2: 140, b3: 180 },
    'F':  { dur: 110, v: 0,    f: 0.55, fc: 3600, fbw: 1400, f1: 350, f2: 1100, f3: 2400, b1: 90, b2: 140, b3: 180 },
    'V':  { dur: 95,  v: 0.52, f: 0.38, fc: 3300, fbw: 1300, f1: 300, f2: 1150, f3: 2400, b1: 90, b2: 140, b3: 180 },
    'DH': { dur: 85,  v: 0.55, f: 0.32, fc: 3200, fbw: 1400, f1: 310, f2: 1550, f3: 2500, b1: 90, b2: 140, b3: 180 },
    'HH': { dur: 85,  v: 0,    f: 0.48, fc: 1750, fbw: 1200, f1: 500, f2: 1650, f3: 2500, b1: 90, b2: 140, b3: 180 },

    // Plosives (closure silence/voicebar + crisp spectral burst + acoustic F2/F3 locus!)
    'P':  { dur: 74,  v: 0,    f: 0.84, fc: 1350, fbw: 950,  f1: 300, f2: 820,  f3: 2200, b1: 90, b2: 140, b3: 180, stop: true },
    'T':  { dur: 72,  v: 0,    f: 0.90, fc: 3800, fbw: 1100, f1: 300, f2: 1780, f3: 2650, b1: 90, b2: 140, b3: 180, stop: true },
    'K':  { dur: 76,  v: 0,    f: 0.85, fc: 2050, fbw: 850,  f1: 300, f2: 2150, f3: 2450, b1: 90, b2: 140, b3: 180, stop: true },
    'B':  { dur: 72,  v: 0.40, f: 0.42, fc: 950,  fbw: 850,  f1: 260, f2: 820,  f3: 2200, b1: 90, b2: 140, b3: 180, stop: true, voicedStop: true },
    'D':  { dur: 72,  v: 0.44, f: 0.52, fc: 3400, fbw: 1000, f1: 260, f2: 1780, f3: 2650, b1: 90, b2: 140, b3: 180, stop: true, voicedStop: true }
  };

  function makeRes() {
    return { y1: 0, y2: 0 };
  }

  // Klatt (1980) exact unit-DC-gain 2-pole resonator for cascade vocal tract
  function stepCascadeRes(res, x, freq, bw) {
    const r = Math.exp(-Math.PI * bw / SAMPLE_RATE);
    const a1 = -2 * r * Math.cos(2 * Math.PI * freq / SAMPLE_RATE);
    const a2 = r * r;
    const gain = 1 + a1 + a2;
    const y = gain * x - a1 * res.y1 - a2 * res.y2;
    res.y2 = res.y1;
    res.y1 = y;
    return y;
  }

  // Bandpass resonator normalized to unit peak gain for fricatives & bursts
  function stepBandpass(res, x, freq, bw) {
    const r = Math.exp(-Math.PI * bw / SAMPLE_RATE);
    const w = 2 * Math.PI * Math.min(SAMPLE_RATE * 0.45, Math.max(200, freq)) / SAMPLE_RATE;
    const a1 = -2 * r * Math.cos(w);
    const a2 = r * r;
    const gain = (1 - r) * Math.sin(w);
    const y = gain * (x - res.y2) - a1 * res.y1 - a2 * res.y2;
    res.y2 = res.y1;
    res.y1 = y;
    return y;
  }

  function synthesizePhrase(phonemeList, opts = {}) {
    const basePitch = opts.pitch || 116;
    const pitchEnd = opts.pitchEnd || 92;
    const speed = opts.speed || 1.0;

    let totalSamples = 0;
    const segments = phonemeList.map((key) => {
      const p = PHONEMES[key] || PHONEMES['_'];
      const len = Math.max(32, Math.round((p.dur / 1000) * SAMPLE_RATE / speed));
      const seg = { p, start: totalSamples, len };
      totalSamples += len;
      return seg;
    });

    const out = new Float32Array(totalSamples);
    const r1 = makeRes();
    const r2 = makeRes();
    const r3 = makeRes();
    const r4 = makeRes();
    const fricRes = makeRes();

    let phase = 0;
    let tiltState = 0;
    let radPrev = 0;
    let seed = 0x51D6581;

    // Initialize formants to first phoneme so start doesn't swoop from neutral
    const firstP = segments[0] ? segments[0].p : PHONEMES['_'];
    let cf1 = firstP.f1, cf2 = firstP.f2, cf3 = firstP.f3;
    let cb1 = firstP.b1, cb2 = firstP.b2, cb3 = firstP.b3;
    let cfc = 2500, cfbw = 1000;

    for (let s = 0; s < segments.length; s++) {
      const seg = segments[s];
      const p = seg.p;
      const len = seg.len;
      const f1Start = p.f1, f2Start = p.f2, f3Start = p.f3;
      const f1End = p.f1e !== undefined ? p.f1e : p.f1;
      const f2End = p.f2e !== undefined ? p.f2e : p.f2;
      const f3End = p.f3e !== undefined ? p.f3e : p.f3;

      for (let i = 0; i < len; i++) {
        const gIdx = seg.start + i;
        const globalT = gIdx / totalSamples;
        const localT = i / len;

        // Natural dramatic speech pitch contour
        const pitch = basePitch + (pitchEnd - basePitch) * globalT + Math.sin(globalT * 12) * 1.6;
        const prevPhase = phase;
        phase += pitch / SAMPLE_RATE;
        let wrapped = false;
        if (phase >= 1) {
          phase -= 1;
          wrapped = true;
        }

        // Sharp LPC/SAM glottal impulse train with gentle natural voice tilt (-6 dB/oct)
        // Gives rich upper harmonics so F2 (up to 2500 Hz) & F3 (3000 Hz) ring clearly!
        const imp = wrapped ? 1.0 : -0.02;
        tiltState = imp + 0.62 * tiltState;
        const glotExc = tiltState;

        // Deterministic white noise
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const noise = ((seed >>> 16) / 32768) - 1;

        // Smooth coarticulation (time constant ~14 ms at 11025 Hz)
        const tf1 = f1Start + (f1End - f1Start) * localT;
        const tf2 = f2Start + (f2End - f2Start) * localT;
        const tf3 = f3Start + (f3End - f3Start) * localT;
        const alpha = 0.015;
        cf1 += (tf1 - cf1) * alpha;
        cf2 += (tf2 - cf2) * alpha;
        cf3 += (tf3 - cf3) * alpha;
        cb1 += (p.b1 - cb1) * alpha;
        cb2 += (p.b2 - cb2) * alpha;
        cb3 += (p.b3 - cb3) * alpha;
        if (p.fc) {
          cfc += (p.fc - cfc) * 0.10;
          cfbw += (p.fbw - cfbw) * 0.10;
        }

        let vAmp = p.v;
        let fAmp = p.f;
        if (p.stop) {
          // 58% closure -> 42% crisp release burst
          if (localT < 0.58) {
            vAmp = p.voicedStop ? 0.16 : 0;
            fAmp = 0;
          } else {
            const bt = (localT - 0.58) / 0.42;
            fAmp *= Math.exp(-bt * 3.0);
            vAmp = p.voicedStop ? 0.50 * bt : 0;
          }
        } else {
          const ramp = Math.min(1, localT * 10) * Math.min(1, (1 - localT) * 10);
          vAmp *= ramp;
          fAmp *= ramp;
        }

        // 1. Cascade vocal tract (F1 -> F2 -> F3 -> F4) + lip radiation (+6 dB/oct pre-emphasis)
        let vOut = 0;
        if (vAmp > 0.001 || Math.abs(r1.y1) > 0.0001) {
          let x = glotExc * vAmp;
          x = stepCascadeRes(r1, x, cf1, cb1);
          x = stepCascadeRes(r2, x, cf2, cb2);
          x = stepCascadeRes(r3, x, cf3, cb3);
          x = stepCascadeRes(r4, x, 3550, 260);
          // Lip radiation characteristic: brings F2/F3 into crystal-clear human intelligibility!
          vOut = x - 0.88 * radPrev;
          radPrev = x;
        }

        // 2. Parallel bandpass fricative / plosive burst branch (balanced against radiated vowels)
        const fOut = stepBandpass(fricRes, noise * fAmp, cfc, cfbw) * 0.55;

        out[gIdx] = vOut + fOut;
      }
    }

    // RMS-aware normalization + clean C64 digi quantization (5-bit Mahoney / $D418 style with subtle dither)
    let peak = 0.001;
    for (let i = 0; i < out.length; i++) {
      const a = Math.abs(out[i]);
      if (a > peak) peak = a;
    }
    const scale = 1.45 / peak;
    const levels = 31; // Authentic C64 crisp digi crunch while keeping consonants crystal clear
    for (let i = 0; i < out.length; i++) {
      const s = Math.tanh(out[i] * scale);
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const dither = (((seed >>> 16) / 65536) - 0.5) / levels;
      const q = Math.max(0, Math.min(levels, Math.round(((s * 0.5 + 0.5) + dither) * levels)));
      out[i] = (q / levels) * 2 - 1;
    }

    return out;
  }

  function buildAllDigis() {
    return {
      ready: {
        rate: SAMPLE_RATE,
        caption: 'READY. ELECTRIC SHEEP.',
        samples: synthesizePhrase(
          ['R','EH','D','IY','__','IH','L','EH','K','T','R','IH','K','_','SH','IY','P'],
          { pitch: 118, pitchEnd: 96, speed: 0.94 }
        )
      },
      vk: {
        rate: SAMPLE_RATE,
        caption: 'VOIGHT KAMPFF TEST.',
        samples: synthesizePhrase(
          ['V','OY','T','_','K','AE','M','F','_','T','EH','S','T'],
          { pitch: 112, pitchEnd: 90, speed: 0.92 }
        )
      },
      dream: {
        rate: SAMPLE_RATE,
        caption: 'DO ANDROIDS DREAM OF ELECTRIC SHEEP?',
        samples: synthesizePhrase(
          ['D','UW','_','AE','N','D','R','OY','D','Z','_','D','R','IY','M','_','AH','V','_','IH','L','EH','K','T','R','IH','K','_','SH','IY','P'],
          { pitch: 108, pitchEnd: 126, speed: 0.92 }
        )
      },
      nexus: {
        rate: SAMPLE_RATE,
        caption: 'MORE HUMAN THAN HUMAN.',
        samples: synthesizePhrase(
          ['M','AO','R','_','HH','Y','UW','M','AH','N','_','DH','AE','N','_','HH','Y','UW','M','AH','N'],
          { pitch: 106, pitchEnd: 88, speed: 0.88 }
        )
      },
      tears: {
        rate: SAMPLE_RATE,
        caption: 'ALL THOSE MOMENTS... LIKE TEARS IN RAIN.',
        samples: synthesizePhrase(
          ['AO','L','_','DH','OW','Z','_','M','OW','M','AH','N','T','S','__','L','AY','K','_','T','IY','R','Z','_','IH','N','_','R','EY','N'],
          { pitch: 102, pitchEnd: 82, speed: 0.82 }
        )
      }
    };
  }

  C64.VoiceSynth = {
    SAMPLE_RATE,
    synthesizePhrase,
    buildAllDigis
  };
})(window);
