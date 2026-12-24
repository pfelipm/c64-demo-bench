/**
 * Dual SID (2x MOS 6581/8580) Sound Engine & SAM Speech Synthesizer
 * Emulates the iconic sound of Commodore 64 audio chips using Web Audio API.
 * 
 * SID #1 ($D400):
 *   Voice 1: CS-80 Brass Lead (PWM + Resonant Low-Pass Filter sweep + Vibrato)
 *   Voice 2: Deep 6581 Triangle/Saw Sub-Bass
 *   Voice 3: Band-pass filtered Rain/Wind Noise Generator
 * 
 * SID #2 ($D420):
 *   Voice 4: Fast 16th-note Vangelis Arpeggio
 *   Voice 5: Warm PWM Pad / Counter-melody Chords
 *   Voice 6: C64 Metallic Bells / SAM Formant Speech Synthesizer
 */

class DualSidEngine {
    constructor() {
        this.ctx = null;
        this.masterGain = null;
        this.sid1Gain = null;
        this.sid2Gain = null;
        this.analyser = null;
        
        this.isPlaying = false;
        this.isMuted = false;
        
        // 6 SID voices
        this.voices = [];
        this.voiceMutes = [false, false, false, false, false, false];
        
        // Sequencer state
        this.currentStep = 0;
        this.tempo = 72; // BPM (Blade Runner cinematic pace)
        this.stepTimer = null;
        this.subStep = 0;
        
        // Visualizer buffer
        this.analyserData = null;
        
        // Speech queue / state
        this.isSpeaking = false;
        
        // Events
        this.onStepCallback = null;
        this.onSpeechStartCallback = null;
        this.onSpeechEndCallback = null;
    }

    init() {
        if (this.ctx) return;
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioContext();

        // Master output & compressor to mimic analog crunch and avoid clipping
        const compressor = this.ctx.createDynamicsCompressor();
        compressor.threshold.setValueAtTime(-12, this.ctx.currentTime);
        compressor.knee.setValueAtTime(20, this.ctx.currentTime);
        compressor.ratio.setValueAtTime(8, this.ctx.currentTime);
        compressor.attack.setValueAtTime(0.003, this.ctx.currentTime);
        compressor.release.setValueAtTime(0.25, this.ctx.currentTime);

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(0.85, this.ctx.currentTime);

        this.analyser = this.ctx.createAnalyser();
        this.analyser.fftSize = 256;
        this.analyserData = new Uint8Array(this.analyser.frequencyBinCount);

        // Stereo split for Dual SID
        // SID1 panned slightly left (-0.25), SID2 panned slightly right (+0.25)
        const panner1 = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
        if (panner1) panner1.pan.setValueAtTime(-0.25, this.ctx.currentTime);
        this.sid1Gain = this.ctx.createGain();
        if (panner1) {
            this.sid1Gain.connect(panner1);
            panner1.connect(compressor);
        } else {
            this.sid1Gain.connect(compressor);
        }

        const panner2 = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
        if (panner2) panner2.pan.setValueAtTime(0.25, this.ctx.currentTime);
        this.sid2Gain = this.ctx.createGain();
        if (panner2) {
            this.sid2Gain.connect(panner2);
            panner2.connect(compressor);
        } else {
            this.sid2Gain.connect(compressor);
        }

        // Dedicated SAM speech bus (center panned, boosted volume)
        this.samGain = this.ctx.createGain();
        this.samGain.gain.setValueAtTime(1.8, this.ctx.currentTime);
        this.samGain.connect(compressor);

        compressor.connect(this.masterGain);
        this.masterGain.connect(this.analyser);
        this.analyser.connect(this.ctx.destination);

        // Noise buffer for Voice 3 (Rain/wind) and percussive SID noise
        this.noiseBuffer = this.createNoiseBuffer();

        // Initialize voice channels
        this.setupVoices();
    }

    createNoiseBuffer() {
        const bufferSize = this.ctx.sampleRate * 2;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        
        // Emulating 23-bit SID pseudo-random shift register (LFSR)
        let lfsr = 0x7ffff8;
        for (let i = 0; i < bufferSize; i++) {
            // SID LFSR polynomial taps
            const bit = ((lfsr >> 22) ^ (lfsr >> 17)) & 1;
            lfsr = ((lfsr << 1) | bit) & 0x7fffff;
            // 8-bit quantized analog noise
            data[i] = ((lfsr & 0xff) / 128.0) - 1.0;
        }
        return buffer;
    }

