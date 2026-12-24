/**
 * ELECTRIC SHEEP // 6510
 * Sample-Accurate MOS 6581 / 8580 SID Synthesizer, 50Hz PAL CIA Tracker,
 * & Authentic S.A.M. (Software Automatic Mouth) 4-Bit $D418 Speech Engine.
 * 100% Pure Web Audio API DSP - Zero external dependencies.
 */
(function () {
  'use strict';

  // SID Waveform bitmasks (matching $D404 / $D40B / $D412 control registers)
  const WAVE_TRI   = 0x10;
  const WAVE_SAW   = 0x20;
  const WAVE_PULSE = 0x40;
  const WAVE_NOISE = 0x80;

  // S.A.M. Phoneme Formant Table:
  // [F1 Hz, F2 Hz, F3 Hz, A1, A2, A3, voiced(0/1), noiseGain, noiseFreqHz, defaultMs]
  const PHONEMES = {
    '_':  [300, 1200, 2400, 0.00, 0.00, 0.00, 0, 0.00, 2000,  55], // pause
    'IY': [280, 2280, 2950, 0.90, 0.55, 0.25, 1, 0.00, 2500, 115], // EEl, shEEp
    'IH': [390, 1980, 2550, 0.92, 0.50, 0.20, 1, 0.00, 2400,  95], // bIt, In
    'EH': [530, 1820, 2480, 0.95, 0.52, 0.20, 1, 0.00, 2400, 105], // ElEctric
    'AE': [660, 1700, 2410, 0.95, 0.55, 0.22, 1, 0.00, 2300, 120], // AndrOid, kAmpff
    'AA': [740, 1120, 2440, 0.98, 0.50, 0.18, 1, 0.00, 2000, 125], // fAther, lOst
    'AO': [570,  860, 2410, 0.95, 0.45, 0.15, 1, 0.00, 1800, 120], // All, mOments
    'UH': [440, 1020, 2240, 0.90, 0.42, 0.15, 1, 0.00, 1900,  95], // bOOk
    'UW': [310,  870, 2240, 0.92, 0.38, 0.14, 1, 0.00, 1700, 125], // dO, yOU, hUman
    'AH': [620, 1220, 2390, 0.94, 0.48, 0.18, 1, 0.00, 2100,  95], // Of, bUt
    'ER': [490, 1360, 1690, 0.90, 0.52, 0.28, 1, 0.00, 1800, 120], // mERcER
    // Diphthongs will expand into 2 smooth target frames in parser:
    // Consonants / sonorants:
    'M':  [260, 1000, 2200, 0.72, 0.18, 0.08, 1, 0.00, 1500,  85],
    'N':  [270, 1450, 2450, 0.72, 0.24, 0.10, 1, 0.00, 1800,  80],
    'NG': [260, 1900, 2600, 0.68, 0.22, 0.10, 1, 0.00, 2000,  85],
    'L':  [360, 1050, 2550, 0.80, 0.35, 0.16, 1, 0.00, 2200,  85],
    'R':  [380, 1280, 1620, 0.82, 0.44, 0.24, 1, 0.00, 1700,  85],
    'W':  [300,  700, 2200, 0.82, 0.30, 0.10, 1, 0.00, 1500,  80],
    'Y':  [270, 2150, 2900, 0.82, 0.48, 0.22, 1, 0.00, 2600,  80],
    'V':  [290, 1100, 2300, 0.55, 0.18, 0.08, 1, 0.28, 3200,  80],
    'Z':  [310, 1550, 2600, 0.52, 0.20, 0.10, 1, 0.45, 5200,  90],
    'DH': [320, 1350, 2450, 0.55, 0.20, 0.10, 1, 0.26, 3400,  75], // THe, THan
    // Unvoiced fricatives:
    'S':  [400, 1800, 2800, 0.00, 0.00, 0.00, 0, 0.72, 5800, 105],
    'SH': [400, 1900, 2500, 0.00, 0.00, 0.00, 0, 0.74, 3400, 110],
    'F':  [400, 1300, 2400, 0.00, 0.00, 0.00, 0, 0.46, 3600,  95],
    'TH': [400, 1500, 2500, 0.00, 0.00, 0.00, 0, 0.42, 4200,  90],
    'HH': [520, 1500, 2450, 0.00, 0.00, 0.00, 0, 0.44, 2400,  75],
    // Plosive bursts (preceded automatically by brief closure gap):
    'P':  [400, 1100, 2250, 0.00, 0.00, 0.00, 0, 0.55, 1800,  42],
    'T':  [450, 1750, 2700, 0.00, 0.00, 0.00, 0, 0.65, 4400,  45],
    'K':  [450, 1450, 2400, 0.00, 0.00, 0.00, 0, 0.62, 2500,  48],
    'B':  [320, 1050, 2250, 0.65, 0.25, 0.10, 1, 0.28, 1500,  48],
    'D':  [330, 1650, 2550, 0.65, 0.28, 0.12, 1, 0.30, 3200,  48],
    'G':  [320, 1450, 2350, 0.65, 0.28, 0.12, 1, 0.30, 2200,  50]
  };

  // Diphthong expansions -> [partA, partB]
  const DIPHTHONGS = {
    'AY': [['AA', 85], ['IY', 65]], // lIke, tIme, dIe
    'EY': [['EH', 80], ['IY', 65]], // rAIn
    'OY': [['AO', 85], ['IY', 65]], // vOIgt, andrOIds
    'AW': [['AA', 85], ['UW', 65]], // nOW
    'OW': [['AO', 80], ['UW', 65]]  // mOments
  };

  const PLOSIVES = new Set(['P', 'T', 'K', 'B', 'D', 'G']);

  // Curated S.A.M. pronunciation lexicon for iconic demo lines
  const LEXICON = {
    'ELECTRIC':   ['IH', 'L', 'EH', 'K', 'T', 'R', 'IH', 'K'],
    'SHEEP':      ['SH', 'IY', 'P'],
    'VOIGT':      ['V', 'OY', 'T'],
    'KAMPFF':     ['K', 'AE', 'M', 'P', 'F'],
    'TEST':       ['T', 'EH', 'S', 'T'],
    'SUBJECT':    ['S', 'AH', 'B', 'D', 'SH', 'EH', 'K', 'T'],
    'NEXUS':      ['N', 'EH', 'K', 'S', 'AH', 'S'],
    'SIX':        ['S', 'IH', 'K', 'S'],
    'DO':         ['D', 'UW'],
    'ANDROIDS':   ['AE', 'N', 'D', 'R', 'OY', 'D', 'Z'],
    'DREAM':      ['D', 'R', 'IY', 'M'],
    'OF':         ['AH', 'V'],
    'MORE':       ['M', 'AO', 'R'],
    'HUMAN':      ['HH', 'Y', 'UW', 'M', 'AH', 'N'],
    'THAN':       ['DH', 'AE', 'N'],
    'LIKE':       ['L', 'AY', 'K'],
    'TEARS':      ['T', 'IY', 'R', 'Z'],
    'IN':         ['IH', 'N'],
    'RAIN':       ['R', 'EY', 'N'],
    'TIME':       ['T', 'AY', 'M'],
    'TO':         ['T', 'UW'],
    'DIE':        ['D', 'AY'],
    'SYSTEM':     ['S', 'IH', 'S', 'T', 'AH', 'M'],
    'READY':      ['R', 'EH', 'D', 'IY'],
    'EMPATHY':    ['EH', 'M', 'P', 'AH', 'TH', 'IY'],
    'BASELINE':   ['B', 'EY', 'S', 'L', 'AY', 'N'],
    'MEMORY':     ['M', 'EH', 'M', 'ER', 'IY'],
    'LOST':       ['L', 'AO', 'S', 'T'],
    'STAY':       ['S', 'T', 'EY'],
    'FOREVER':    ['F', 'AO', 'R', 'EH', 'V', 'ER'],
    'DREAMS':     ['D', 'R', 'IY', 'M', 'Z'],
    'THE':        ['DH', 'AH'],
    'SPARKS':     ['S', 'P', 'AA', 'R', 'K', 'S'],
    'DARK':       ['D', 'AA', 'R', 'K'],
    'END':        ['EH', 'N', 'D'],
    'SILICON':    ['S', 'IH', 'L', 'IH', 'K', 'AH', 'N'],
    'LIGHT':      ['L', 'AY', 'T']
  };

  function midiToHz(note) {
    return 440 * Math.pow(2, (note - 69) / 12);
  }

  // Instrument Presets (authentic C64 SID patches!)
  // Every instrument defines ADSR, waveform, pulse-width & PWM LFO, vibrato, glide, filter routing, and optional frame wavetable!
  const INSTRUMENTS = {
    // 0: Silent
    none: { wave: WAVE_PULSE, a: 0.002, d: 0.05, s: 0, r: 0.02, pw: 0.5, pwmSpeed: 0, pwmDepth: 0, filt: false },

    // 1: Vangelis CS-80 SID Brass Lead (Pulse+Saw combined, lush PWM, portamento, delayed vibrato, routed through 6581 LP filter)
    cs80Lead: {
      wave: WAVE_PULSE | WAVE_SAW,
      a: 0.055, d: 0.35, s: 0.78, r: 0.42,
      pw: 0.42, pwmSpeed: 1.7, pwmDepth: 0.24,
      vibDelay: 12, vibSpeed: 5.4, vibDepth: 0.16, // semitones
      glide: 0.18,
      filt: true, gain: 0.92
    },

    // 2: Expressive Tears-in-Rain Solo Lead (Singing PWM Pulse + smooth glide + warm filter)
    tearsLead: {
      wave: WAVE_PULSE,
      a: 0.085, d: 0.45, s: 0.74, r: 0.65,
      pw: 0.34, pwmSpeed: 1.3, pwmDepth: 0.28,
      vibDelay: 10, vibSpeed: 5.0, vibDepth: 0.20,
      glide: 0.24,
      filt: true, gain: 0.92
    },

    // 3: Driving SID Octave Saw Bass (routed through resonant LP filter)
    sawBass: {
      wave: WAVE_SAW,
      a: 0.003, d: 0.16, s: 0.42, r: 0.09,
      pw: 0.5, pwmSpeed: 0, pwmDepth: 0,
      glide: 0.0,
      filt: true, gain: 0.95
    },

    // 4: Deep Vangelis Drone / Sub-Pad Bass (PWM Pulse + Saw)
    droneBass: {
      wave: WAVE_PULSE | WAVE_SAW,
      a: 0.09, d: 0.5, s: 0.80, r: 0.55,
      pw: 0.48, pwmSpeed: 0.8, pwmDepth: 0.26,
      glide: 0.12,
      filt: true, gain: 0.88
    },

    // 5: 50Hz C64 Fast-Arpeggio Chord Voice (crystalline PWM Pulse)
    arpChord: {
      wave: WAVE_PULSE,
      a: 0.008, d: 0.28, s: 0.58, r: 0.25,
      pw: 0.32, pwmSpeed: 2.3, pwmDepth: 0.22,
      filt: true, gain: 0.70
    },

    // 6: Bright Demoscene Trackmo Hero Lead (Hubbard/Tel style fast attack PWM + vibrato)
    heroLead: {
      wave: WAVE_PULSE,
      a: 0.005, d: 0.22, s: 0.72, r: 0.20,
      pw: 0.28, pwmSpeed: 3.1, pwmDepth: 0.25,
      vibDelay: 6, vibSpeed: 6.2, vibDepth: 0.18,
      glide: 0.09,
      filt: false, gain: 0.82
    },

    // 7: C64 Wavetable Kick + Bass Combo (2 frames Noise/Tri thump -> settles on Saw Bass!)
    kickBass: {
      wave: WAVE_SAW,
      a: 0.001, d: 0.15, s: 0.46, r: 0.08,
      pw: 0.5, pwmSpeed: 0, pwmDepth: 0,
      filt: true, gain: 0.98,
      waveTable: [
        { wave: WAVE_NOISE, fixedHz: 1100 },
        { wave: WAVE_TRI,   fixedHz: 95 },
        { wave: WAVE_TRI,   fixedHz: 58 },
        { wave: WAVE_SAW,   fixedHz: 0 } // 0 = return to played note!
      ]
    },

    // 8: C64 Wavetable Snare + HiHat Burst
    sidSnare: {
      wave: WAVE_NOISE,
      a: 0.001, d: 0.14, s: 0.0, r: 0.08,
      pw: 0.5, pwmSpeed: 0, pwmDepth: 0,
      filt: false, gain: 0.76,
      waveTable: [
        { wave: WAVE_NOISE, fixedHz: 4200 },
        { wave: WAVE_PULSE, fixedHz: 195 },
        { wave: WAVE_NOISE, fixedHz: 3100 },
        { wave: WAVE_PULSE, fixedHz: 145 },
        { wave: WAVE_NOISE, fixedHz: 2400 }
      ]
    },

    // 9: Metallic Hi-Hat / Voigt-Kampff Pulse Tick
    sidHat: {
      wave: WAVE_NOISE,
      a: 0.001, d: 0.045, s: 0.0, r: 0.03,
      pw: 0.5, pwmSpeed: 0, pwmDepth: 0,
      filt: false, gain: 0.48,
      waveTable: [
        { wave: WAVE_NOISE, fixedHz: 7600 },
        { wave: WAVE_NOISE, fixedHz: 6200 }
      ]
    },

    // 10: Los Angeles Thunder / Rain Breath (Filtered SID Noise)
    atmoNoise: {
      wave: WAVE_NOISE,
      a: 0.18, d: 0.9, s: 0.35, r: 0.85,
      pw: 0.5, pwmSpeed: 0, pwmDepth: 0,
      filt: true, gain: 0.60
    },

    // 11: Ring-Modulated Blade Runner Chime / Bell (Triangle + RingMod with Voice-1)
    ringBell: {
      wave: WAVE_TRI,
      ringMod: true,
      a: 0.004, d: 0.42, s: 0.15, r: 0.45,
      pw: 0.5, pwmSpeed: 0, pwmDepth: 0,
      filt: false, gain: 0.68
    }
  };

  class SIDVoice {
    constructor(index) {
      this.index = index;
      this.phase = 0;
      this.freqHz = 220;
      this.targetFreqHz = 220;
      this.baseMidi = 60;
      this.targetMidi = 60;

      this.wave = WAVE_PULSE;
      this.ringMod = false;
      this.hardSync = false;
      this.pw = 0.5;
      this.pwmPhase = index * 1.7;

      // ADSR state: 0=idle, 1=attack, 2=decay, 3=sustain, 4=release
      this.envState = 0;
      this.envLevel = 0;
      this.gate = false;

      this.inst = INSTRUMENTS.none;
      this.frameAge = 0;
      this.arpNotes = null; // array of semitone offsets e.g. [0, 4, 7, 12]
      this.arpIdx = 0;

      // 23-bit SID LFSR noise shift register
      this.lfsr = 0x7ffff8 - index * 0x13579;
      this.noiseOut = 0;
      this.prevPhase = 0;
      this.muted = false;
    }

    trigger(midi, instName, arpOffsets = null, legato = false) {
      const inst = INSTRUMENTS[instName] || INSTRUMENTS.cs80Lead;
      const wasActive = this.envState !== 0 && this.envLevel > 0.02;
      this.inst = inst;
      this.wave = inst.wave;
      this.ringMod = !!inst.ringMod;
      this.arpNotes = arpOffsets;
      this.arpIdx = 0;
      this.targetMidi = midi;

      if (!wasActive || !inst.glide || !legato) {
        this.baseMidi = midi;
      }
      this.targetFreqHz = midiToHz(this.baseMidi);
      if (!legato || !wasActive) {
        this.freqHz = this.targetFreqHz;
        this.frameAge = 0;
        this.envState = 1; // Attack
      } else if (this.envState === 4 || this.envLevel < inst.s * 0.95) {
        // Re-engage smooth Attack from current envLevel if previous note had entered Release
        this.envState = 1;
      }
      this.gate = true;
    }

    release() {
      if (this.gate) {
        this.gate = false;
        if (this.envState !== 0) this.envState = 4;
      }
    }

    // Executed at 50 Hz PAL CIA Timer interrupt!
    tick50Hz() {
      const inst = this.inst;
      this.frameAge++;

      // Portamento / Glide (smooth CS-80 pitch slide in semitones per 50Hz tick)
      if (inst.glide && Math.abs(this.targetMidi - this.baseMidi) > 0.001) {
        const diff = this.targetMidi - this.baseMidi;
        const step = Math.max(0.15, Math.abs(diff) * inst.glide);
        if (Math.abs(diff) <= step) this.baseMidi = this.targetMidi;
        else this.baseMidi += Math.sign(diff) * step;
      }

      // 50Hz C64 Arpeggio Table
      let noteMidi = this.baseMidi;
      if (this.arpNotes && this.arpNotes.length > 0) {
        noteMidi += this.arpNotes[this.arpIdx % this.arpNotes.length];
        this.arpIdx++;
      }

      // Delayed Vibrato
      if (inst.vibDepth && this.frameAge > (inst.vibDelay || 0)) {
        const ramp = Math.min(1, (this.frameAge - (inst.vibDelay || 0)) / 15);
        noteMidi += Math.sin(this.frameAge * 0.02 * Math.PI * 2 * (inst.vibSpeed || 5)) * inst.vibDepth * ramp;
      }

      // Wavetable override (classic C64 drum+bass / snare wavetables)
      if (inst.waveTable && this.frameAge <= inst.waveTable.length) {
        const wt = inst.waveTable[this.frameAge - 1];
        this.wave = wt.wave;
        if (wt.fixedHz > 0) {
          this.freqHz = wt.fixedHz;
        } else {
          this.freqHz = midiToHz(noteMidi);
        }
      } else {
        this.wave = inst.wave;
        this.freqHz = midiToHz(noteMidi);
      }

      // PWM LFO modulation
      if (inst.pwmSpeed) {
        this.pwmPhase += (inst.pwmSpeed / 50) * Math.PI * 2;
        this.pw = Math.max(0.08, Math.min(0.92, inst.pw + Math.sin(this.pwmPhase) * (inst.pwmDepth || 0)));
      } else {
        this.pw = inst.pw || 0.5;
      }
    }

    sample(invSampleRate, modVoice) {
      if (this.envState === 0) return 0;

      // Advance ADSR envelope
      const inst = this.inst;
      if (this.envState === 1) {
        const rate = 1 / Math.max(0.001, inst.a);
        this.envLevel += rate * invSampleRate;
        if (this.envLevel >= 1) {
          this.envLevel = 1;
          this.envState = 2;
        }
      } else if (this.envState === 2) {
        const rate = (1 - inst.s) / Math.max(0.004, inst.d);
        this.envLevel -= rate * invSampleRate;
        if (this.envLevel <= inst.s) {
          this.envLevel = inst.s;
          this.envState = 3;
        }
      } else if (this.envState === 4) {
        const rate = 1 / Math.max(0.005, inst.r);
        this.envLevel -= rate * invSampleRate;
        if (this.envLevel <= 0.0001) {
          this.envLevel = 0;
          this.envState = 0;
          return 0;
        }
      }

      // Advance 0..1 phase accumulator
      this.prevPhase = this.phase;
      this.phase += this.freqHz * invSampleRate;

      if (this.phase >= 1) {
        this.phase -= Math.floor(this.phase);
        // Clock 23-bit SID Galois/Fibonacci LFSR on phase wrap (and mid-cycle for crisp high frequencies)
        const bit = ((this.lfsr >> 22) ^ (this.lfsr >> 17)) & 1;
        this.lfsr = ((this.lfsr << 1) | bit) & 0x7fffff;
        this.noiseOut = ((this.lfsr & 0xfff) / 2048) - 1;
      } else if (this.prevPhase < 0.5 && this.phase >= 0.5 && (this.wave & WAVE_NOISE)) {
        const bit = ((this.lfsr >> 22) ^ (this.lfsr >> 17)) & 1;
        this.lfsr = ((this.lfsr << 1) | bit) & 0x7fffff;
        this.noiseOut = ((this.lfsr & 0xfff) / 2048) - 1;
      }

      const p = this.phase;
      let out = 0;
      let count = 0;

      if (this.wave & WAVE_TRI) {
        let tri = p < 0.5 ? (p * 4 - 1) : (3 - p * 4);
        if (this.ringMod && modVoice) {
          tri *= modVoice.phase < 0.5 ? 1 : -1;
        }
        out += tri;
        count++;
      }
      if (this.wave & WAVE_SAW) {
        out += 2 * p - 1;
        count++;
      }
      if (this.wave & WAVE_PULSE) {
        out += p < this.pw ? 1 : -1;
        count++;
      }
      if (this.wave & WAVE_NOISE) {
        out += this.noiseOut;
        count++;
      }

      // Combined SID waveforms (e.g. Pulse+Saw on 6581/8580 have slightly notched analog AND interaction)
      if (count > 1) {
        out = (out / count) * 1.15;
      }

      return out * this.envLevel * (inst.gain || 0.85);
    }
  }

  // Authentic S.A.M. (Software Automatic Mouth) 4-Bit $D418 Formant Speech Synthesizer
  class SAM4BitEngine {
    constructor() {
      this.queue = [];
      this.active = false;
      this.currentText = '';
      this.frameIdx = 0;
      this.frameElapsed = 0;

      // Interpolated live formant parameters
      this.f0 = 104;
      this.f1 = 500;
      this.f2 = 1500;
      this.f3 = 2500;
      this.a1 = 0;
      this.a2 = 0;
      this.a3 = 0;
      this.noiseGain = 0;
      this.noiseFreq = 3500;

      // Glottal & formant phase accumulators (exact 1982 S.A.M. glottal-reset harmonic sum!)
      this.glottalPhase = 0;
      this.p1 = 0;
      this.p2 = 0;
      this.p3 = 0;
      this.noiseBp = 0;
      this.noiseLp = 0;
      this.lfsr = 0x5a3c9;

      // 7812 Hz C64 $D418 4-bit sample-and-hold state
      this.holdAccum = 0;
      this.heldSample = 0;
      this.d418Register = 0; // 0..15 live 4-bit nibble for VIC-II $D020 raster bars!
      this.muted = false;
    }

    speak(phrase, basePitchHz = 102, speedScale = 1.0) {
      const clean = phrase.toUpperCase().replace(/[^A-Z0-9\s.\-?]/g, ' ');
      const words = clean.trim().split(/\s+/);
      const frames = [];

      // Smooth 200ms pre-roll so gentle music ducking settles naturally before first phoneme
      frames.push({ ...this._makeFrame('_', basePitchHz, 200) });

      for (let wi = 0; wi < words.length; wi++) {
        let w = words[wi];
        const isQuestion = w.endsWith('?');
        const isPause = w.endsWith('.') || w.endsWith('-');
        w = w.replace(/[^A-Z0-9]/g, '');
        if (!w) continue;

        const phones = LEXICON[w] || this._fallbackSpellToPhonemes(w);
        for (let pi = 0; pi < phones.length; pi++) {
          const ph = phones[pi];
          // Robotic stepped prosody (slight declarative drop or question rise at end)
          const wordProg = pi / Math.max(1, phones.length);
          let pitch = basePitchHz * (1.02 - wordProg * 0.05);
          if (isQuestion && wi === words.length - 1) {
            pitch = basePitchHz * (0.96 + wordProg * 0.18);
          }

          if (DIPHTHONGS[ph]) {
            for (const [subPh, dur] of DIPHTHONGS[ph]) {
              frames.push(this._makeFrame(subPh, pitch, dur / speedScale));
            }
          } else {
            if (PLOSIVES.has(ph)) {
              // Brief silent closure before plosive burst makes T/K/P/D/B super crisp!
              frames.push(this._makeFrame('_', pitch, 28 / speedScale));
            }
            frames.push(this._makeFrame(ph, pitch, (PHONEMES[ph]?.[9] || 90) / speedScale));
          }
        }

        // Inter-word robotic gap
        frames.push(this._makeFrame('_', basePitchHz * 0.94, (isPause ? 160 : 68) / speedScale));
      }

      this.queue = frames;
      this.frameIdx = 0;
      this.frameElapsed = 0;
      this.active = frames.length > 0;
      this.currentText = phrase;
    }

    _makeFrame(code, f0, durMs) {
      const p = PHONEMES[code] || PHONEMES['_'];
      return {
        f0,
        f1: p[0],
        f2: p[1],
        f3: p[2],
        a1: p[6] ? p[3] : 0,
        a2: p[6] ? p[4] : 0,
        a3: p[6] ? p[5] : 0,
        noiseGain: p[7],
        noiseFreq: p[8],
        durSec: Math.max(0.018, durMs / 1000)
      };
    }

    _fallbackSpellToPhonemes(word) {
      const out = [];
      for (let i = 0; i < word.length; i++) {
        const c = word[i];
        const map = {
          A: 'AE', E: 'EH', I: 'IH', O: 'AO', U: 'AH', Y: 'IY',
          B: 'B', C: 'K', D: 'D', F: 'F', G: 'G', H: 'HH', J: 'D',
          K: 'K', L: 'L', M: 'M', N: 'N', P: 'P', Q: 'K', R: 'R',
          S: 'S', T: 'T', V: 'V', W: 'W', X: 'K', Z: 'Z'
        };
        if (map[c]) out.push(map[c]);
      }
      return out.length ? out : ['_'];
    }

    sample(sampleRate, invSampleRate) {
      if (!this.active || this.frameIdx >= this.queue.length) {
        this.active = false;
        this.d418Register = 0;
        return 0;
      }

      const target = this.queue[this.frameIdx];
      this.frameElapsed += invSampleRate;
      if (this.frameElapsed >= target.durSec) {
        this.frameElapsed = 0;
        this.frameIdx++;
        if (this.frameIdx >= this.queue.length) {
          this.active = false;
          this.d418Register = 0;
          return 0;
        }
      }

      // Smooth coarticulation (formant glide ~18ms time constant, just like vocal tract inertia)
      const slew = Math.min(1, invSampleRate * 65);
      this.f0 += (target.f0 - this.f0) * slew;
      this.f1 += (target.f1 - this.f1) * slew;
      this.f2 += (target.f2 - this.f2) * slew;
      this.f3 += (target.f3 - this.f3) * slew;
      this.a1 += (target.a1 - this.a1) * slew;
      this.a2 += (target.a2 - this.a2) * slew;
      this.a3 += (target.a3 - this.a3) * slew;
      this.noiseGain += (target.noiseGain - this.noiseGain) * (invSampleRate * 120);
      this.noiseFreq += (target.noiseFreq - this.noiseFreq) * slew;

      // 1982 S.A.M. Glottal-Synced Formant Synthesis:
      // Resetting formant phases on glottal pulse boundary + exponential glottal decay window
      this.glottalPhase += this.f0 * invSampleRate;
      if (this.glottalPhase >= 1) {
        this.glottalPhase -= 1;
        this.p1 = 0;
        this.p2 = 0;
        this.p3 = 0;
      }
      this.p1 += this.f1 * invSampleRate;
      this.p2 += this.f2 * invSampleRate;
      this.p3 += this.f3 * invSampleRate;

      const windowEnv = (1 - this.glottalPhase) * (1 - 0.30 * this.glottalPhase);
      const s1 = Math.sin(this.p1 * 6.2831853) * this.a1;
      const s2 = Math.sin(this.p2 * 6.2831853) * this.a2 * 1.28;
      // S.A.M. uses rectangular wave for F3!
      const s3 = (Math.sin(this.p3 * 6.2831853) >= 0 ? 1 : -1) * this.a3 * 1.35;
      const voicedSig = (s1 + s2 + s3) * windowEnv * 1.08;

      // Fricative / Plosive band-passed noise
      let fricSig = 0;
      if (this.noiseGain > 0.002) {
        const bit = ((this.lfsr >> 16) ^ (this.lfsr >> 13)) & 1;
        this.lfsr = ((this.lfsr << 1) | bit) & 0x1ffff;
        const white = ((this.lfsr & 0xfff) / 2048) - 1;
        const fCoeff = 2 * Math.sin(Math.PI * Math.min(this.noiseFreq, sampleRate * 0.24) * invSampleRate);
        this.noiseLp += fCoeff * this.noiseBp;
        const hp = white - this.noiseLp - 0.55 * this.noiseBp;
        this.noiseBp += fCoeff * hp;
        fricSig = this.noiseBp * this.noiseGain * 1.25;
      }

      // Sample-and-hold decimation at 7,812 Hz & 4-Bit ($D418 0..15) Quantization!
      this.holdAccum += 7812 * invSampleRate;
      if (this.holdAccum >= 1) {
        this.holdAccum -= 1;
        const pre = voicedSig + fricSig;
        const raw = Math.max(-1, Math.min(1, (pre / (1 + 0.35 * Math.abs(pre))) * 1.35));
        const nibble = Math.max(0, Math.min(15, Math.round((raw * 0.5 + 0.5) * 15)));
        this.d418Register = nibble;
        this.heldSample = (nibble / 7.5) - 1.0;
      }

      return this.muted ? 0 : this.heldSample * 0.78;
    }
  }

  class SIDEngine {
    constructor() {
      this.ctx = null;
      this.node = null;
      this.playing = false;
      this.chipModel = '6581'; // '6581' (warm/gritty analog) or '8580' (clean/crystalline)

      this.voices = [new SIDVoice(0), new SIDVoice(1), new SIDVoice(2)];
      this.sam = new SAM4BitEngine();

      // Shared multimode State-Variable Filter registers
      this.filterCutoffHz = 1400;
      this.targetCutoffHz = 1400;
      this.filterResonance = 0.45; // 0..1
      this.filterLP = true;
      this.filterBP = false;
      this.filterHP = false;
      this.svfLp = 0;
      this.svfBp = 0;

      // Stereo Vangelis Space Delay ring buffer (allocated on audio init)
      this.delayL = null;
      this.delayR = null;
      this.delayIdx = 0;
      this.delayLenL = 1;
      this.delayLenR = 1;
      this.spaceMix = 0.24;

      // 50Hz PAL CIA Timer accumulator
      this.ciaSampleAccum = 0;
      this.tickCount = 0;
      this.onTick50Hz = null;

      // Boot SFX generator (keystrokes, 1541 head step, fastloader tape/disk chirp)
      this.sfxMode = 'none'; // 'click' | 'driveStep' | 'decrunch'
      this.sfxTimer = 0;
      this.sfxPhase = 0;

      // Real-time Oscilloscope buffers for Demoscene HUD (256 samples per channel)
      this.scopes = [
        new Float32Array(256),
        new Float32Array(256),
        new Float32Array(256),
        new Float32Array(256)
      ];
      this.scopeWriteIdx = 0;
      this.scopeDecim = 0;

      // Live visual sync telemetry & smooth speech ducking envelopes
      this.beatPulse = 0;
      this.masterVolume = 0.85;
      this.musicDuck = 1.0;
      this.filterDuck = 1.0;
    }

    init() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume();
        return;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();

      const sr = this.ctx.sampleRate;
      this.delayLenL = Math.floor(sr * 0.285); // ~285ms dotted atmospheric echo L
      this.delayLenR = Math.floor(sr * 0.378); // ~378ms stereo ping-pong R
      const maxDelay = Math.max(this.delayLenL, this.delayLenR) + 4;
      this.delayL = new Float32Array(maxDelay);
      this.delayR = new Float32Array(maxDelay);
      this.delayIdx = 0;

      // 1024-sample stereo DSP processor (~21ms latency, rock-solid on both file:// and https://)
      this.node = this.ctx.createScriptProcessor(1024, 0, 2);
      this.node.onaudioprocess = (e) => this._processAudio(e);
      this.node.connect(this.ctx.destination);
      this.playing = true;
    }

    setPaused(paused) {
      this.playing = !paused;
      if (this.ctx && this.ctx.state === 'suspended' && !paused) {
        this.ctx.resume();
      }
    }

    triggerSFX(type) {
      this.sfxMode = type;
      this.sfxTimer = type === 'click' ? 0.014 : type === 'driveStep' ? 0.055 : 0.12;
      this.sfxPhase = 0;
    }

    resetAll() {
      for (const v of this.voices) {
        v.envState = 0;
        v.envLevel = 0;
        v.gate = false;
      }
      this.svfLp = 0;
      this.svfBp = 0;
      this.sam.active = false;
      this.sam.d418Register = 0;
      this.musicDuck = 1.0;
      this.filterDuck = 1.0;
      if (this.delayL) this.delayL.fill(0);
      if (this.delayR) this.delayR.fill(0);
    }

    _processAudio(e) {
      const outL = e.outputBuffer.getChannelData(0);
      const outR = e.outputBuffer.getChannelData(1);
      const len = outL.length;

      if (!this.playing) {
        outL.fill(0);
        outR.fill(0);
        return;
      }

      const sr = this.ctx.sampleRate;
      const invSr = 1 / sr;
      const samplesPerTick = sr / 50.125; // Exact PAL C64 50.125 Hz vertical blank rate!
      const is6581 = this.chipModel === '6581';
      const v0 = this.voices[0];
      const v1 = this.voices[1];
      const v2 = this.voices[2];
      const maxDelay = this.delayL.length;

      for (let i = 0; i < len; i++) {
        // 1. 50.125 Hz PAL CIA Timer callback
        this.ciaSampleAccum += 1;
        if (this.ciaSampleAccum >= samplesPerTick) {
          this.ciaSampleAccum -= samplesPerTick;
          this.tickCount++;
          if (this.onTick50Hz) this.onTick50Hz(this.tickCount);
          v0.tick50Hz();
          v1.tick50Hz();
          v2.tick50Hz();
          this.beatPulse *= 0.86;
        }

        // Smooth speech ducking follower (~185ms RC attack, ~480ms RC release — gentle & non-abrupt!)
        const speechActive = this.sam.active && !this.sam.muted;
        const targetDuck = speechActive ? 0.46 : 1.0;
        const targetFiltDuck = speechActive ? 0.68 : 1.0;
        const duckSlew = speechActive ? (invSr / 0.185) : (invSr / 0.48);
        this.musicDuck += (targetDuck - this.musicDuck) * duckSlew;
        this.filterDuck += (targetFiltDuck - this.filterDuck) * duckSlew;

        // Smooth cutoff slewing (prevents zipper clicks during raster-timed sweeps)
        const desiredCut = this.targetCutoffHz * this.filterDuck;
        this.filterCutoffHz += (desiredCut - this.filterCutoffHz) * 0.004;

        // 2. Sample 3 SID voices (with ring-mod coupling 0<-2, 1<-0, 2<-1)
        const raw0 = v0.sample(invSr, v2);
        const raw1 = v1.sample(invSr, v0);
        const raw2 = v2.sample(invSr, v1);

        const s0 = v0.muted ? 0 : raw0;
        const s1 = v1.muted ? 0 : raw1;
        const s2 = v2.muted ? 0 : raw2;

        // 3. Route voices into Filtered vs Bypassed SID analog mixer
        let filtIn = 0;
        let dryOut = 0;
        if (v0.inst.filt) filtIn += s0; else dryOut += s0;
        if (v1.inst.filt) filtIn += s1; else dryOut += s1;
        if (v2.inst.filt) filtIn += s2; else dryOut += s2;

        // 6581 pre-filter FET asymmetric saturation warmth
        if (is6581) {
          const x = filtIn * 0.72 + 0.04;
          filtIn = (x / (1 + 0.42 * Math.abs(x))) - 0.038;
        } else {
          filtIn *= 0.65;
        }

        // 4. Chamberlin 2-Pole Resonant State-Variable Filter (unconditionally stable)
        const maxCut = sr * 0.21;
        const effCut = Math.max(45, Math.min(maxCut, is6581 ? this.filterCutoffHz * 0.92 : this.filterCutoffHz * 1.08));
        const f = 2 * Math.sin(Math.PI * effCut * invSr);
        const q = Math.max(0.16, 1.0 - this.filterResonance * (is6581 ? 0.80 : 0.84));

        this.svfLp += f * this.svfBp;
        const hp = filtIn - this.svfLp - q * this.svfBp;
        this.svfBp += f * hp;

        // Soft-clamp filter state for 6581 singing self-limiting resonance
        if (this.svfBp > 1.8) this.svfBp = 1.8;
        else if (this.svfBp < -1.8) this.svfBp = -1.8;

        let filtOut = 0;
        if (this.filterLP) filtOut += this.svfLp;
        if (this.filterBP) filtOut += this.svfBp;
        if (this.filterHP) filtOut += hp;

        // 5. Sample $D418 4-Bit S.A.M. Speech & Boot Hardware SFX
        const digi = this.sam.sample(sr, invSr);

        let bootSfx = 0;
        if (this.sfxTimer > 0) {
          this.sfxTimer -= invSr;
          this.sfxPhase += invSr;
          if (this.sfxMode === 'click') {
            bootSfx = Math.sin(this.sfxPhase * 9200) * Math.exp(-this.sfxPhase * 280) * 0.28;
          } else if (this.sfxMode === 'driveStep') {
            bootSfx = Math.sin(this.sfxPhase * 620) * Math.exp(-this.sfxPhase * 70) * 0.35;
          }
        }

        // Record decimated per-channel scopes for live HUD display (~11 kHz effective capture)
        this.scopeDecim++;
        if (this.scopeDecim >= 4) {
          this.scopeDecim = 0;
          const wi = this.scopeWriteIdx;
          this.scopes[0][wi] = s0;
          this.scopes[1][wi] = s1;
          this.scopes[2][wi] = s2;
          this.scopes[3][wi] = digi + bootSfx;
          this.scopeWriteIdx = (wi + 1) & 255;
        }

        // 6. Master SID Bus + Subtle Stereo Vangelis Space Ambience (smoothly ducked under 4-bit speech)
        const sidCore = (filtOut + dryOut * 0.65) * 0.48 * this.musicDuck;
        const spaceSend = (s1 * 0.35 + s2 * 0.55) * 0.35;

        const readL = (this.delayIdx - this.delayLenL + maxDelay) % maxDelay;
        const readR = (this.delayIdx - this.delayLenR + maxDelay) % maxDelay;
        const echoL = this.delayL[readL];
        const echoR = this.delayR[readR];

        // Warm dark BBD feedback (cross-fed stereo)
        this.delayL[this.delayIdx] = spaceSend + echoR * 0.36;
        this.delayR[this.delayIdx] = spaceSend * 0.85 + echoL * 0.36;
        this.delayIdx = (this.delayIdx + 1) % maxDelay;

        const digiBus = digi * 0.90;
        const centerBus = sidCore + digiBus + bootSfx;
        const wetScale = this.spaceMix * this.musicDuck;
        let mixL = (centerBus + echoL * wetScale) * this.masterVolume;
        let mixR = (centerBus + echoR * wetScale) * this.masterVolume;

        // Final soft limiter so output never clips
        mixL = mixL / (1 + 0.32 * Math.abs(mixL));
        mixR = mixR / (1 + 0.32 * Math.abs(mixR));

        outL[i] = mixL;
        outR[i] = mixR;
      }
    }
  }

  window.E64 = window.E64 || {};
  window.E64.SIDEngine = SIDEngine;
  window.E64.INSTRUMENTS = INSTRUMENTS;
  window.E64.WAVE = { WAVE_TRI, WAVE_SAW, WAVE_PULSE, WAVE_NOISE };
})();
