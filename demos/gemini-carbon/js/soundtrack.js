/**
 * ELECTRIC SHEEP // 6510
 * Original Multi-Part Soundtrack: "DO ANDROIDS DREAM? (6581 SUITE)"
 * Composed specifically for 3-Voice MOS 6581/8580 SID + S.A.M. 4-Bit Speech.
 * Blending Vangelis (CS-80 brass swells, Lydian #11 harmonies, portamento leads)
 * with authentic C64 Demoscene techniques (50Hz arpeggios, interleaved wavetable drums).
 */
(function () {
  'use strict';

  // Master Part Timeline (in seconds, synced to 50.125 Hz PAL CIA ticks)
  const PARTS = [
    { id: 0, code: 'BOOT', title: 'CBM BASIC V2 // EXOMIZER',   startSec: 0.0,   endSec: 11.5  },
    { id: 1, code: 'I',    title: 'LOS ANGELES // NOV 2019',    startSec: 11.5,  endSec: 43.5  },
    { id: 2, code: 'II',   title: 'VOIGT-KAMPFF // EMPATHY',    startSec: 43.5,  endSec: 73.5  },
    { id: 3, code: 'III',  title: 'NEXUS-6 // AMIGA ENVY',      startSec: 73.5,  endSec: 107.5 },
    { id: 4, code: 'IV',   title: 'ELECTRIC SHEEP // PENFIELD', startSec: 107.5, endSec: 139.5 },
    { id: 5, code: 'V',    title: 'SPARKS IN THE DARK // END',  startSec: 139.5, endSec: 178.0 }
  ];
  const TOTAL_DURATION = 178.0;

  // Note name to MIDI helper: e.g. N('D4') -> 62, N('Bb1') -> 34, N('F#3') -> 54
  const NOTE_BASE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function N(str) {
    if (!str || str === '---') return null;
    const m = /^([A-G])([#b]?)(-?\d)$/.exec(str);
    if (!m) return null;
    let semi = NOTE_BASE[m[1]];
    if (m[2] === '#') semi += 1;
    else if (m[2] === 'b') semi -= 1;
    const oct = parseInt(m[3], 10);
    return (oct + 1) * 12 + semi;
  }

  // Chord 50Hz Arpeggio Offset Tables (semitones from chord root)
  const ARP = {
    min9:     [0, 3, 7, 12, 14, 12, 7, 3],       // Dm9 / Gm9 / Am9
    maj7s11:  [0, 4, 7, 11, 18, 11, 7, 4],       // Bbmaj7#11 / Fmaj7#11 (Pure Vangelis!)
    maj9:     [0, 4, 7, 11, 14, 11, 7, 4],       // Cmaj9 / Ebmaj9 / Abmaj9
    sus4:     [0, 5, 7, 10, 12, 10, 7, 5],       // Asus4 / G7sus4 / Esus4
    dom7b9:   [0, 4, 7, 10, 13, 10, 7, 4],       // A7b9 / E7b9 / C#7b9
    dom7:     [0, 4, 7, 10, 12, 10, 7, 4],       // G7 / E7
    minFast:  [0, 3, 7, 12, 15, 19, 15, 12],     // High-speed Trackmo minor arpeggio
    majFast:  [0, 4, 7, 12, 16, 19, 16, 12],     // High-speed Trackmo major arpeggio
    vkPulse:  [0, 3, 7, 11, 7, 3],               // Clinical Voigt-Kampff minMaj7 pulse
    oct5:     [0, 7, 12, 19, 12, 7]              // Power 5th octave shimmer
  };

  // =========================================================================
  // PART I SCORE: "LOS ANGELES // NOV 2019" (D Minor / Dorian Vangelis Anthem)
  // 16 bars = 256 16th-steps (6 PAL ticks per step = 119.7ms -> ~125 BPM half-time grandeur)
  // =========================================================================
  const P1_CHORDS = [
    // bar 0-1: Dm9
    { bar: 0, root: N('D2'), arpRoot: N('D3'), arp: ARP.min9 },
    // bar 2-3: Bbmaj7#11
    { bar: 2, root: N('Bb1'), arpRoot: N('Bb2'), arp: ARP.maj7s11 },
    // bar 4-5: Gm9
    { bar: 4, root: N('G1'), arpRoot: N('G2'), arp: ARP.min9 },
    // bar 6: Asus4 -> bar 7: A7b9
    { bar: 6, root: N('A1'), arpRoot: N('A2'), arp: ARP.sus4 },
    { bar: 7, root: N('A1'), arpRoot: N('A2'), arp: ARP.dom7b9 },
    // bar 8-9: Dm9 (2nd pass - full pulsing octave bass!)
    { bar: 8, root: N('D2'), arpRoot: N('D3'), arp: ARP.min9 },
    // bar 10-11: Bbmaj7#11
    { bar: 10, root: N('Bb1'), arpRoot: N('Bb2'), arp: ARP.maj7s11 },
    // bar 12: C6/9 -> bar 13: Gm9
    { bar: 12, root: N('C2'), arpRoot: N('C3'), arp: ARP.maj9 },
    { bar: 13, root: N('G1'), arpRoot: N('G2'), arp: ARP.min9 },
    // bar 14: Asus4 -> bar 15: A7b9
    { bar: 14, root: N('A1'), arpRoot: N('A2'), arp: ARP.sus4 },
    { bar: 15, root: N('A1'), arpRoot: N('A2'), arp: ARP.dom7b9 }
  ];

  // Soaring Vangelis CS-80 Lead events for Part I: [step (0..255), note, legato, releaseStep]
  const P1_LEAD = [
    // Phrase 1 (Dm9 -> Bbmaj7#11): Slow iconic brass rise
    [2,   N('A4'),  false, 13],
    [14,  N('E5'),  true,  23],
    [24,  N('F5'),  true,  29],
    [30,  N('D5'),  true,  44],
    [48,  N('C5'),  false, 55],
    [56,  N('D5'),  true,  61],
    [62,  N('A4'),  true,  77],
    // Phrase 2 (Gm9 -> Asus4 -> A7b9)
    [82,  N('Bb4'), false, 89],
    [90,  N('D5'),  true,  95],
    [96,  N('G5'),  true,  105],
    [106, N('F5'),  true,  111],
    [112, N('E5'),  true,  121],
    [122, N('C#5'), true,  135],
    // Phrase 3 (Full climax octave leap! Dm9 -> Bbmaj7#11)
    [138, N('A4'),  false, 143],
    [144, N('D5'),  true,  151],
    [152, N('A5'),  true,  165],
    [166, N('G5'),  true,  171],
    [172, N('F5'),  true,  183],
    [186, N('E5'),  false, 191],
    [192, N('F5'),  true,  199],
    [200, N('D5'),  true,  212],
    // Phrase 4 (C -> Gm9 -> Asus4 -> A7b9)
    [216, N('E5'),  false, 223],
    [224, N('G5'),  true,  231],
    [232, N('Bb5'), true,  239],
    [240, N('A5'),  true,  247],
    [248, N('E5'),  true,  255]
  ];

  // =========================================================================
  // PART II SCORE: "VOIGT-KAMPFF" (F# Phrygian Interrogation + S.A.M. 4-Bit Voice)
  // 16 bars at 6 PAL ticks per step
  // =========================================================================
  const P2_CHORDS = [
    { bar: 0,  root: N('F#1'), arpRoot: N('F#3'), arp: ARP.vkPulse },
    { bar: 2,  root: N('G1'),  arpRoot: N('G3'),  arp: ARP.maj7s11 },
    { bar: 4,  root: N('E1'),  arpRoot: N('E3'),  arp: ARP.min9    },
    { bar: 6,  root: N('C#2'), arpRoot: N('C#3'), arp: ARP.dom7b9  },
    { bar: 8,  root: N('F#1'), arpRoot: N('F#3'), arp: ARP.vkPulse },
    { bar: 10, root: N('G1'),  arpRoot: N('G3'),  arp: ARP.maj7s11 },
    { bar: 12, root: N('D2'),  arpRoot: N('D3'),  arp: ARP.maj7s11 },
    { bar: 14, root: N('C#2'), arpRoot: N('C#3'), arp: ARP.dom7b9  }
  ];

  // Sparse haunting chimes & Vangelis motifs between S.A.M. questions
  const P2_LEAD = [
    [16,  N('C#5'), false, 28, 'ringBell'],
    [28,  N('D5'),  false, 38, 'ringBell'],
    [40,  N('A4'),  false, 54, 'cs80Lead'],
    [80,  N('B4'),  false, 90, 'ringBell'],
    [92,  N('G#4'), false, 108, 'cs80Lead'],
    [144, N('C#5'), false, 152, 'cs80Lead'],
    [152, N('F#5'), true,  166, 'cs80Lead'],
    [168, N('E5'),  true,  180, 'cs80Lead'],
    [208, N('D5'),  false, 218, 'cs80Lead'],
    [220, N('C#5'), true,  238, 'cs80Lead']
  ];

  // =========================================================================
  // PART III SCORE: "NEXUS-6 // AMIGA ENVY" (150 BPM Trackmo Overdrive in C Minor!)
  // 5 PAL ticks per 16th step (~99.75ms/step) -> 340 steps total
  // =========================================================================
  const P3_CHORDS = [
    { bar: 0,  root: N('C2'),  arpRoot: N('C3'),  arp: ARP.minFast },
    { bar: 2,  root: N('Ab1'), arpRoot: N('Ab2'), arp: ARP.majFast },
    { bar: 4,  root: N('F1'),  arpRoot: N('F2'),  arp: ARP.minFast },
    { bar: 6,  root: N('G1'),  arpRoot: N('G2'),  arp: ARP.sus4    },
    { bar: 7,  root: N('G1'),  arpRoot: N('G2'),  arp: ARP.dom7    },
    { bar: 8,  root: N('C2'),  arpRoot: N('C3'),  arp: ARP.minFast },
    { bar: 10, root: N('Eb2'), arpRoot: N('Eb3'), arp: ARP.majFast },
    { bar: 12, root: N('Ab1'), arpRoot: N('Ab2'), arp: ARP.maj7s11 },
    { bar: 14, root: N('Bb1'), arpRoot: N('Bb2'), arp: ARP.majFast },
    { bar: 16, root: N('C2'),  arpRoot: N('C3'),  arp: ARP.minFast },
    { bar: 18, root: N('Ab1'), arpRoot: N('Ab2'), arp: ARP.majFast },
    { bar: 20, root: N('F1'),  arpRoot: N('F2'),  arp: ARP.minFast }
  ];

  const P3_LEAD = [
    // Energetic Hubbard/Tel/Vangelis Hero Theme (loops every 128 steps with variation)
    [0,   N('G4'),  false, 5],
    [6,   N('C5'),  true,  11],
    [12,  N('D5'),  true,  15],
    [16,  N('Eb5'), true,  25],
    [26,  N('D5'),  true,  29],
    [30,  N('C5'),  true,  33],
    [34,  N('Eb5'), false, 41],
    [42,  N('G5'),  true,  53],
    [54,  N('F5'),  true,  61],
    [64,  N('Ab5'), false, 71],
    [72,  N('G5'),  true,  77],
    [78,  N('F5'),  true,  83],
    [84,  N('Eb5'), true,  93],
    [96,  N('D5'),  false, 103],
    [104, N('Eb5'), true,  109],
    [110, N('F5'),  true,  115],
    [116, N('D5'),  true,  126],
    // Variation B (soaring high register)
    [128, N('C5'),  false, 133],
    [134, N('Eb5'), true,  139],
    [140, N('G5'),  true,  151],
    [152, N('F5'),  true,  157],
    [158, N('Eb5'), true,  163],
    [164, N('G5'),  false, 171],
    [172, N('Bb5'), true,  183],
    [184, N('G5'),  true,  190],
    [192, N('C6'),  false, 203],
    [204, N('Bb5'), true,  209],
    [210, N('Ab5'), true,  217],
    [218, N('G5'),  true,  223],
    [224, N('F5'),  false, 231],
    [232, N('G5'),  true,  239],
    [240, N('Bb5'), true,  247],
    [248, N('C6'),  true,  255]
  ];

  // =========================================================================
  // PART IV SCORE: "ELECTRIC SHEEP" (Eb Lydian / C Minor Dream Climax)
  // 6 PAL ticks per step (16 bars = 256 steps)
  // =========================================================================
  const P4_CHORDS = [
    { bar: 0,  root: N('Eb2'), arpRoot: N('Eb3'), arp: ARP.maj7s11 },
    { bar: 2,  root: N('C2'),  arpRoot: N('C3'),  arp: ARP.min9    },
    { bar: 4,  root: N('Ab1'), arpRoot: N('Ab2'), arp: ARP.maj9    },
    { bar: 6,  root: N('Bb1'), arpRoot: N('Bb2'), arp: ARP.sus4    },
    { bar: 8,  root: N('Eb2'), arpRoot: N('Eb3'), arp: ARP.maj7s11 },
    { bar: 10, root: N('G1'),  arpRoot: N('G2'),  arp: ARP.min9    },
    { bar: 12, root: N('Ab1'), arpRoot: N('Ab2'), arp: ARP.maj7s11 },
    { bar: 14, root: N('Bb1'), arpRoot: N('Bb2'), arp: ARP.dom7    }
  ];

  const P4_LEAD = [
    [0,   N('Bb4'), false, 11],
    [12,  N('G5'),  true,  23],
    [24,  N('F5'),  true,  31],
    [32,  N('Eb5'), true,  45],
    [48,  N('D5'),  false, 55],
    [56,  N('Eb5'), true,  63],
    [64,  N('C5'),  true,  77],
    [80,  N('Eb5'), false, 87],
    [88,  N('F5'),  true,  95],
    [96,  N('G5'),  true,  109],
    [112, N('F5'),  true,  125],
    // Second half (luminous octave higher!)
    [132, N('Bb4'), false, 139],
    [140, N('Bb5'), true,  155],
    [156, N('A5'),  true,  163],
    [164, N('G5'),  true,  175],
    [178, N('F5'),  false, 187],
    [188, N('G5'),  true,  195],
    [196, N('Eb5'), true,  210],
    [214, N('C5'),  false, 223],
    [224, N('F5'),  true,  235],
    [236, N('Eb5'), true,  243],
    [244, N('D5'),  true,  254]
  ];

  // =========================================================================
  // PART V SCORE: "TEARS IN RAIN" (A Minor / Cmaj7 Intimate Vangelis Nocturne)
  // Slow 8 PAL ticks per step (~160ms/step, 15 bars = 240 steps)
  // =========================================================================
  const P5_CHORDS = [
    { bar: 0,  root: N('A1'), arpRoot: N('A2'), arp: ARP.min9    },
    { bar: 2,  root: N('F1'), arpRoot: N('F2'), arp: ARP.maj7s11 },
    { bar: 4,  root: N('D2'), arpRoot: N('D3'), arp: ARP.min9    },
    { bar: 6,  root: N('E1'), arpRoot: N('E2'), arp: ARP.sus4    },
    { bar: 7,  root: N('E1'), arpRoot: N('E2'), arp: ARP.dom7b9  },
    { bar: 8,  root: N('C2'), arpRoot: N('C3'), arp: ARP.maj9    },
    { bar: 10, root: N('F1'), arpRoot: N('F2'), arp: ARP.maj7s11 },
    { bar: 12, root: N('D2'), arpRoot: N('D3'), arp: ARP.min9    },
    { bar: 13, root: N('E1'), arpRoot: N('E2'), arp: ARP.dom7    },
    { bar: 14, root: N('A1'), arpRoot: N('A2'), arp: ARP.min9    }
  ];

  const P5_LEAD = [
    [2,   N('E4'),  false, 9],
    [10,  N('B4'),  true,  21],
    [22,  N('C5'),  true,  30],
    [34,  N('A4'),  true,  45],
    [48,  N('G4'),  false, 55],
    [56,  N('A4'),  true,  63],
    [64,  N('F4'),  true,  77],
    [80,  N('E4'),  false, 89],
    [90,  N('D5'),  true,  101],
    [102, N('C5'),  true,  110],
    [112, N('B4'),  true,  125],
    // Tender closing statement
    [130, N('G4'),  false, 137],
    [138, N('E5'),  true,  151],
    [152, N('D5'),  true,  159],
    [162, N('C5'),  true,  173],
    [176, N('B4'),  false, 185],
    [186, N('C5'),  true,  195],
    [196, N('A4'),  true,  206],
    [210, N('G#4'), true,  221],
    [224, N('A4'),  true,  238]
  ];

  // S.A.M. 4-Bit Speech Cues scheduled along the timeline
  const SPEECH_CUES = [
    { sec: 45.2,  text: 'VOIGT KAMPFF TEST.',             pitch: 102, speed: 1.0  },
    { sec: 52.4,  text: 'SUBJECT. NEXUS SIX.',            pitch: 100, speed: 0.98 },
    { sec: 59.8,  text: 'DO ANDROIDS DREAM.',             pitch: 104, speed: 0.95 },
    { sec: 65.8,  text: 'OF ELECTRIC SHEEP?',             pitch: 104, speed: 0.95 },
    { sec: 123.2, text: 'MORE HUMAN. THAN HUMAN.',        pitch: 98,  speed: 0.92 },
    { sec: 154.0, text: 'ELECTRIC DREAMS. IN THE RAIN.',  pitch: 96,  speed: 0.90 },
    { sec: 167.2, text: 'END. OF THE DREAM.',             pitch: 93,  speed: 0.86 }
  ];

  function findChord(chords, bar) {
    let cur = chords[0];
    for (let i = 0; i < chords.length; i++) {
      if (bar >= chords[i].bar) cur = chords[i];
    }
    return cur;
  }

  class SoundtrackDirector {
    constructor(sid) {
      this.sid = sid;
      this.timeSec = 0;
      this.loop = false;
      this.finished = false;
      this.currentPartId = 0;

      // Track last processed step per section to avoid re-triggering
      this._lastSection = -1;
      this._lastStep = -1;
      this._triggeredSpeech = new Set();
      this._bootBoomTriggered = false;

      // Bind 50.125 Hz PAL CIA tick callback
      this.sid.onTick50Hz = () => this._onTick50Hz();
    }

    getPartAt(sec) {
      for (let i = PARTS.length - 1; i >= 0; i--) {
        if (sec >= PARTS[i].startSec) return PARTS[i];
      }
      return PARTS[0];
    }

    seek(sec) {
      this.timeSec = Math.max(0, Math.min(TOTAL_DURATION, sec));
      this.finished = false;
      this._lastSection = -1;
      this._lastStep = -1;
      this._bootBoomTriggered = this.timeSec > 10.0;
      this._triggeredSpeech.clear();
      for (let i = 0; i < SPEECH_CUES.length; i++) {
        if (SPEECH_CUES[i].sec < this.timeSec - 0.1) {
          this._triggeredSpeech.add(i);
        }
      }
      this.sid.resetAll();
      this.currentPartId = this.getPartAt(this.timeSec).id;
    }

    seekToPart(partId) {
      const part = PARTS.find((p) => p.id === partId) || PARTS[0];
      this.seek(part.startSec);
    }

    _onTick50Hz() {
      if (this.finished) return;

      const dt = 1 / 50.125;
      this.timeSec += dt;

      if (this.timeSec >= TOTAL_DURATION) {
        if (this.loop) {
          // Seamless loop back to Part I (skipping BASIC boot on loop!)
          this.seek(PARTS[1].startSec);
          return;
        } else {
          this.finished = true;
          this.sid.resetAll();
          return;
        }
      }

      const part = this.getPartAt(this.timeSec);
      if (part.id !== this.currentPartId) {
        this.currentPartId = part.id;
        this._lastStep = -1;
      }

      // Trigger timed S.A.M. 4-bit speech lines
      for (let i = 0; i < SPEECH_CUES.length; i++) {
        if (!this._triggeredSpeech.has(i) && this.timeSec >= SPEECH_CUES[i].sec) {
          this._triggeredSpeech.add(i);
          const cue = SPEECH_CUES[i];
          this.sid.sam.speak(cue.text, cue.pitch, cue.speed);
        }
      }

      const localSec = this.timeSec - part.startSec;
      const localTicks = Math.floor(localSec * 50.125);

      switch (part.id) {
        case 0: this._tickBoot(localSec, localTicks); break;
        case 1: this._tickPart1(localSec, localTicks); break;
        case 2: this._tickPart2(localSec, localTicks); break;
        case 3: this._tickPart3(localSec, localTicks); break;
        case 4: this._tickPart4(localSec, localTicks); break;
        case 5: this._tickPart5(localSec, localTicks); break;
      }
    }

    // PART 0: Boot & Exomizer Decrunch -> Opening Vangelis CS-80 Swell
    _tickBoot(sec, ticks) {
      this.sid.filterLP = true;
      this.sid.filterBP = false;
      this.sid.filterHP = false;

      // Exomizer fastloader chirp (7.8s .. 9.7s)
      if (sec >= 7.8 && sec < 9.7) {
        this.sid.targetCutoffHz = 2800;
        this.sid.filterResonance = 0.25;
        if (ticks % 2 === 0) {
          const rndNote = 64 + ((ticks * 17) % 28);
          this.sid.voices[0].trigger(rndNote, 'heroLead');
        }
        if (ticks % 3 === 0) {
          const rndNote2 = 52 + ((ticks * 29) % 24);
          this.sid.voices[1].trigger(rndNote2, 'arpChord');
        }
      } else if (sec >= 9.7) {
        // Big Vangelis CS-80 Opening Sub-Boom + Filter Brass Swell!
        if (!this._bootBoomTriggered) {
          this._bootBoomTriggered = true;
          this.sid.voices[0].trigger(N('D1'), 'droneBass');
          this.sid.voices[1].trigger(N('D3'), 'arpChord', ARP.min9);
          this.sid.voices[2].trigger(N('A3'), 'cs80Lead');
          this.sid.filterCutoffHz = 120;
          this.sid.filterResonance = 0.58;
          this.sid.beatPulse = 1.0;
        }
        const swell = Math.min(1, (sec - 9.7) / 1.7);
        this.sid.targetCutoffHz = 140 + swell * 2100;
      }
    }

    // PART I: LOS ANGELES // NOV 2019
    _tickPart1(sec, ticks) {
      const stepTicks = 6;
      const step = Math.floor(ticks / stepTicks) % 256;
      // Continuous organic CS-80 filter sweep
      this.sid.filterLP = true;
      this.sid.filterBP = false;
      this.sid.filterHP = false;
      this.sid.filterResonance = 0.52;
      this.sid.targetCutoffHz = 680 + Math.sin(sec * 0.55) * 420 + (step >= 128 ? 780 : 260);

      if (step === this._lastStep) return;
      this._lastStep = step;

      const bar = step >> 4;
      const pos = step & 15;
      const ch = findChord(P1_CHORDS, bar);

      // Voice 0: Deep drone in first 8 bars, pulsing 16th octave Vangelis/Galway bass in bars 8..15!
      if (bar < 8) {
        if (pos === 0) {
          this.sid.voices[0].trigger(ch.root, 'droneBass');
          this.sid.beatPulse = 0.9;
        } else if (pos === 8 && bar % 2 === 1) {
          this.sid.voices[0].trigger(ch.root + 12, 'sawBass');
          this.sid.beatPulse = 0.5;
        }
      } else {
        if (pos === 0 || pos === 8) {
          this.sid.voices[0].trigger(ch.root, 'kickBass');
          this.sid.beatPulse = 1.0;
        } else if (pos === 4 || pos === 12) {
          this.sid.voices[0].trigger(ch.root + 12, 'sidSnare');
          this.sid.beatPulse = 0.7;
        } else if (pos % 2 === 0) {
          this.sid.voices[0].trigger(ch.root, 'sawBass');
        } else {
          this.sid.voices[0].trigger(ch.root + 12, 'sawBass');
        }
      }

      // Voice 1: Shimmering 50Hz C64 Chord Arpeggio (retriggered cleanly every half-bar)
      if (pos === 0 || pos === 8) {
        this.sid.voices[1].trigger(ch.arpRoot, 'arpChord', ch.arp);
      }

      // Voice 2: Soaring Vangelis CS-80 Lead + Distant LA Thunder on bar 0
      if (step === 0) {
        this.sid.voices[2].trigger(N('D3'), 'atmoNoise');
      }
      this._applyLeadTable(P1_LEAD, step, 'cs80Lead');
    }

    // PART II: VOIGT-KAMPFF (Hypnotic clinical tension + room for 4-bit S.A.M. speech)
    _tickPart2(sec, ticks) {
      const step = Math.floor(ticks / 6) % 256;
      this.sid.filterLP = true;
      this.sid.filterBP = true; // Bandpass+Lowpass notch grit for dark cyberpunk tension!
      this.sid.filterHP = false;
      this.sid.filterResonance = 0.62;
      this.sid.targetCutoffHz = 720 + Math.sin(sec * 1.4) * 380;

      if (step === this._lastStep) return;
      this._lastStep = step;

      const bar = step >> 4;
      const pos = step & 15;
      const ch = findChord(P2_CHORDS, bar);

      // Heartbeat Voigt-Kampff bass pulse (pos 0, pos 3, snare tick on pos 12)
      if (pos === 0 || pos === 3) {
        this.sid.voices[0].trigger(ch.root, 'kickBass');
        this.sid.beatPulse = pos === 0 ? 0.95 : 0.65;
      } else if (pos === 8) {
        this.sid.voices[0].trigger(ch.root + 12, 'sawBass');
      } else if (pos === 12) {
        this.sid.voices[0].trigger(ch.root, 'sidSnare');
        this.sid.beatPulse = 0.55;
      }

      // Clinical 50Hz pulse arpeggio + metallic hi-hat ticks
      if (pos === 0 || pos === 6 || pos === 10) {
        this.sid.voices[1].trigger(ch.arpRoot, 'arpChord', ch.arp);
      } else if (pos === 4 || pos === 14) {
        this.sid.voices[1].trigger(N('F#5'), 'sidHat');
      }

      this._applyLeadTable(P2_LEAD, step, 'cs80Lead');
    }

    // PART III: NEXUS-6 // AMIGA ENVY (High-energy 5-tick C64 Trackmo Overdrive!)
    _tickPart3(sec, ticks) {
      const step = Math.floor(ticks / 5) % 256;
      this.sid.filterLP = true;
      this.sid.filterBP = false;
      this.sid.filterHP = false;
      this.sid.filterResonance = 0.48;
      this.sid.targetCutoffHz = 1450 + Math.sin(sec * 2.1) * 750;

      if (step === this._lastStep) return;
      this._lastStep = step;

      const bar = (step >> 4) % 16;
      const pos = step & 15;
      const ch = findChord(P3_CHORDS, bar);

      // Driving C64 Trackmo Bass + Interleaved Wavetable Drums!
      if (pos === 0 || pos === 8) {
        this.sid.voices[0].trigger(ch.root, 'kickBass');
        this.sid.beatPulse = 1.0;
      } else if (pos === 4 || pos === 12) {
        this.sid.voices[0].trigger(ch.root, 'sidSnare');
        this.sid.beatPulse = 0.8;
      } else if (pos % 2 === 1) {
        this.sid.voices[0].trigger(ch.root + 12, 'sawBass');
      } else {
        this.sid.voices[0].trigger(ch.root + 7, 'sawBass');
      }

      // Full-throttle 50Hz C64 Arpeggio Chords
      if (pos === 0 || pos === 4 || pos === 8 || pos === 12) {
        this.sid.voices[1].trigger(ch.arpRoot, 'arpChord', ch.arp);
      }

      // Heroic Trackmo / Vangelis Lead
      const leadPatch = step < 128 ? 'heroLead' : 'cs80Lead';
      this._applyLeadTable(P3_LEAD, step, leadPatch);
    }

    // PART IV: ELECTRIC SHEEP (Euphoric Penfield Dream Climax)
    _tickPart4(sec, ticks) {
      const step = Math.floor(ticks / 6) % 256;
      this.sid.filterLP = true;
      this.sid.filterBP = false;
      this.sid.filterHP = false;
      this.sid.filterResonance = 0.56;
      this.sid.targetCutoffHz = 1300 + Math.sin(sec * 0.8) * 850;

      if (step === this._lastStep) return;
      this._lastStep = step;

      const bar = step >> 4;
      const pos = step & 15;
      const ch = findChord(P4_CHORDS, bar);

      if (pos === 0) {
        this.sid.voices[0].trigger(ch.root, 'kickBass');
        this.sid.beatPulse = 0.9;
      } else if (pos === 6 || pos === 10) {
        this.sid.voices[0].trigger(ch.root + 12, 'sawBass');
        this.sid.beatPulse = 0.5;
      } else if (pos === 12) {
        this.sid.voices[0].trigger(ch.root + 7, 'sawBass');
      }

      // Cascading dreamy 2-octave SID harp arpeggios
      if (pos === 0 || pos === 8) {
        this.sid.voices[1].trigger(ch.arpRoot, 'arpChord', ch.arp);
      } else if (pos === 4 || pos === 12) {
        this.sid.voices[1].trigger(ch.arpRoot + 12, 'arpChord', ch.arp);
      }

      this._applyLeadTable(P4_LEAD, step, 'cs80Lead');
    }

    // PART V: TEARS IN RAIN (Intimate Melancholic Vangelis SID Finale)
    _tickPart5(sec, ticks) {
      const step = Math.floor(ticks / 8);
      this.sid.filterLP = true;
      this.sid.filterBP = false;
      this.sid.filterHP = false;
      this.sid.filterResonance = 0.60;

      // Gentle final fade-out in last 4.5 seconds
      const rem = TOTAL_DURATION - this.timeSec;
      const fade = rem < 4.5 ? Math.max(0, rem / 4.5) : 1.0;
      this.sid.targetCutoffHz = (560 + Math.sin(sec * 0.45) * 380) * (0.35 + 0.65 * fade);

      if (step === this._lastStep || step >= 240) return;
      this._lastStep = step;

      const bar = Math.min(14, step >> 4);
      const pos = step & 15;
      const ch = findChord(P5_CHORDS, bar);

      // Warm sustained Vangelis sub-bass pedal
      if (pos === 0) {
        this.sid.voices[0].trigger(ch.root, 'droneBass');
        this.sid.beatPulse = 0.45;
      } else if (pos === 14) {
        this.sid.voices[0].release();
      }

      // Delicate slow harp arpeggio + gentle SID rain breath
      if (pos === 0 || pos === 8) {
        this.sid.voices[1].trigger(ch.arpRoot, 'arpChord', ch.arp);
      } else if (pos === 6 && bar % 2 === 0) {
        this.sid.voices[1].trigger(N('A4'), 'atmoNoise');
      }

      this._applyLeadTable(P5_LEAD, step, 'tearsLead');
    }

    _applyLeadTable(table, step, defaultPatch) {
      for (let i = 0; i < table.length; i++) {
        const ev = table[i];
        if (ev[0] === step) {
          this.sid.voices[2].trigger(ev[1], ev[4] || defaultPatch, null, ev[2]);
          return;
        }
      }
      for (let i = 0; i < table.length; i++) {
        if (table[i][3] === step) {
          this.sid.voices[2].release();
          return;
        }
      }
    }
  }

  window.E64 = window.E64 || {};
  window.E64.PARTS = PARTS;
  window.E64.TOTAL_DURATION = TOTAL_DURATION;
  window.E64.SoundtrackDirector = SoundtrackDirector;
})();
