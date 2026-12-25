(function (global) {
  'use strict';

  const C64 = (global.C64Demo = global.C64Demo || {});

  const WAVE_TRI = 1;
  const WAVE_SAW = 2;
  const WAVE_PUL = 4;
  const WAVE_NOI = 8;

  // Note name -> MIDI note helper (e.g. 'D4' -> 62, 'Bb2' -> 46)
  const NOTE_MAP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function N(str) {
    if (!str) return null;
    const m = /^([A-G])([#b]?)(-?\d)$/.exec(str);
    if (!m) return 60;
    let semi = NOTE_MAP[m[1]];
    if (m[2] === '#') semi += 1;
    else if (m[2] === 'b') semi -= 1;
    return (parseInt(m[3], 10) + 1) * 12 + semi;
  }

  // Authentic MOS 6581 SID Instrument Bank (Vangelis CS-80 meets Rob Hubbard / Jeroen Tel)
  const INSTRUMENTS = {
    // Deep analog sub drone for boot & rain
    drone: {
      wave: WAVE_SAW | WAVE_PUL, pw: 0.42, pwDepth: 0.28, pwSpeed: 0.03,
      a: 0.45, d: 0.6, s: 0.82, r: 1.2, vol: 0.85, flt: true
    },
    // Punchy Blade Runner 16th-note synth bass
    bassPulse: {
      wave: WAVE_SAW | WAVE_PUL, pw: 0.28, pwDepth: 0.14, pwSpeed: 0.07,
      a: 0.005, d: 0.16, s: 0.42, r: 0.12, vol: 0.92, flt: true, fltPunch: 520
    },
    // Driving octave demoscene bass (Nexus-6 tunnel)
    bassDrive: {
      wave: WAVE_PUL, pw: 0.22, pwDepth: 0.18, pwSpeed: 0.11,
      a: 0.004, d: 0.12, s: 0.50, r: 0.09, vol: 0.95, flt: true, fltPunch: 880
    },
    // Deep warm pedal bass for Tears in Rain
    bassPedal: {
      wave: WAVE_SAW | WAVE_TRI, pw: 0.5, pwDepth: 0, pwSpeed: 0,
      a: 0.18, d: 0.5, s: 0.78, r: 0.95, vol: 0.88, flt: true
    },
    // Iconic Vangelis CS-80 Brass via 6581 Saw+PWM + resonant filter + glide + blooming vibrato
    cs80Brass: {
      wave: WAVE_SAW | WAVE_PUL, pw: 0.52, pwDepth: 0.30, pwSpeed: 0.045,
      a: 0.16, d: 0.38, s: 0.76, r: 0.65, vol: 0.92, flt: true,
      glide: 0.18, vibDelay: 12, vibDepth: 0.22, vibSpeed: 0.26, fltPunch: 650
    },
    // Expressive weeping Blade Runner Blues / Love Theme lead
    vangelisLead: {
      wave: WAVE_PUL, pw: 0.36, pwDepth: 0.34, pwSpeed: 0.055,
      a: 0.10, d: 0.35, s: 0.80, r: 0.72, vol: 0.94, flt: true,
      glide: 0.22, vibDelay: 10, vibDepth: 0.28, vibSpeed: 0.29, fltPunch: 480
    },
    // Screaming Martin Galway / Jeroen Tel Hard-Sync hero lead for Nexus-6 Tunnel
    syncLead: {
      wave: WAVE_SAW | WAVE_PUL, pw: 0.45, pwDepth: 0.36, pwSpeed: 0.14,
      a: 0.015, d: 0.22, s: 0.72, r: 0.28, vol: 0.88, flt: true,
      sync: true, glide: 0.32, vibDelay: 8, vibDepth: 0.18, vibSpeed: 0.34, fltPunch: 950
    },
    // Classic 50Hz C64 shimmer arpeggio pad (simulates rich 4-note CS-80 chords in 1 SID voice!)
    arpPad: {
      wave: WAVE_PUL, pw: 0.24, pwDepth: 0.18, pwSpeed: 0.06,
      a: 0.03, d: 0.35, s: 0.62, r: 0.45, vol: 0.66, flt: true, arpDiv: 2
    },
    // Fast sparkly C64 demoscene arpeggio
    arpFast: {
      wave: WAVE_PUL, pw: 0.18, pwDepth: 0.14, pwSpeed: 0.10,
      a: 0.005, d: 0.20, s: 0.48, r: 0.25, vol: 0.68, flt: false, arpDiv: 2
    },
    // Delicate raindrop bell arpeggio for Tears in Rain
    rainBell: {
      wave: WAVE_TRI, pw: 0.5, pwDepth: 0, pwSpeed: 0,
      a: 0.01, d: 0.48, s: 0.18, r: 0.75, vol: 0.64, flt: false, arpDiv: 3
    },
    // Ring-Modulated metallic Blade Runner chimes
    ringChime: {
      wave: WAVE_TRI, pw: 0.5, ring: true,
      a: 0.008, d: 0.55, s: 0.15, r: 0.68, vol: 0.62, flt: false
    },
    // Soft sonar ping (Boot)
    sonar: {
      wave: WAVE_TRI, a: 0.005, d: 0.35, s: 0.05, r: 0.45, vol: 0.55, flt: false
    },
    // Classic C64 multiplexed per-frame drums (punchy Hubbard/Galway/Tel levels)
    kick:  { wave: WAVE_TRI, a: 0.001, d: 0.22, s: 0.72, r: 0.14, vol: 1.55, flt: false, drum: 'kick' },
    snare: { wave: WAVE_NOI, a: 0.001, d: 0.34, s: 0.55, r: 0.24, vol: 1.48, flt: false, drum: 'snare' },
    hat:   { wave: WAVE_NOI, a: 0.001, d: 0.10, s: 0.35, r: 0.06, vol: 0.95, flt: false, drum: 'hat' },
    boom:  { wave: WAVE_TRI, a: 0.002, d: 0.90, s: 0.38, r: 0.75, vol: 1.75, flt: true,  drum: 'boom', fltPunch: 1200 }
  };

  // Pattern builder utility (64 rows per pattern, 3 voices)
  function createPattern(opts = {}) {
    const rows = opts.rows || 64;
    return {
      rows,
      speed: opts.speed || 6,
      flt: opts.flt || { cut: 1400, res: 0.55, mode: 'LP', slew: 0.04, lfoSpeed: 0.025, lfoDepth: 120 },
      fltEvents: {},
      digiEvents: {},
      tracks: [new Array(rows).fill(null), new Array(rows).fill(null), new Array(rows).fill(null)]
    };
  }

  function put(pat, voice, row, note, inst, extra) {
    if (row < 0 || row >= pat.rows) return;
    const ev = Object.assign({ note: typeof note === 'string' ? N(note) : note, inst }, extra || {});
    pat.tracks[voice][row] = ev;
  }

  function off(pat, voice, row) {
    if (row < 0 || row >= pat.rows) return;
    pat.tracks[voice][row] = { off: true };
  }

  // Helper: fill a 16th-note pulsing bass line over 4 bars (16 rows each)
  function fillBassPulse(pat, voice, barNotes, inst = 'bassPulse', withBoom = false) {
    for (let bar = 0; bar < 4; bar++) {
      const root = barNotes[bar];
      const base = bar * 16;
      const rootMidi = N(root);
      for (let step = 0; step < 16; step += 2) {
        if (withBoom && bar === 0 && step === 0) {
          put(pat, voice, base + step, rootMidi, 'boom');
        } else if (step === 0) {
          put(pat, voice, base + step, rootMidi, 'kick');
        } else if (step === 8 && (bar === 1 || bar === 3)) {
          put(pat, voice, base + step, rootMidi, 'snare');
        } else {
          // Subtle octave pulse on offbeats for Vangelis/SID drive
          const oct = (step === 6 || step === 14) ? rootMidi + 12 : rootMidi;
          put(pat, voice, base + step, oct, inst, { vol: (step % 4 === 0) ? 0.90 : 0.68 });
        }
      }
    }
  }

  // Helper: fill 4-bar 50Hz C64 chord arpeggios
  function fillArpChords(pat, voice, chords, inst = 'arpPad') {
    for (let bar = 0; bar < 4; bar++) {
      const ch = chords[bar];
      const base = bar * 16;
      put(pat, voice, base, ch.root, inst, { arp: ch.arp, vol: ch.vol || 0.66 });
      // Subtle re-articulation on beat 3 for rhythmic shimmer
      put(pat, voice, base + 8, ch.root, inst, { arp: ch.arp, vol: (ch.vol || 0.66) * 0.85 });
    }
  }

  // Helper: multiplex kick & snare with bass on Voice 0 (classic C64 3-voice wizardry!)
  function fillGrooveBass(pat, voice, barNotes, inst = 'bassDrive', snareOnVoice = -1) {
    for (let bar = 0; bar < 4; bar++) {
      const base = bar * 16;
      const root = N(barNotes[bar]);
      for (let s = 0; s < 16; s++) {
        const r = base + s;
        if (s === 0 || s === 10) {
          put(pat, voice, r, root, 'kick');
        } else if (snareOnVoice === voice && (s === 4 || s === 12)) {
          put(pat, voice, r, root, 'snare');
        } else if (s % 2 === 0 || s === 7 || s === 15) {
          const note = (s === 2 || s === 6 || s === 14) ? root + 12 : root;
          put(pat, voice, r, note, inst, { vol: (s % 4 === 2) ? 0.88 : 0.78 });
        }
      }
    }
  }

  // Build all patterns across the 6 movements
  function buildSoundtrack() {
    const P = {};

    // =========================================================================
    // MOVEMENT 0: BOOT & DECRUNCH (Patterns 0-1, 15.36s)
    // =========================================================================
    P.boot0 = createPattern({
      flt: { cut: 360, res: 0.62, mode: 'LP', slew: 0.025, lfoSpeed: 0.02, lfoDepth: 80 }
    });
    put(P.boot0, 0, 0, 'D2', 'drone');
    put(P.boot0, 0, 32, 'D2', 'drone', { legato: true });
    // Eerie atmospheric sonar chimes
    put(P.boot0, 1, 8,  'A4', 'sonar');
    put(P.boot0, 1, 24, 'E5', 'sonar');
    put(P.boot0, 1, 40, 'F5', 'sonar');
    put(P.boot0, 1, 56, 'A4', 'ringChime');
    // Distant deep sub pulse
    put(P.boot0, 2, 0,  'D3', 'arpPad', { arp: [0, 7, 14], vol: 0.35 });
    put(P.boot0, 2, 32, 'D3', 'arpPad', { arp: [0, 3, 7, 14], vol: 0.42 });
    P.boot0.digiEvents[14] = 'ready';
    P.boot0.fltEvents[32] = { cut: 680, slew: 0.02 };

    P.boot1 = createPattern({
      flt: { cut: 580, res: 0.74, mode: 'LP', slew: 0.035, lfoSpeed: 0.04, lfoDepth: 110 }
    });
    // Rising decruncher tension -> colossal Vangelis boom!
    put(P.boot1, 0, 0,  'D2', 'drone');
    put(P.boot1, 0, 32, 'A1', 'drone');
    put(P.boot1, 0, 56, 'D2', 'boom');
    // Accelerating arpeggio swell
    put(P.boot1, 1, 0,  'D3', 'arpPad', { arp: [0, 7, 12, 15], vol: 0.55 });
    put(P.boot1, 1, 16, 'F3', 'arpPad', { arp: [0, 7, 11, 14], vol: 0.62 });
    put(P.boot1, 1, 32, 'A3', 'arpPad', { arp: [0, 5, 7, 12],  vol: 0.72 });
    put(P.boot1, 1, 48, 'A3', 'arpFast', { arp: [0, 4, 7, 10, 12], vol: 0.80 });
    off(P.boot1, 1, 60);
    // Brass swell teaser
    put(P.boot1, 2, 16, 'A4', 'cs80Brass', { vol: 0.78 });
    put(P.boot1, 2, 32, 'G4', 'cs80Brass', { legato: true, vol: 0.86 });
    put(P.boot1, 2, 48, 'A4', 'cs80Brass', { legato: true, vol: 0.96 });
    P.boot1.fltEvents[16] = { cut: 1350, slew: 0.03 };
    P.boot1.fltEvents[32] = { cut: 2400, slew: 0.04 };
    P.boot1.fltEvents[48] = { cut: 3600, slew: 0.06, res: 0.82 };

    // =========================================================================
    // MOVEMENT 1: L.A. 2019 — MAIN TITLES (Patterns 2-5, 30.72s)
    // =========================================================================
    const laChordsA = [
      { root: 'D3',  arp: [0, 7, 14, 15] }, // Dm9
      { root: 'Bb2', arp: [0, 7, 11, 14] }, // Bbmaj7
      { root: 'C3',  arp: [0, 7, 12, 14] }, // Csus2
      { root: 'A2',  arp: [0, 5, 7, 10] }   // A7sus4
    ];
    const laChordsB = [
      { root: 'D3',  arp: [0, 7, 14, 15] }, // Dm9
      { root: 'F3',  arp: [0, 7, 11, 14] }, // Fmaj7
      { root: 'G2',  arp: [0, 7, 10, 14] }, // Gm9
      { root: 'A2',  arp: [0, 4, 7, 10] }   // A7
    ];

    P.la0 = createPattern({
      flt: { cut: 1350, res: 0.60, mode: 'LP', slew: 0.03, lfoSpeed: 0.028, lfoDepth: 220 }
    });
    fillBassPulse(P.la0, 0, ['D2', 'Bb1', 'C2', 'A1'], 'bassPulse', true);
    fillArpChords(P.la0, 1, laChordsA, 'arpPad');
    // Broad iconic Vangelis CS-80 Brass motif
    put(P.la0, 2, 0,  'A4', 'cs80Brass');
    put(P.la0, 2, 12, 'F4', 'cs80Brass', { legato: true });
    put(P.la0, 2, 16, 'D4', 'cs80Brass', { legato: true });
    put(P.la0, 2, 28, 'F4', 'cs80Brass');
    put(P.la0, 2, 32, 'G4', 'cs80Brass', { legato: true });
    put(P.la0, 2, 44, 'F4', 'cs80Brass', { legato: true });
    put(P.la0, 2, 48, 'E4', 'cs80Brass', { legato: true });
    P.la0.fltEvents[0]  = { cut: 1900, slew: 0.04 };
    P.la0.fltEvents[32] = { cut: 2300, slew: 0.04 };

    P.la1 = createPattern({
      flt: { cut: 1850, res: 0.62, mode: 'LP', slew: 0.035, lfoSpeed: 0.032, lfoDepth: 260 }
    });
    fillBassPulse(P.la1, 0, ['D2', 'F2', 'G1', 'A1'], 'bassPulse', false);
    fillArpChords(P.la1, 1, laChordsB, 'arpPad');
    // Soaring answering brass phrase
    put(P.la1, 2, 0,  'D5', 'cs80Brass');
    put(P.la1, 2, 10, 'C5', 'cs80Brass', { legato: true });
    put(P.la1, 2, 16, 'A4', 'cs80Brass', { legato: true });
    put(P.la1, 2, 26, 'G4', 'cs80Brass', { legato: true });
    put(P.la1, 2, 32, 'A4', 'cs80Brass');
    put(P.la1, 2, 40, 'Bb4', 'cs80Brass', { legato: true });
    put(P.la1, 2, 46, 'A4', 'cs80Brass', { legato: true });
    put(P.la1, 2, 52, 'G4', 'cs80Brass', { legato: true });
    put(P.la1, 2, 58, 'E4', 'cs80Brass', { legato: true });
    P.la1.fltEvents[0]  = { cut: 2600, slew: 0.05 };
    P.la1.fltEvents[48] = { cut: 1600, slew: 0.04 };

    P.la2 = createPattern({
      flt: { cut: 1650, res: 0.65, mode: 'LP', slew: 0.04, lfoSpeed: 0.035, lfoDepth: 300 }
    });
    fillGrooveBass(P.la2, 0, ['D2', 'Bb1', 'C2', 'A1'], 'bassPulse', 0);
    fillArpChords(P.la2, 1, laChordsA, 'arpFast');
    put(P.la2, 2, 0,  'F5', 'cs80Brass');
    put(P.la2, 2, 8,  'E5', 'cs80Brass', { legato: true });
    put(P.la2, 2, 16, 'D5', 'cs80Brass', { legato: true });
    put(P.la2, 2, 24, 'C5', 'cs80Brass', { legato: true });
    put(P.la2, 2, 32, 'D5', 'cs80Brass');
    put(P.la2, 2, 42, 'C5', 'cs80Brass', { legato: true });
    put(P.la2, 2, 48, 'A4', 'cs80Brass', { legato: true });
    put(P.la2, 2, 56, 'G4', 'cs80Brass', { legato: true });

    P.la3 = createPattern({
      flt: { cut: 2100, res: 0.68, mode: 'LP', slew: 0.04, lfoSpeed: 0.038, lfoDepth: 320 }
    });
    fillGrooveBass(P.la3, 0, ['D2', 'F2', 'G1', 'A1'], 'bassPulse', 0);
    fillArpChords(P.la3, 1, laChordsB, 'arpFast');
    put(P.la3, 2, 0,  'A4', 'cs80Brass');
    put(P.la3, 2, 8,  'D5', 'cs80Brass', { legato: true });
    put(P.la3, 2, 16, 'C5', 'cs80Brass', { legato: true });
    put(P.la3, 2, 24, 'A4', 'cs80Brass', { legato: true });
    put(P.la3, 2, 32, 'G4', 'cs80Brass');
    put(P.la3, 2, 40, 'F4', 'cs80Brass', { legato: true });
    put(P.la3, 2, 48, 'E4', 'cs80Brass', { legato: true });
    put(P.la3, 2, 56, 'A4', 'ringChime');
    P.la3.fltEvents[48] = { cut: 900, slew: 0.05 };

    // =========================================================================
    // MOVEMENT 2: VOIGHT-KAMPFF — BLUSH RESPONSE (Patterns 6-9, 30.72s)
    // =========================================================================
    const vkChordsA = [
      { root: 'G2',  arp: [0, 3, 7, 14] },  // Gm9
      { root: 'Eb2', arp: [0, 7, 11, 14] }, // Ebmaj7
      { root: 'D2',  arp: [0, 7, 10, 15] }, // Dm7
      { root: 'A2',  arp: [0, 5, 7, 10] }   // A7sus4
    ];
    const vkChordsB = [
      { root: 'G2',  arp: [0, 3, 7, 10] },  // Gm7
      { root: 'F2',  arp: [0, 7, 12, 14] }, // Fsus2
      { root: 'Eb2', arp: [0, 7, 11, 14] }, // Ebmaj7
      { root: 'D2',  arp: [0, 7, 14, 15] }  // Dm9
    ];

    P.vk0 = createPattern({
      flt: { cut: 950, res: 0.76, mode: 'LP', slew: 0.04, lfoSpeed: 0.045, lfoDepth: 380 }
    });
    fillGrooveBass(P.vk0, 0, ['G1', 'Eb2', 'D2', 'A1'], 'bassPulse', 0);
    fillArpChords(P.vk0, 1, vkChordsA, 'arpPad');
    // Mysterious Ring-Modulated glass interrogation pings
    put(P.vk0, 2, 0,  'D5', 'ringChime');
    put(P.vk0, 2, 16, 'Bb4', 'ringChime');
    put(P.vk0, 2, 24, 'G4', 'ringChime');
    put(P.vk0, 2, 32, 'A4', 'ringChime');
    put(P.vk0, 2, 48, 'E5', 'ringChime');
    P.vk0.digiEvents[4] = 'vk';

    P.vk1 = createPattern({
      flt: { cut: 1450, res: 0.78, mode: 'LP', slew: 0.045, lfoSpeed: 0.05, lfoDepth: 460 }
    });
    fillGrooveBass(P.vk1, 0, ['G1', 'F1', 'Eb2', 'D2'], 'bassPulse', 0);
    fillArpChords(P.vk1, 1, vkChordsB, 'arpFast');
    // Hypnotic inquiring lead
    put(P.vk1, 2, 0,  'Bb4', 'vangelisLead');
    put(P.vk1, 2, 6,  'A4',  'vangelisLead', { legato: true });
    put(P.vk1, 2, 12, 'G4',  'vangelisLead', { legato: true });
    put(P.vk1, 2, 16, 'A4',  'vangelisLead');
    put(P.vk1, 2, 24, 'C5',  'vangelisLead', { legato: true });
    put(P.vk1, 2, 32, 'Bb4', 'vangelisLead');
    put(P.vk1, 2, 40, 'G4',  'vangelisLead', { legato: true });
    put(P.vk1, 2, 48, 'F4',  'vangelisLead', { legato: true });
    put(P.vk1, 2, 56, 'A4',  'vangelisLead', { legato: true });
    P.vk1.fltEvents[16] = { cut: 2600, slew: 0.05 };
    P.vk1.fltEvents[48] = { cut: 1200, slew: 0.04 };

    P.vk2 = createPattern({
      flt: { cut: 1850, res: 0.80, mode: 'LP', slew: 0.05, lfoSpeed: 0.06, lfoDepth: 520 }
    });
    fillGrooveBass(P.vk2, 0, ['G1', 'Eb2', 'D2', 'A1'], 'bassDrive', 0);
    fillArpChords(P.vk2, 1, vkChordsA, 'arpFast');
    put(P.vk2, 2, 0,  'D5', 'vangelisLead');
    put(P.vk2, 2, 8,  'C5', 'vangelisLead', { legato: true });
    put(P.vk2, 2, 16, 'Bb4', 'vangelisLead', { legato: true });
    put(P.vk2, 2, 22, 'G4', 'vangelisLead', { legato: true });
    put(P.vk2, 2, 32, 'A4', 'vangelisLead');
    put(P.vk2, 2, 40, 'F4', 'vangelisLead', { legato: true });
    put(P.vk2, 2, 48, 'E4', 'vangelisLead', { legato: true });
    put(P.vk2, 2, 56, 'A4', 'vangelisLead', { legato: true });

    P.vk3 = createPattern({
      flt: { cut: 2300, res: 0.72, mode: 'LP', slew: 0.04, lfoSpeed: 0.05, lfoDepth: 420 }
    });
    fillGrooveBass(P.vk3, 0, ['G1', 'F1', 'Eb2', 'A1'], 'bassDrive', 0);
    fillArpChords(P.vk3, 1, vkChordsB, 'arpPad');
    put(P.vk3, 2, 0,  'G5', 'cs80Brass');
    put(P.vk3, 2, 10, 'F5', 'cs80Brass', { legato: true });
    put(P.vk3, 2, 16, 'D5', 'cs80Brass', { legato: true });
    put(P.vk3, 2, 26, 'C5', 'cs80Brass', { legato: true });
    put(P.vk3, 2, 32, 'Bb4', 'cs80Brass');
    put(P.vk3, 2, 42, 'A4', 'cs80Brass', { legato: true });
    put(P.vk3, 2, 48, 'A4', 'cs80Brass');
    put(P.vk3, 2, 56, 'E5', 'ringChime');
    P.vk3.fltEvents[48] = { cut: 1100, slew: 0.04 };

    // =========================================================================
    // MOVEMENT 3: ORIGAMI UNICORN & ELECTRIC SHEEP (Patterns 10-14, 38.40s)
    // =========================================================================
    const oriChordsA = [
      { root: 'D3',  arp: [0, 7, 14, 15] }, // Dm9
      { root: 'F3',  arp: [0, 4, 7, 11] },  // Fmaj7
      { root: 'C3',  arp: [0, 4, 7, 14] },  // Cadd9
      { root: 'G2',  arp: [0, 3, 7, 14] }   // Gm9
    ];
    const oriChordsB = [
      { root: 'Bb2', arp: [0, 4, 7, 11] },  // Bbmaj7
      { root: 'C3',  arp: [0, 4, 7, 12] },  // C
      { root: 'D3',  arp: [0, 3, 7, 14] },  // Dm9
      { root: 'A2',  arp: [0, 5, 7, 10] }   // A7sus4
    ];

    P.ori0 = createPattern({
      flt: { cut: 1700, res: 0.56, mode: 'LP', slew: 0.035, lfoSpeed: 0.03, lfoDepth: 220 }
    });
    fillGrooveBass(P.ori0, 0, ['D2', 'F2', 'C2', 'G1'], 'bassPulse', 0);
    fillArpChords(P.ori0, 1, oriChordsA, 'arpFast');
    // Romantic, luminous Vangelis Love Theme / Hubbard fusion melody
    put(P.ori0, 2, 0,  'A4', 'vangelisLead');
    put(P.ori0, 2, 6,  'C5', 'vangelisLead', { legato: true });
    put(P.ori0, 2, 12, 'D5', 'vangelisLead', { legato: true });
    put(P.ori0, 2, 16, 'E5', 'vangelisLead', { legato: true });
    put(P.ori0, 2, 24, 'C5', 'vangelisLead', { legato: true });
    put(P.ori0, 2, 32, 'D5', 'vangelisLead');
    put(P.ori0, 2, 40, 'C5', 'vangelisLead', { legato: true });
    put(P.ori0, 2, 48, 'Bb4', 'vangelisLead', { legato: true });
    put(P.ori0, 2, 56, 'A4', 'vangelisLead', { legato: true });

    P.ori1 = createPattern({
      flt: { cut: 2200, res: 0.58, mode: 'LP', slew: 0.04, lfoSpeed: 0.035, lfoDepth: 250 }
    });
    fillGrooveBass(P.ori1, 0, ['Bb1', 'C2', 'D2', 'A1'], 'bassPulse', 0);
    fillArpChords(P.ori1, 1, oriChordsB, 'arpFast');
    put(P.ori1, 2, 0,  'D5', 'vangelisLead');
    put(P.ori1, 2, 8,  'F5', 'vangelisLead', { legato: true });
    put(P.ori1, 2, 16, 'E5', 'vangelisLead', { legato: true });
    put(P.ori1, 2, 24, 'G5', 'vangelisLead', { legato: true });
    put(P.ori1, 2, 32, 'F5', 'vangelisLead');
    put(P.ori1, 2, 40, 'D5', 'vangelisLead', { legato: true });
    put(P.ori1, 2, 48, 'E5', 'vangelisLead', { legato: true });
    put(P.ori1, 2, 56, 'C#5', 'vangelisLead', { legato: true });

    // Pattern 12: Morphing into Electric Sheep + Iconic 4-bit Digi Question!
    P.ori2 = createPattern({
      flt: { cut: 1450, res: 0.64, mode: 'LP', slew: 0.03, lfoSpeed: 0.025, lfoDepth: 180 }
    });
    fillBassPulse(P.ori2, 0, ['D2', 'F2', 'C2', 'G1'], 'bassPulse', true);
    fillArpChords(P.ori2, 1, oriChordsA, 'arpPad');
    put(P.ori2, 2, 28, 'A4', 'cs80Brass');
    put(P.ori2, 2, 36, 'D5', 'cs80Brass', { legato: true });
    put(P.ori2, 2, 48, 'F5', 'cs80Brass', { legato: true });
    put(P.ori2, 2, 56, 'E5', 'cs80Brass', { legato: true });
    P.ori2.digiEvents[2] = 'dream';
    P.ori2.fltEvents[28] = { cut: 2800, slew: 0.05 };

    P.ori3 = createPattern({
      flt: { cut: 2700, res: 0.62, mode: 'LP', slew: 0.04, lfoSpeed: 0.04, lfoDepth: 300 }
    });
    fillGrooveBass(P.ori3, 0, ['Bb1', 'C2', 'D2', 'A1'], 'bassDrive', 0);
    fillArpChords(P.ori3, 1, oriChordsB, 'arpFast');
    // Glorious climax melody soaring up to A5
    put(P.ori3, 2, 0,  'F5', 'cs80Brass');
    put(P.ori3, 2, 8,  'G5', 'cs80Brass', { legato: true });
    put(P.ori3, 2, 16, 'A5', 'cs80Brass', { legato: true });
    put(P.ori3, 2, 24, 'G5', 'cs80Brass', { legato: true });
    put(P.ori3, 2, 32, 'F5', 'cs80Brass');
    put(P.ori3, 2, 38, 'E5', 'cs80Brass', { legato: true });
    put(P.ori3, 2, 44, 'D5', 'cs80Brass', { legato: true });
    put(P.ori3, 2, 48, 'E5', 'cs80Brass', { legato: true });

    P.ori4 = createPattern({
      flt: { cut: 2100, res: 0.70, mode: 'LP', slew: 0.05, lfoSpeed: 0.06, lfoDepth: 350 }
    });
    fillGrooveBass(P.ori4, 0, ['D2', 'C2', 'Bb1', 'A1'], 'bassDrive', 0);
    fillArpChords(P.ori4, 1, [
      { root: 'D3', arp: [0, 7, 12, 15] },
      { root: 'C3', arp: [0, 7, 12, 16] },
      { root: 'Bb2', arp: [0, 7, 12, 14] },
      { root: 'A2', arp: [0, 4, 7, 12] }
    ], 'arpFast');
    // Bridge build-up into Nexus-6 Tunnel
    put(P.ori4, 2, 0,  'D5', 'vangelisLead');
    put(P.ori4, 2, 16, 'E5', 'vangelisLead', { legato: true });
    put(P.ori4, 2, 32, 'F5', 'vangelisLead', { legato: true });
    put(P.ori4, 2, 48, 'A5', 'syncLead');
    P.ori4.fltEvents[32] = { cut: 3600, slew: 0.06 };

    // =========================================================================
    // MOVEMENT 4: NEXUS-6 TUNNEL — END TITLES DRIVE (Patterns 15-19, 38.40s)
    // =========================================================================
    function buildTunnelDrums(pat, voice) {
      for (let r = 0; r < 64; r++) {
        const s = r & 15;
        if (s === 0 || s === 10) put(pat, voice, r, 'C3', 'kick');
        else if (s === 4 || s === 12) put(pat, voice, r, 'C4', 'snare');
        else if ((s & 1) === 0 || s === 15) put(pat, voice, r, 'C5', 'hat');
      }
    }

    function buildOctaveBass(pat, voice, roots) {
      for (let bar = 0; bar < 4; bar++) {
        const base = bar * 16;
        const n0 = N(roots[bar]);
        for (let s = 0; s < 16; s++) {
          const isHigh = (s & 1) === 1;
          put(pat, voice, base + s, isHigh ? n0 + 12 : n0, 'bassDrive', {
            vol: isHigh ? 0.72 : 0.96
          });
        }
      }
    }

    P.tun0 = createPattern({
      flt: { cut: 2200, res: 0.68, mode: 'LP', slew: 0.05, lfoSpeed: 0.07, lfoDepth: 480 }
    });
    buildOctaveBass(P.tun0, 0, ['D2', 'Bb1', 'C2', 'A1']);
    buildTunnelDrums(P.tun0, 1);
    // Energetic End Titles / Demoscene arpeggiated synth stabs
    put(P.tun0, 2, 0,  'D4', 'arpFast', { arp: [0, 3, 7, 12], vol: 0.85 });
    put(P.tun0, 2, 16, 'Bb3', 'arpFast', { arp: [0, 4, 7, 12], vol: 0.85 });
    put(P.tun0, 2, 32, 'C4', 'arpFast', { arp: [0, 4, 7, 12], vol: 0.85 });
    put(P.tun0, 2, 48, 'A3', 'arpFast', { arp: [0, 4, 7, 10], vol: 0.85 });
    P.tun0.digiEvents[0] = 'nexus';

    P.tun1 = createPattern({
      flt: { cut: 2800, res: 0.72, mode: 'LP', slew: 0.06, lfoSpeed: 0.08, lfoDepth: 550 }
    });
    buildOctaveBass(P.tun1, 0, ['D2', 'F2', 'G1', 'A1']);
    buildTunnelDrums(P.tun1, 1);
    // Heroic End Titles brass-sync fanfare
    const tunMelody1 = [
      [0,'D5'], [4,'F5'], [6,'E5'], [8,'D5'], [12,'A4'],
      [16,'C5'], [20,'E5'], [24,'F5'], [28,'E5'],
      [32,'G5'], [36,'F5'], [40,'D5'], [44,'Bb4'],
      [48,'A4'], [52,'C#5'], [56,'E5'], [60,'G5']
    ];
    tunMelody1.forEach(([r, n], idx) => {
      put(P.tun1, 2, r, n, 'syncLead', { legato: idx > 0 && (r % 16 !== 0) });
    });

    P.tun2 = createPattern({
      flt: { cut: 3200, res: 0.76, mode: 'LP', slew: 0.06, lfoSpeed: 0.09, lfoDepth: 620 }
    });
    buildOctaveBass(P.tun2, 0, ['Bb1', 'C2', 'D2', 'D2']);
    buildTunnelDrums(P.tun2, 1);
    const tunMelody2 = [
      [0,'A5'], [6,'G5'], [8,'F5'], [12,'D5'],
      [16,'G5'], [22,'F5'], [24,'E5'], [28,'C5'],
      [32,'F5'], [36,'E5'], [40,'D5'], [44,'C5'],
      [48,'D5'], [52,'F5'], [56,'A5'], [60,'G5']
    ];
    tunMelody2.forEach(([r, n], idx) => {
      put(P.tun2, 2, r, n, 'syncLead', { legato: idx > 0 && (r % 16 !== 0) });
    });

    P.tun3 = createPattern({
      flt: { cut: 3600, res: 0.80, mode: 'LP', slew: 0.07, lfoSpeed: 0.10, lfoDepth: 700 }
    });
    buildOctaveBass(P.tun3, 0, ['G1', 'A1', 'Bb1', 'C2']);
    buildTunnelDrums(P.tun3, 1);
    // Virtuosic 16th-note C64 SID solo burst!
    const soloRuns = [
      'G5','F5','D5','Bb4','G4','Bb4','D5','F5','G5','A5','Bb5','A5','G5','F5','D5','C5',
      'A5','G5','E5','C#5','A4','C#5','E5','G5','A5','G5','E5','C#5','A4','E5','A5','G5',
      'F5','D5','Bb4','F4','Bb4','D5','F5','A5','Bb5','A5','F5','D5','F5','G5','A5','Bb5',
      'C6','Bb5','G5','E5','C5','E5','G5','Bb5','C6','G5','E5','C5','G5','E5','C5','A4'
    ];
    for (let r = 0; r < 64; r++) {
      put(P.tun3, 2, r, soloRuns[r], (r & 3) === 0 ? 'syncLead' : 'arpFast', {
        vol: (r & 3) === 0 ? 0.94 : 0.74
      });
    }

    P.tun4 = createPattern({
      flt: { cut: 2900, res: 0.74, mode: 'LP', slew: 0.04, lfoSpeed: 0.05, lfoDepth: 350 }
    });
    buildOctaveBass(P.tun4, 0, ['D2', 'C2', 'Bb1', 'A1']);
    buildTunnelDrums(P.tun4, 1);
    put(P.tun4, 2, 0,  'D6', 'cs80Brass');
    put(P.tun4, 2, 16, 'C6', 'cs80Brass', { legato: true });
    put(P.tun4, 2, 32, 'Bb5', 'cs80Brass', { legato: true });
    put(P.tun4, 2, 48, 'A5', 'cs80Brass', { legato: true });
    // Wind down into rain stillness
    P.tun4.fltEvents[32] = { cut: 1400, slew: 0.04 };
    P.tun4.fltEvents[48] = { cut: 620, slew: 0.04 };

    // =========================================================================
    // MOVEMENT 5: TEARS IN RAIN — FINALE (Patterns 20-26, 53.76s)
    // =========================================================================
    const rainChordsA = [
      { root: 'D3',  arp: [0, 7, 14, 15] }, // Dm9
      { root: 'C3',  arp: [0, 7, 12, 16] }, // C
      { root: 'Bb2', arp: [0, 7, 11, 14] }, // Bbmaj7
      { root: 'A2',  arp: [0, 5, 7, 12] }   // Asus4
    ];
    const rainChordsB = [
      { root: 'G2',  arp: [0, 7, 10, 14] }, // Gm9
      { root: 'F2',  arp: [0, 7, 12, 16] }, // F
      { root: 'Eb2', arp: [0, 7, 11, 14] }, // Ebmaj7
      { root: 'A2',  arp: [0, 4, 7, 10] }   // A7
    ];

    P.rain0 = createPattern({
      flt: { cut: 820, res: 0.52, mode: 'LP', slew: 0.025, lfoSpeed: 0.02, lfoDepth: 150 }
    });
    put(P.rain0, 0, 0,  'D2', 'boom');
    put(P.rain0, 0, 16, 'C2', 'bassPedal');
    put(P.rain0, 0, 32, 'Bb1', 'bassPedal');
    put(P.rain0, 0, 48, 'A1', 'bassPedal');
    fillArpChords(P.rain0, 1, rainChordsA, 'rainBell');
    // Distant shimmering chimes
    put(P.rain0, 2, 8,  'A5', 'ringChime', { vol: 0.48 });
    put(P.rain0, 2, 24, 'G5', 'ringChime', { vol: 0.45 });
    put(P.rain0, 2, 40, 'F5', 'ringChime', { vol: 0.48 });
    put(P.rain0, 2, 56, 'E5', 'ringChime', { vol: 0.45 });

    P.rain1 = createPattern({
      flt: { cut: 1350, res: 0.56, mode: 'LP', slew: 0.025, lfoSpeed: 0.022, lfoDepth: 200 }
    });
    put(P.rain1, 0, 0,  'D2', 'bassPedal');
    put(P.rain1, 0, 16, 'C2', 'bassPedal');
    put(P.rain1, 0, 32, 'Bb1', 'bassPedal');
    put(P.rain1, 0, 48, 'A1', 'bassPedal');
    fillArpChords(P.rain1, 1, rainChordsA, 'arpPad');
    // The Tears in Rain elegy enters — long, weeping, unforgettable
    put(P.rain1, 2, 0,  'A4', 'vangelisLead');
    put(P.rain1, 2, 12, 'G4', 'vangelisLead', { legato: true });
    put(P.rain1, 2, 16, 'F4', 'vangelisLead', { legato: true });
    put(P.rain1, 2, 24, 'E4', 'vangelisLead', { legato: true });
    put(P.rain1, 2, 32, 'D4', 'vangelisLead', { legato: true });
    put(P.rain1, 2, 48, 'E4', 'vangelisLead', { legato: true });
    P.rain1.fltEvents[0]  = { cut: 1850, slew: 0.03 };

    P.rain2 = createPattern({
      flt: { cut: 1900, res: 0.58, mode: 'LP', slew: 0.03, lfoSpeed: 0.025, lfoDepth: 240 }
    });
    put(P.rain2, 0, 0,  'G1', 'bassPedal');
    put(P.rain2, 0, 16, 'F1', 'bassPedal');
    put(P.rain2, 0, 32, 'Eb2', 'bassPedal');
    put(P.rain2, 0, 48, 'A1', 'bassPedal');
    fillArpChords(P.rain2, 1, rainChordsB, 'arpPad');
    put(P.rain2, 2, 0,  'Bb4', 'cs80Brass');
    put(P.rain2, 2, 10, 'A4',  'cs80Brass', { legato: true });
    put(P.rain2, 2, 16, 'C5',  'cs80Brass', { legato: true });
    put(P.rain2, 2, 26, 'A4',  'cs80Brass', { legato: true });
    put(P.rain2, 2, 32, 'G4',  'cs80Brass', { legato: true });
    put(P.rain2, 2, 44, 'F4',  'cs80Brass', { legato: true });
    put(P.rain2, 2, 48, 'E4',  'cs80Brass', { legato: true });
    P.rain2.fltEvents[16] = { cut: 2500, slew: 0.04 };

    P.rain3 = createPattern({
      flt: { cut: 2400, res: 0.62, mode: 'LP', slew: 0.03, lfoSpeed: 0.028, lfoDepth: 280 }
    });
    put(P.rain3, 0, 0,  'D2', 'boom');
    put(P.rain3, 0, 16, 'C2', 'bassPedal');
    put(P.rain3, 0, 32, 'Bb1', 'bassPedal');
    put(P.rain3, 0, 48, 'A1', 'bassPedal');
    fillArpChords(P.rain3, 1, rainChordsA, 'arpPad');
    // Peak emotional release as the white dove ascends!
    put(P.rain3, 2, 0,  'D5', 'cs80Brass');
    put(P.rain3, 2, 10, 'E5', 'cs80Brass', { legato: true });
    put(P.rain3, 2, 16, 'F5', 'cs80Brass', { legato: true });
    put(P.rain3, 2, 24, 'E5', 'cs80Brass', { legato: true });
    put(P.rain3, 2, 32, 'D5', 'cs80Brass', { legato: true });
    put(P.rain3, 2, 42, 'C5', 'cs80Brass', { legato: true });
    put(P.rain3, 2, 48, 'A4', 'cs80Brass', { legato: true });
    P.rain3.fltEvents[16] = { cut: 3100, slew: 0.04 };
    P.rain3.fltEvents[48] = { cut: 1650, slew: 0.03 };

    // Pattern 24: Hushed rain + iconic final 4-bit C64 Digi speech
    P.rain4 = createPattern({
      flt: { cut: 1050, res: 0.50, mode: 'LP', slew: 0.02, lfoSpeed: 0.018, lfoDepth: 120 }
    });
    put(P.rain4, 0, 0,  'D2', 'drone', { vol: 0.65 });
    put(P.rain4, 0, 32, 'Bb1', 'drone', { vol: 0.62 });
    fillArpChords(P.rain4, 1, [
      { root: 'D3',  arp: [0, 7, 14, 15], vol: 0.45 },
      { root: 'D3',  arp: [0, 7, 14, 15], vol: 0.42 },
      { root: 'Bb2', arp: [0, 7, 11, 14], vol: 0.45 },
      { root: 'A2',  arp: [0, 5, 7, 12],  vol: 0.45 }
    ], 'rainBell');
    P.rain4.digiEvents[6] = 'tears';

    // Pattern 25: Final weeping echo
    P.rain5 = createPattern({
      flt: { cut: 1450, res: 0.54, mode: 'LP', slew: 0.025, lfoSpeed: 0.02, lfoDepth: 160 }
    });
    put(P.rain5, 0, 0,  'G1', 'bassPedal');
    put(P.rain5, 0, 16, 'A1', 'bassPedal');
    put(P.rain5, 0, 32, 'D2', 'bassPedal');
    put(P.rain5, 0, 48, 'D2', 'bassPedal', { legato: true });
    fillArpChords(P.rain5, 1, [
      { root: 'G2', arp: [0, 7, 10, 14], vol: 0.55 },
      { root: 'A2', arp: [0, 5, 7, 10],  vol: 0.55 },
      { root: 'D3', arp: [0, 7, 14, 15], vol: 0.58 },
      { root: 'D3', arp: [0, 7, 12, 14], vol: 0.52 }
    ], 'rainBell');
    put(P.rain5, 2, 0,  'G4', 'vangelisLead');
    put(P.rain5, 2, 16, 'E4', 'vangelisLead', { legato: true });
    put(P.rain5, 2, 32, 'F4', 'vangelisLead', { legato: true });
    put(P.rain5, 2, 44, 'E4', 'vangelisLead', { legato: true });
    put(P.rain5, 2, 52, 'D4', 'vangelisLead', { legato: true });

    // Pattern 26: Golden Dm9 fade into midnight rain before loop
    P.rain6 = createPattern({
      flt: { cut: 900, res: 0.45, mode: 'LP', slew: 0.018, lfoSpeed: 0.015, lfoDepth: 90 }
    });
    put(P.rain6, 0, 0,  'D2', 'drone', { vol: 0.60 });
    off(P.rain6, 0, 52);
    put(P.rain6, 1, 0,  'D3', 'rainBell', { arp: [0, 7, 14, 15], vol: 0.48 });
    put(P.rain6, 1, 24, 'A3', 'rainBell', { arp: [0, 5, 7, 12],  vol: 0.38 });
    off(P.rain6, 1, 50);
    put(P.rain6, 2, 8,  'A4', 'ringChime', { vol: 0.42 });
    put(P.rain6, 2, 28, 'D5', 'ringChime', { vol: 0.34 });
    P.rain6.fltEvents[24] = { cut: 320, slew: 0.02 };

    const order = [
      // Part 0: Boot & Decrunch (0..1)
      'boot0', 'boot1',
      // Part 1: L.A. 2019 (2..5)
      'la0', 'la1', 'la2', 'la3',
      // Part 2: Voight-Kampff (6..9)
      'vk0', 'vk1', 'vk2', 'vk3',
      // Part 3: Origami Unicorn & Electric Sheep (10..14)
      'ori0', 'ori1', 'ori2', 'ori3', 'ori4',
      // Part 4: Nexus-6 Tunnel (15..19)
      'tun0', 'tun1', 'tun2', 'tun3', 'tun4',
      // Part 5: Tears in Rain (20..26)
      'rain0', 'rain1', 'rain2', 'rain3', 'rain4', 'rain5', 'rain6'
    ];

    // Exact part boundaries (pattern start indices & durations)
    const parts = [
      { id: 0, name: 'BOOT // SYS 2064',      startPat: 0,  endPat: 2 },
      { id: 1, name: 'L.A. 2019 // TYRELL',   startPat: 2,  endPat: 6 },
      { id: 2, name: 'VOIGHT-KAMPFF // FLI',  startPat: 6,  endPat: 10 },
      { id: 3, name: 'ORIGAMI // 3D MORPH',   startPat: 10, endPat: 15 },
      { id: 4, name: 'NEXUS-6 // 32X MUX',    startPat: 15, endPat: 20 },
      { id: 5, name: 'TEARS IN RAIN // END',  startPat: 20, endPat: 27 }
    ];

    const ticksPerRow = 6;
    const totalTicks = order.reduce((acc, k) => acc + P[k].rows * (P[k].speed || ticksPerRow), 0);

    return {
      ticksPerRow,
      totalTicks,
      durationSec: totalTicks / 50,
      instruments: INSTRUMENTS,
      patterns: P,
      order,
      parts
    };
  }

  C64.buildSoundtrack = buildSoundtrack;
})(window);