    setupVoices() {
        this.voices = [];
        for (let i = 0; i < 6; i++) {
            const sidBus = (i < 3) ? this.sid1Gain : this.sid2Gain;
            const channelGain = this.ctx.createGain();
            channelGain.gain.setValueAtTime(0.0, this.ctx.currentTime);
            channelGain.connect(sidBus);

            this.voices.push({
                index: i,
                gain: channelGain,
                activeNodes: []
            });
        }

        // Voice 3 is dedicated to atmospheric Blade Runner rain/wind
        this.startAtmosphericRain();
    }

    startAtmosphericRain() {
        if (!this.noiseBuffer) return;
        const noise = this.ctx.createBufferSource();
        noise.buffer = this.noiseBuffer;
        noise.loop = true;

        // Band-pass filter emulating SID 6581 resonant multi-mode filter
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(800, this.ctx.currentTime);
        filter.Q.setValueAtTime(1.8, this.ctx.currentTime);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.06, this.ctx.currentTime); // gentle rain bed

        // LFO to slowly sweep wind and rain frequency
        const lfo = this.ctx.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(0.12, this.ctx.currentTime); // slow swell
        const lfoGain = this.ctx.createGain();
        lfoGain.gain.setValueAtTime(450, this.ctx.currentTime);

        lfo.connect(lfoGain);
        lfoGain.connect(filter.frequency);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.voices[2].gain);

        noise.start();
        lfo.start();
        this.rainGain = gain;
    }

    // Convert MIDI note number to Frequency in Hz
    m2f(note) {
        return 440 * Math.pow(2, (note - 69) / 12);
    }

    /**
     * Synthesize Voice 1: The Iconic CS-80 / Vangelis Lead via SID PWM & Filter Sweep
     */
    playLeadVoice(note, duration = 1.6, slideToNote = null) {
        if (this.voiceMutes[0] || !this.ctx) return;
        const now = this.ctx.currentTime;
        const freq = this.m2f(note);

        // Dual detuned pulse oscillators for that thick analog chorus
        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        osc1.type = 'sawtooth';
        osc2.type = 'sawtooth';

        osc1.frequency.setValueAtTime(freq, now);
        osc2.frequency.setValueAtTime(freq * 1.004, now); // 7 cents detuned

        // Pitch vibrato with delayed onset (classic CS-80 expression)
        const vibrato = this.ctx.createOscillator();
        const vibratoGain = this.ctx.createGain();
        vibrato.frequency.setValueAtTime(5.4, now); // 5.4 Hz vibrato
        vibratoGain.gain.setValueAtTime(0, now);
        vibratoGain.gain.linearRampToValueAtTime(0, now + 0.3); // delay vibrato
        vibratoGain.gain.linearRampToValueAtTime(freq * 0.025, now + 0.9); // gentle pitch wobble

        vibrato.connect(vibratoGain);
        vibratoGain.connect(osc1.frequency);
        vibratoGain.connect(osc2.frequency);

        if (slideToNote) {
            const targetFreq = this.m2f(slideToNote);
            osc1.frequency.exponentialRampToValueAtTime(targetFreq, now + duration * 0.85);
            osc2.frequency.exponentialRampToValueAtTime(targetFreq * 1.004, now + duration * 0.85);
        }

        // Resonant Low-Pass Filter (MOS 8580 / CS-80 brass swell)
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.Q.setValueAtTime(6.0, now); // warm resonance
        filter.frequency.setValueAtTime(320, now);
        filter.frequency.exponentialRampToValueAtTime(2800, now + 0.45); // Brass attack bite
        filter.frequency.exponentialRampToValueAtTime(1100, now + duration * 0.7);
        filter.frequency.exponentialRampToValueAtTime(200, now + duration);

        // Amplitude Envelope (ADSR)
        const env = this.ctx.createGain();
        env.gain.setValueAtTime(0.001, now);
        env.gain.linearRampToValueAtTime(0.42, now + 0.12); // Attack
        env.gain.exponentialRampToValueAtTime(0.32, now + 0.5); // Decay & Sustain
        env.gain.exponentialRampToValueAtTime(0.001, now + duration); // Release

        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(env);
        env.connect(this.voices[0].gain);

        osc1.start(now);
        osc2.start(now);
        vibrato.start(now);

        osc1.stop(now + duration + 0.1);
        osc2.stop(now + duration + 0.1);
        vibrato.stop(now + duration + 0.1);
    }

    /**
     * Synthesize Voice 2: Deep 6581 Triangle/Saw Sub-Bass
     */
    playBassVoice(note, duration = 0.8) {
        if (this.voiceMutes[1] || !this.ctx) return;
        const now = this.ctx.currentTime;
        const freq = this.m2f(note);

        const osc = this.ctx.createOscillator();
        osc.type = 'triangle'; // C64 triangle bass has deep analog warmth
        osc.frequency.setValueAtTime(freq, now);

        // Sub oscillator 1 octave down
        const subOsc = this.ctx.createOscillator();
        subOsc.type = 'sawtooth';
        subOsc.frequency.setValueAtTime(freq * 0.5, now);

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(380, now);
        filter.frequency.exponentialRampToValueAtTime(140, now + duration);
        filter.Q.setValueAtTime(4.0, now);

        const env = this.ctx.createGain();
        env.gain.setValueAtTime(0.001, now);
        env.gain.linearRampToValueAtTime(0.55, now + 0.03); // Punchy attack
        env.gain.exponentialRampToValueAtTime(0.35, now + 0.3);
        env.gain.exponentialRampToValueAtTime(0.001, now + duration);

        osc.connect(filter);
        subOsc.connect(filter);
        filter.connect(env);
        env.connect(this.voices[1].gain);

        osc.start(now);
        subOsc.start(now);
        osc.stop(now + duration + 0.05);
        subOsc.stop(now + duration + 0.05);
    }

    /**
     * Synthesize Voice 4: Fast 16th-note Arpeggio (Blade Runner hypnotic sequence)
     */
    playArpVoice(note, duration = 0.22) {
        if (this.voiceMutes[3] || !this.ctx) return;
        const now = this.ctx.currentTime;
        const freq = this.m2f(note);

        const osc = this.ctx.createOscillator();
        osc.type = 'square';
        osc.frequency.setValueAtTime(freq, now);

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1800, now);
        filter.Q.setValueAtTime(3.5, now);

        const env = this.ctx.createGain();
        env.gain.setValueAtTime(0.001, now);
        env.gain.linearRampToValueAtTime(0.22, now + 0.015);
        env.gain.exponentialRampToValueAtTime(0.001, now + duration);

        osc.connect(filter);
        filter.connect(env);
        env.connect(this.voices[3].gain);

        osc.start(now);
        osc.stop(now + duration + 0.05);
    }

    /**
     * Synthesize Voice 5: Warm Pad Chord Tone
     */
    playPadVoice(note, duration = 2.0) {
        if (this.voiceMutes[4] || !this.ctx) return;
        const now = this.ctx.currentTime;
        const freq = this.m2f(note);

        const osc = this.ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(650, now);
        filter.Q.setValueAtTime(2.0, now);

        const env = this.ctx.createGain();
        env.gain.setValueAtTime(0.001, now);
        env.gain.linearRampToValueAtTime(0.18, now + 0.5);
        env.gain.exponentialRampToValueAtTime(0.001, now + duration);

        osc.connect(filter);
        filter.connect(env);
        env.connect(this.voices[4].gain);

        osc.start(now);
        osc.stop(now + duration + 0.1);
    }

    /**
     * Synthesize Voice 6: SID Metallic Bell / Ring-Mod tone
     */
    playBellVoice(note, duration = 2.5) {
        if (this.voiceMutes[5] || !this.ctx) return;
        const now = this.ctx.currentTime;
        const carrierFreq = this.m2f(note);
        const modFreq = carrierFreq * 1.414;

        const carrier = this.ctx.createOscillator();
        const mod = this.ctx.createOscillator();
        const modGain = this.ctx.createGain();

        carrier.type = 'triangle';
        mod.type = 'square';
        carrier.frequency.setValueAtTime(carrierFreq, now);
        mod.frequency.setValueAtTime(modFreq, now);

        modGain.gain.setValueAtTime(carrierFreq * 0.7, now);
        mod.connect(modGain);
        modGain.connect(carrier.frequency);

        const env = this.ctx.createGain();
        env.gain.setValueAtTime(0.001, now);
        env.gain.linearRampToValueAtTime(0.24, now + 0.02);
        env.gain.exponentialRampToValueAtTime(0.001, now + duration);

        carrier.connect(env);
        env.connect(this.voices[5].gain);

        carrier.start(now);
        mod.start(now);
        carrier.stop(now + duration + 0.1);
        mod.stop(now + duration + 0.1);
    }

    /**
     * SAM (Software Automatic Mouth) 8-Bit Formant Voice Synthesizer
     */
    speakSAM(phraseIndex = 0) {
        if (!this.ctx || this.isSpeaking) return;
        this.isSpeaking = true;
        if (this.onSpeechStartCallback) this.onSpeechStartCallback(phraseIndex);

        const now = this.ctx.currentTime + 0.05;

        // 1. Duck background music so speech is in the foreground
        if (this.sid1Gain && this.sid2Gain) {
            this.sid1Gain.gain.linearRampToValueAtTime(0.12, now + 0.08);
            this.sid2Gain.gain.linearRampToValueAtTime(0.12, now + 0.08);
        }

        // 2. Browser Speech Synthesis layer (for crisp phonetic intelligibility)
        const PHRASE_TEXTS = [
            "Do androids dream of electric sheep?",
            "All those moments will be lost in time...",
            "Like tears in rain."
        ];
        const speechText = PHRASE_TEXTS[phraseIndex % PHRASE_TEXTS.length];

        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
            try {
                window.speechSynthesis.cancel();
                const utter = new SpeechSynthesisUtterance(speechText);
                utter.rate = 0.82;   // steady robotic tempo
                utter.pitch = 0.15;  // deep cybernetic robot monotone
                utter.volume = 1.0;
                // Prefer English voices if available
                const voices = window.speechSynthesis.getVoices();
                const enVoice = voices.find(v => v.lang.startsWith('en')) || voices[0];
                if (enVoice) utter.voice = enVoice;
                window.speechSynthesis.speak(utter);
            } catch (e) {
                console.log("SpeechSynthesis fallback:", e);
            }
        }

        // 3. Authentic Web Audio Formant Synthesizer (C64 8-bit SAM carrier)
        const PHONEMES = {
            'D': { f1: 300, f2: 1700, dur: 0.10, voiced: true,  amp: 1.0 },
            'UW':{ f1: 320, f2: 800,  dur: 0.22, voiced: true,  amp: 1.0 },
            'AE':{ f1: 660, f2: 1720, dur: 0.20, voiced: true,  amp: 1.0 },
            'N': { f1: 280, f2: 1400, dur: 0.14, voiced: true,  amp: 0.8 },
            'R': { f1: 350, f2: 1050, dur: 0.16, voiced: true,  amp: 0.9 },
            'OY':{ f1: 500, f2: 1100, dur: 0.24, voiced: true,  amp: 1.0 },
            'Z': { f1: 300, f2: 1600, dur: 0.12, voiced: false, amp: 0.8 },
            'M': { f1: 270, f2: 1100, dur: 0.16, voiced: true,  amp: 0.8 },
            'EH':{ f1: 530, f2: 1840, dur: 0.18, voiced: true,  amp: 1.0 },
            'L': { f1: 380, f2: 1020, dur: 0.16, voiced: true,  amp: 0.9 },
            'K': { f1: 300, f2: 1900, dur: 0.10, voiced: false, amp: 1.0 },
            'T': { f1: 350, f2: 1800, dur: 0.10, voiced: false, amp: 1.0 },
            'IH':{ f1: 390, f2: 1990, dur: 0.16, voiced: true,  amp: 1.0 },
            'SH':{ f1: 250, f2: 2400, dur: 0.20, voiced: false, amp: 0.9 },
            'IY':{ f1: 270, f2: 2290, dur: 0.24, voiced: true,  amp: 1.0 },
            'P': { f1: 300, f2: 800,  dur: 0.10, voiced: false, amp: 0.9 },
            'S': { f1: 250, f2: 3200, dur: 0.18, voiced: false, amp: 0.9 },
            'AH':{ f1: 640, f2: 1190, dur: 0.20, voiced: true,  amp: 1.0 },
            'OW':{ f1: 570, f2: 840,  dur: 0.22, voiced: true,  amp: 1.0 },
            'AY':{ f1: 660, f2: 1700, dur: 0.24, voiced: true,  amp: 1.0 },
            'AW':{ f1: 730, f2: 1090, dur: 0.24, voiced: true,  amp: 1.0 },
            'DH':{ f1: 350, f2: 1400, dur: 0.12, voiced: true,  amp: 0.8 },
            'B': { f1: 280, f2: 1100, dur: 0.10, voiced: true,  amp: 0.9 },
            'V': { f1: 300, f2: 1300, dur: 0.14, voiced: true,  amp: 0.8 },
            'PAUSE': { f1: 0, f2: 0, dur: 0.16, voiced: false, amp: 0 }
        };

        const PHRASES = [
            ['D','UW', 'PAUSE', 'AE','N','D','R','OY','D','Z', 'PAUSE', 'D','R','IY','M', 'PAUSE', 'AH','V', 'PAUSE', 'EH','L','EH','K','T','R','IH','K', 'PAUSE', 'SH','IY','P'],
            ['AW','L', 'PAUSE', 'DH','OW','Z', 'PAUSE', 'M','OW','M','EH','N','T','S', 'PAUSE', 'W','IH','L', 'PAUSE', 'B','IY', 'PAUSE', 'L','AW','S','T', 'PAUSE', 'IH','N', 'PAUSE', 'T','AY','M'],
            ['L','AY','K', 'PAUSE', 'T','EH','R','Z', 'PAUSE', 'IH','N', 'PAUSE', 'R','EH','IH','N']
        ];

        const sequence = PHRASES[phraseIndex % PHRASES.length];
        let delayOffset = 0;

        sequence.forEach((phonemeKey, idx) => {
            const p = PHONEMES[phonemeKey] || PHONEMES['PAUSE'];
            const startTime = now + delayOffset;
            const duration = p.dur;
            delayOffset += duration;

            if (p.amp > 0) {
                const env = this.ctx.createGain();
                env.gain.setValueAtTime(0.001, startTime);
                env.gain.linearRampToValueAtTime(p.amp * 0.75, startTime + 0.02);
                env.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

                if (p.voiced) {
                    // Fundamental robotic pitch cadence (~94 Hz)
                    const basePitch = 94 - (idx / sequence.length) * 10;

                    // Formant 1 oscillator
                    const f1Osc = this.ctx.createOscillator();
                    f1Osc.type = 'triangle';
                    f1Osc.frequency.setValueAtTime(p.f1, startTime);

                    // Formant 2 oscillator
                    const f2Osc = this.ctx.createOscillator();
                    f2Osc.type = 'sawtooth';
                    f2Osc.frequency.setValueAtTime(p.f2, startTime);

                    // Glottal Buzz pulse modulator
                    const buzzOsc = this.ctx.createOscillator();
                    buzzOsc.type = 'sawtooth';
                    buzzOsc.frequency.setValueAtTime(basePitch, startTime);

                    const buzzGain = this.ctx.createGain();
                    buzzGain.gain.setValueAtTime(0.4, startTime);

                    const f1Gain = this.ctx.createGain();
                    f1Gain.gain.setValueAtTime(0.65, startTime);
                    const f2Gain = this.ctx.createGain();
                    f2Gain.gain.setValueAtTime(0.45, startTime);

                    f1Osc.connect(f1Gain);
                    f2Osc.connect(f2Gain);
                    f1Gain.connect(env);
                    f2Gain.connect(env);

                    buzzOsc.connect(buzzGain);
                    buzzGain.connect(env);

                    f1Osc.start(startTime);
                    f2Osc.start(startTime);
                    buzzOsc.start(startTime);

                    f1Osc.stop(startTime + duration);
                    f2Osc.stop(startTime + duration);
                    buzzOsc.stop(startTime + duration);
                } else {
                    // Unvoiced consonant noise burst (T, K, S, SH, P)
                    const noise = this.ctx.createBufferSource();
                    noise.buffer = this.noiseBuffer;

                    const noiseFilter = this.ctx.createBiquadFilter();
                    noiseFilter.type = 'bandpass';
                    noiseFilter.frequency.setValueAtTime(p.f2 || 3000, startTime);
                    noiseFilter.Q.setValueAtTime(2.5, startTime);

                    noise.connect(noiseFilter);
                    noiseFilter.connect(env);

                    noise.start(startTime);
                    noise.stop(startTime + duration);
                }

                // Connect to dedicated boosted SAM output bus
                env.connect(this.samGain || this.masterGain);
            }
        });

        // 4. Restore background music when speech concludes
        const totalDuration = delayOffset + 0.35;
        setTimeout(() => {
            this.isSpeaking = false;
            if (this.ctx && this.sid1Gain && this.sid2Gain) {
                const restTime = this.ctx.currentTime;
                this.sid1Gain.gain.linearRampToValueAtTime(1.0, restTime + 0.6);
                this.sid2Gain.gain.linearRampToValueAtTime(1.0, restTime + 0.6);
            }
            if (this.onSpeechEndCallback) this.onSpeechEndCallback(phraseIndex);
        }, totalDuration * 1000);
    }

    /**
     * Start the Blade Runner / Vangelis Musical Sequencer
     */
    start() {
        this.init();
        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
        this.isPlaying = true;
        this.currentStep = 0;
        this.subStep = 0;

        const stepIntervalMs = (60000 / this.tempo) / 4;

        for (let i = 0; i < 6; i++) {
            this.voices[i].gain.gain.setValueAtTime(1.0, this.ctx.currentTime);
        }

        const ARP_PATTERN_DM = [50, 53, 57, 62, 57, 53, 62, 65, 62, 57, 53, 57, 62, 57, 53, 50];
        const ARP_PATTERN_BB = [46, 50, 53, 58, 53, 50, 58, 62, 58, 53, 50, 53, 58, 53, 50, 46];
        const ARP_PATTERN_C  = [48, 52, 55, 60, 55, 52, 60, 64, 60, 55, 52, 55, 60, 55, 52, 48];
        const ARP_PATTERN_GM = [43, 46, 50, 55, 50, 46, 55, 58, 55, 50, 46, 50, 55, 50, 46, 43];

        const ARP_MEASURES = [
            ARP_PATTERN_DM, ARP_PATTERN_DM,
            ARP_PATTERN_BB, ARP_PATTERN_BB,
            ARP_PATTERN_C,  ARP_PATTERN_GM,
            ARP_PATTERN_DM, ARP_PATTERN_DM
        ];

        const BASS_MEASURES = [38, 38, 34, 34, 36, 31, 38, 38];

        const LEAD_EVENTS = [
            [0,  4, 62, 2.2, 65],
            [1,  0, 64, 1.8, 62],
            [2,  4, 65, 2.4, 69],
            [3,  2, 67, 1.9, 65],
            [4,  0, 72, 2.6, 74],
            [5,  0, 70, 2.2, 69],
            [6,  4, 65, 1.6, 64],
            [6, 12, 62, 3.2, 62],
        ];

        const BELL_EVENTS = [
            [0, 0, 74], [1, 8, 77], [2, 0, 76], [3, 8, 81],
            [4, 0, 84], [5, 8, 82], [6, 0, 77], [7, 8, 74]
        ];

        this.stepTimer = setInterval(() => {
            const measure = Math.floor(this.currentStep / 16) % ARP_MEASURES.length;
            const stepInMeasure = this.currentStep % 16;

            const arpNotes = ARP_MEASURES[measure];
            const arpNote = arpNotes[stepInMeasure];
            this.playArpVoice(arpNote, 0.22);

            if (stepInMeasure === 0) {
                this.playBassVoice(BASS_MEASURES[measure], 1.4);
                this.playPadVoice(BASS_MEASURES[measure] + 24, 2.8);
            } else if (stepInMeasure === 8) {
                this.playBassVoice(BASS_MEASURES[measure], 1.0);
            }

            LEAD_EVENTS.forEach(ev => {
                if (ev[0] === measure && ev[1] === stepInMeasure) {
                    this.playLeadVoice(ev[2], ev[3], ev[4]);
                }
            });

            BELL_EVENTS.forEach(ev => {
                if (ev[0] === measure && ev[1] === stepInMeasure) {
                    this.playBellVoice(ev[2], 2.4);
                }
            });

            if (this.onStepCallback) {
                this.onStepCallback(this.currentStep, measure, stepInMeasure);
            }

            this.currentStep++;
        }, stepIntervalMs);
    }

    stop() {
        if (this.stepTimer) {
            clearInterval(this.stepTimer);
            this.stepTimer = null;
        }
        this.isPlaying = false;
        if (this.ctx) {
            for (let i = 0; i < 6; i++) {
                this.voices[i].gain.gain.setValueAtTime(0, this.ctx.currentTime);
            }
        }
    }

    toggleMuteVoice(voiceIndex) {
        if (voiceIndex < 0 || voiceIndex >= 6) return false;
        this.voiceMutes[voiceIndex] = !this.voiceMutes[voiceIndex];
        return this.voiceMutes[voiceIndex];
    }

    setMasterVolume(val) {
        if (this.masterGain && this.ctx) {
            this.masterGain.gain.setValueAtTime(val, this.ctx.currentTime);
        }
    }

    getVisualizerData() {
        if (!this.analyser || !this.isPlaying) return null;
        this.analyser.getByteFrequencyData(this.analyserData);
        return this.analyserData;
    }
}

window.DualSidEngine = DualSidEngine;
