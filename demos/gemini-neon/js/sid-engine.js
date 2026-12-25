(function (global) {
  'use strict';

  const C64 = (global.C64Demo = global.C64Demo || {});

  // Core MOS 6581 SID DSP + 50Hz PAL CIA Sequencer.
  // Defined as source string so it runs identically inside AudioWorklet (HTTP/HTTPS)
  // AND on the main audio callback via ScriptProcessorNode fallback (Chrome file://).
  const CORE_CODE = `
    const WAVE_TRI = 1;
    const WAVE_SAW = 2;
    const WAVE_PUL = 4;
    const WAVE_NOI = 8;
    const FLAG_RING = 16;
    const FLAG_SYNC = 32;

    function midiToHz(n) {
      return 440 * Math.pow(2, (n - 69) / 12);
    }

    function createVoice() {
      return {
        phase: 0,
        prevPhase: 0,
        freq: 220,
        baseNote: 60,
        curNote: 60,
        targetNote: 60,
        wave: WAVE_PUL,
        pw: 0.5,
        pwPhase: 0,
        gate: false,
        envState: 0, // 0=idle, 1=attack, 2=decay, 3=sustain, 4=release
        env: 0,
        attackRate: 0.002,
        decayRate: 0.0005,
        sustain: 0.7,
        releaseRate: 0.0004,
        lfsr: 0x7FFFF8,
        noiseOut: 0,
        noiseAccum: 0,
        inst: null,
        tickAge: 0,
        arpIdx: 0,
        arpNotes: null,
        glide: 0,
        vibDepth: 0,
        vibSpeed: 0.25,
        vibDelay: 12,
        pwSpeed: 0,
        pwDepth: 0,
        pwCenter: 0.5,
        vol: 1.0,
        filterRoute: false,
        syncWrapped: false
      };
    }

    class SID6581Core {
      constructor(sr, emitTelemetry) {
        this.sr = sr;
        this.emitTelemetry = emitTelemetry;
        this.samplesPerPalTick = this.sr / 50;
        this.palAccum = 0;

        this.voices = [createVoice(), createVoice(), createVoice()];
        this.playing = false;
        this.song = null;
        this.digis = {};

        this.patIdx = 0;
        this.rowIdx = 0;
        this.rowTick = 0;
        this.totalTicks = 0;
        this.ticksPerRow = 6;

        // MOS 6581 Multimode Resonant Filter (Cytomic ZDF SVF)
        this.fltCutoff = 1400;
        this.fltTarget = 1400;
        this.fltSlew = 0.05;
        this.fltRes = 0.55;
        this.fltMode = 'LP';
        this.fltLfoPhase = 0;
        this.fltLfoSpeed = 0.03;
        this.fltLfoDepth = 0;
        this.fltEnv = 0;
        this.ic1eq = 0;
        this.ic2eq = 0;
        this.dcX = 0;
        this.dcY = 0;

        // $D418 4-bit Digi playback
        this.digiActive = null;
        this.digiPos = 0;
        this.digiStep = 0;
        this.digiName = '';

        // Telemetry & Scope buffer
        this.scope = new Float32Array(64);
        this.scopeIdx = 0;
        this.scopeDiv = 0;
        this.telemTick = 0;
        this.beatPulse = 0;
        this.kickPulse = 0;
      }

      handleMessage(msg) {
        if (!msg || !msg.type) return;
        if (msg.type === 'loadSong') {
          this.song = msg.song;
          this.ticksPerRow = (msg.song && msg.song.ticksPerRow) || 6;
        } else if (msg.type === 'loadDigis') {
          this.digis = msg.digis || {};
        } else if (msg.type === 'play') {
          this.playing = true;
        } else if (msg.type === 'pause') {
          this.playing = false;
        } else if (msg.type === 'seek') {
          this.seekPattern(msg.patIdx | 0);
        } else if (msg.type === 'triggerDigi') {
          this.startDigi(msg.name);
        }
      }

      startDigi(name) {
        const d = this.digis[name];
        if (!d || !d.samples) return;
        this.digiActive = d.samples;
        this.digiPos = 0;
        this.digiStep = (d.rate || 8000) / this.sr;
        this.digiName = name;
      }

      seekPattern(targetPat) {
        if (!this.song) return;
        const len = this.song.order.length;
        this.patIdx = ((targetPat % len) + len) % len;
        this.rowIdx = 0;
        this.rowTick = 0;
        this.palAccum = 0;
        this.digiActive = null;
        this.digiName = '';
        let t = 0;
        for (let i = 0; i < this.patIdx; i++) {
          const p = this.song.patterns[this.song.order[i]];
          t += (p ? p.rows : 32) * (p && p.speed ? p.speed : this.song.ticksPerRow);
        }
        this.totalTicks = t;
        for (let i = 0; i < 3; i++) {
          const v = this.voices[i];
          v.gate = false;
          v.envState = 0;
          v.env = 0;
          v.inst = null;
          v.arpNotes = null;
        }
        const pat = this.song.patterns[this.song.order[this.patIdx]];
        if (pat && pat.flt) {
          this.fltCutoff = pat.flt.cut || 1400;
          this.fltTarget = this.fltCutoff;
          this.fltRes = pat.flt.res !== undefined ? pat.flt.res : 0.55;
          this.fltMode = pat.flt.mode || 'LP';
        }
      }

      triggerVoice(vi, ev) {
        const v = this.voices[vi];
        const insts = this.song.instruments;

        if (ev.off) {
          v.gate = false;
          if (v.envState !== 0) v.envState = 4;
          return;
        }

        const inst = (ev.inst && insts[ev.inst]) || v.inst || insts.brass;
        v.inst = inst;

        if (ev.note !== undefined && ev.note !== null) {
          const isGlide = inst.glide > 0 && v.gate && ev.legato;
          v.targetNote = ev.note;
          v.baseNote = ev.note;
          if (!isGlide) {
            v.curNote = ev.note;
          }
          v.glide = ev.glide !== undefined ? ev.glide : (inst.glide || 0);
        }

        v.wave = inst.wave;
        v.pwCenter = inst.pw !== undefined ? inst.pw : 0.5;
        v.pwDepth = inst.pwDepth || 0;
        v.pwSpeed = inst.pwSpeed || 0;
        if (!ev.legato) {
          v.pw = v.pwCenter;
          v.pwPhase = 0;
          v.tickAge = 0;
          v.arpIdx = 0;
        }
        v.arpNotes = ev.arp || inst.arp || null;
        v.vibDepth = inst.vibDepth || 0;
        v.vibSpeed = inst.vibSpeed || 0.28;
        v.vibDelay = inst.vibDelay !== undefined ? inst.vibDelay : 10;
        v.vol = (ev.vol !== undefined ? ev.vol : (inst.vol !== undefined ? inst.vol : 0.85));
        v.filterRoute = ev.flt !== undefined ? !!ev.flt : !!inst.flt;

        const sr = this.sr;
        v.attackRate  = 1 / Math.max(8, (inst.a || 0.008) * sr);
        v.decayRate   = 1 / Math.max(16, (inst.d || 0.22) * sr);
        v.sustain     = inst.s !== undefined ? inst.s : 0.65;
        v.releaseRate = 1 / Math.max(24, (inst.r || 0.25) * sr);

        if (!ev.legato) {
          v.gate = true;
          v.envState = 1;
          if (inst.drum === 'kick' || inst.drum === 'boom') {
            this.kickPulse = 1.0;
          }
          if (inst.fltPunch) {
            this.fltEnv = Math.max(this.fltEnv, inst.fltPunch);
          }
        }
      }

      stepPalTick() {
        if (!this.song) return;
        const order = this.song.order;
        const patKey = order[this.patIdx];
        const pat = this.song.patterns[patKey];
        if (!pat) return;

        const speed = pat.speed || this.ticksPerRow;

        if (this.rowTick === 0) {
          if (this.rowIdx === 0 && pat.flt) {
            this.fltTarget = pat.flt.cut || 1400;
            this.fltSlew = pat.flt.slew || 0.04;
            this.fltRes = pat.flt.res !== undefined ? pat.flt.res : 0.55;
            this.fltMode = pat.flt.mode || 'LP';
            this.fltLfoSpeed = pat.flt.lfoSpeed || 0.025;
            this.fltLfoDepth = pat.flt.lfoDepth || 0;
          }

          if (pat.fltEvents && pat.fltEvents[this.rowIdx]) {
            const fe = pat.fltEvents[this.rowIdx];
            if (fe.cut !== undefined) this.fltTarget = fe.cut;
            if (fe.slew !== undefined) this.fltSlew = fe.slew;
            if (fe.res !== undefined) this.fltRes = fe.res;
            if (fe.mode) this.fltMode = fe.mode;
          }

          if (pat.digiEvents && pat.digiEvents[this.rowIdx]) {
            this.startDigi(pat.digiEvents[this.rowIdx]);
          }

          if ((this.rowIdx & 3) === 0) {
            this.beatPulse = 1.0;
          }

          for (let vi = 0; vi < 3; vi++) {
            const track = pat.tracks[vi];
            if (track && track[this.rowIdx]) {
              this.triggerVoice(vi, track[this.rowIdx]);
            }
          }
        }

        for (let vi = 0; vi < 3; vi++) {
          const v = this.voices[vi];
          const inst = v.inst;
          if (!inst) continue;

          if (inst.drum === 'kick') {
            if (v.tickAge === 0) { v.wave = WAVE_NOI; v.freq = 3600; }
            else if (v.tickAge === 1) { v.wave = WAVE_TRI | WAVE_PUL; v.pw = 0.5; v.freq = 195; }
            else if (v.tickAge === 2) { v.wave = WAVE_TRI; v.freq = 118; }
            else if (v.tickAge === 3) { v.freq = 76; }
            else if (v.tickAge === 4) { v.freq = 56; }
            else if (v.tickAge === 5) { v.freq = 46; }
            else if (v.tickAge === 7) { v.gate = false; v.envState = 4; }
          } else if (inst.drum === 'boom') {
            if (v.tickAge === 0) { v.wave = WAVE_NOI; v.freq = 1400; }
            else if (v.tickAge === 1) { v.wave = WAVE_TRI | WAVE_SAW; v.freq = 132; }
            else if (v.tickAge < 14) { v.freq = 44 + (14 - v.tickAge) * 5.8; }
            else if (v.tickAge === 22) { v.gate = false; v.envState = 4; }
          } else if (inst.drum === 'snare') {
            if (v.tickAge === 0) { v.wave = WAVE_TRI | WAVE_NOI; v.freq = 235; }
            else if (v.tickAge === 1) { v.wave = WAVE_NOI | WAVE_PUL; v.pw = 0.42; v.freq = 5800; }
            else if (v.tickAge === 2) { v.wave = WAVE_NOI; v.freq = 4600; }
            else if (v.tickAge === 4) { v.freq = 3400; }
            else if (v.tickAge === 6) { v.freq = 2500; }
            else if (v.tickAge === 8) { v.gate = false; v.envState = 4; }
          } else if (inst.drum === 'hat') {
            v.wave = WAVE_NOI;
            v.freq = 11500;
            if (v.tickAge === 3) { v.gate = false; v.envState = 4; }
          } else if (inst.drum === 'rain') {
            v.wave = WAVE_NOI;
            v.freq = 3200 + ((v.tickAge * 373) % 2400);
          } else {
            if (v.glide > 0 && Math.abs(v.targetNote - v.curNote) > 0.005) {
              v.curNote += (v.targetNote - v.curNote) * v.glide;
            } else {
              v.curNote = v.targetNote;
            }

            let note = v.curNote;
            if (v.arpNotes && v.arpNotes.length > 0) {
              const stepDiv = inst.arpDiv || 2;
              const idx = Math.floor(v.tickAge / stepDiv) % v.arpNotes.length;
              note += v.arpNotes[idx];
            }

            if (v.vibDepth > 0 && v.tickAge > v.vibDelay) {
              const ramp = Math.min(1, (v.tickAge - v.vibDelay) / 14);
              note += Math.sin((v.tickAge - v.vibDelay) * v.vibSpeed) * v.vibDepth * ramp;
            }

            v.freq = midiToHz(note);

            if (v.pwDepth > 0) {
              v.pwPhase += v.pwSpeed;
              v.pw = Math.max(0.08, Math.min(0.92, v.pwCenter + Math.sin(v.pwPhase) * v.pwDepth));
            }

            if (inst.ring) v.wave |= FLAG_RING;
            if (inst.sync) v.wave |= FLAG_SYNC;
          }

          v.tickAge++;
        }

        this.fltCutoff += (this.fltTarget - this.fltCutoff) * this.fltSlew;
        this.fltLfoPhase += this.fltLfoSpeed;
        this.fltEnv *= 0.86;
        this.beatPulse *= 0.82;
        this.kickPulse *= 0.78;

        this.totalTicks++;
        this.rowTick++;
        if (this.rowTick >= speed) {
          this.rowTick = 0;
          this.rowIdx++;
          if (this.rowIdx >= pat.rows) {
            this.rowIdx = 0;
            this.patIdx++;
            if (this.patIdx >= order.length) {
              this.patIdx = 0;
              this.totalTicks = 0;
            }
          }
        }

        this.telemTick++;
        if (this.telemTick >= 2) {
          this.telemTick = 0;
          this.emitTelemetry({
            type: 'telemetry',
            patIdx: this.patIdx,
            rowIdx: this.rowIdx,
            totalTicks: this.totalTicks,
            beat: this.beatPulse,
            kick: this.kickPulse,
            flt: {
              cut: Math.round(this.fltCutoff + this.fltEnv),
              res: this.fltRes,
              mode: this.fltMode
            },
            digi: this.digiActive ? this.digiName : '',
            voices: this.voices.map((v) => ({
              note: Math.round(v.curNote),
              freq: v.freq,
              wave: v.wave,
              pw: v.pw,
              env: v.env,
              gate: v.gate,
              flt: v.filterRoute
            })),
            scope: this.scope.slice()
          });
        }
      }

      stepVoiceSample(vi) {
        const v = this.voices[vi];
        const mod = this.voices[(vi + 2) % 3];

        v.prevPhase = v.phase;
        v.phase += v.freq / this.sr;
        v.syncWrapped = false;
        if (v.phase >= 1) {
          v.phase -= Math.floor(v.phase);
          v.syncWrapped = true;
        }

        if ((v.wave & FLAG_SYNC) && mod.syncWrapped) {
          v.phase = 0;
        }

        if (v.wave & WAVE_NOI) {
          v.noiseAccum += (v.freq * 16) / this.sr;
          while (v.noiseAccum >= 1) {
            v.noiseAccum -= 1;
            const b22 = (v.lfsr >> 22) & 1;
            const b17 = (v.lfsr >> 17) & 1;
            v.lfsr = ((v.lfsr << 1) | (b22 ^ b17)) & 0x7FFFFF;
            v.noiseOut = (((v.lfsr >> 15) & 0xFF) / 127.5) - 1;
          }
        }

        if (v.envState === 1) {
          v.env += v.attackRate;
          if (v.env >= 1) { v.env = 1; v.envState = 2; }
        } else if (v.envState === 2) {
          v.env -= (v.env - v.sustain) * (v.decayRate * 2.0) + (v.decayRate * 0.12);
          if (v.env <= v.sustain) { v.env = v.sustain; v.envState = 3; }
        } else if (v.envState === 4) {
          v.env -= v.env * (v.releaseRate * 2.2) + (v.releaseRate * 0.10);
          if (v.env <= 0.0005) { v.env = 0; v.envState = 0; }
        }

        if (v.env <= 0.0005) return 0;

        let sig = 0;
        let count = 0;
        const p = v.phase;

        if (v.wave & WAVE_TRI) {
          let tri = p < 0.5 ? (p * 4 - 1) : (3 - p * 4);
          if (v.wave & FLAG_RING) {
            tri *= (mod.phase < 0.5 ? 1 : -1);
          }
          sig += tri;
          count++;
        }
        if (v.wave & WAVE_SAW) {
          sig += (p * 2 - 1);
          count++;
        }
        if (v.wave & WAVE_PUL) {
          sig += (p < v.pw ? 0.92 : -0.92);
          count++;
        }
        if (v.wave & WAVE_NOI) {
          sig += v.noiseOut;
          count++;
        }

        if (count > 1) sig *= (0.72 / Math.sqrt(count));
        return sig * v.env * v.vol;
      }

      renderBlock(outL, outR) {
        if (!this.playing || !this.song) {
          outL.fill(0);
          if (outR) outR.fill(0);
          return;
        }

        const n = outL.length;
        const sr = this.sr;

        for (let i = 0; i < n; i++) {
          this.palAccum += 1;
          if (this.palAccum >= this.samplesPerPalTick) {
            this.palAccum -= this.samplesPerPalTick;
            this.stepPalTick();
          }

          let fltIn = 0;
          let dryIn = 0;
          for (let vi = 0; vi < 3; vi++) {
            const s = this.stepVoiceSample(vi);
            if (this.voices[vi].filterRoute) fltIn += s;
            else dryIn += s;
          }

          const lfoMod = Math.sin(this.fltLfoPhase) * this.fltLfoDepth;
          let fc = this.fltCutoff + lfoMod + this.fltEnv;
          if (fc < 70) fc = 70;
          if (fc > sr * 0.42) fc = sr * 0.42;

          const g = Math.tan(Math.PI * fc / sr);
          const k = 2 - 1.85 * Math.min(0.95, Math.max(0, this.fltRes));
          const a1 = 1 / (1 + g * (g + k));
          const a2 = g * a1;
          const a3 = g * a2;

          const driven = Math.tanh(fltIn * 1.12);
          const v3 = driven - this.ic2eq;
          const v1 = a1 * this.ic1eq + a2 * v3;
          const v2 = this.ic2eq + a2 * this.ic1eq + a3 * v3;
          this.ic1eq = 2 * v1 - this.ic1eq;
          this.ic2eq = 2 * v2 - this.ic2eq;

          let fltOut = v2;
          if (this.fltMode === 'BP') fltOut = v1;
          else if (this.fltMode === 'HP') fltOut = driven - k * v1 - v2;

          let digiSample = 0;
          let duck = 1.0;
          if (this.digiActive) {
            const idx = this.digiPos | 0;
            if (idx < this.digiActive.length) {
              digiSample = this.digiActive[idx] * 0.86;
              this.digiPos += this.digiStep;
              duck = 0.42;
            } else {
              this.digiActive = null;
              this.digiName = '';
            }
          }

          let mix = ((dryIn * 0.64 + fltOut * 0.50) * duck + digiSample) * 0.85;
          const dcOut = mix - this.dcX + 0.996 * this.dcY;
          this.dcX = mix;
          this.dcY = dcOut;

          const finalSample = Math.tanh(dcOut * 1.15) * 0.88;
          outL[i] = finalSample;
          if (outR) outR[i] = finalSample;

          this.scopeDiv++;
          if (this.scopeDiv >= 6) {
            this.scopeDiv = 0;
            this.scope[this.scopeIdx] = finalSample;
            this.scopeIdx = (this.scopeIdx + 1) & 63;
          }
        }
      }
    }
  `;

  const WORKLET_CODE = CORE_CODE + `
    class SID6581Processor extends AudioWorkletProcessor {
      constructor() {
        super();
        this.core = new SID6581Core(sampleRate, (data) => this.port.postMessage(data));
        this.port.onmessage = (e) => this.core.handleMessage(e.data);
      }
      process(inputs, outputs) {
        const outL = outputs[0][0];
        const outR = outputs[0][1];
        if (outL) this.core.renderBlock(outL, outR);
        return true;
      }
    }
    registerProcessor('sid-6581-processor', SID6581Processor);
  `;

  // Compile SID6581Core once for the file:// ScriptProcessorNode fallback
  const SID6581CoreClass = new Function(CORE_CODE + '\nreturn SID6581Core;')();

  class SIDEngine {
    constructor() {
      this.ctx = null;
      this.audioNode = null;
      this.fallbackCore = null;
      this.mode = 'none'; // 'worklet' or 'script'
      this.masterGain = null;
      this.initialized = false;
      this.muted = false;
      this.volume = 0.85;
      this.onTelemetry = null;
      this.lastTelemetry = {
        patIdx: 0,
        rowIdx: 0,
        totalTicks: 0,
        beat: 0,
        kick: 0,
        flt: { cut: 1400, res: 0.55, mode: 'LP' },
        digi: '',
        voices: [
          { note: 0, freq: 0, wave: 0, pw: 0.5, env: 0, gate: false, flt: false },
          { note: 0, freq: 0, wave: 0, pw: 0.5, env: 0, gate: false, flt: false },
          { note: 0, freq: 0, wave: 0, pw: 0.5, env: 0, gate: false, flt: false }
        ],
        scope: new Float32Array(64)
      };
    }

    createSubtleHallIR(ctx) {
      const len = Math.floor(ctx.sampleRate * 1.65);
      const buf = ctx.createBuffer(2, len, ctx.sampleRate);
      let seed = 0xC646581;
      for (let ch = 0; ch < 2; ch++) {
        const d = buf.getChannelData(ch);
        let lp = 0;
        for (let i = 0; i < len; i++) {
          seed = (seed * 1664525 + 1013904223) >>> 0;
          const white = ((seed >>> 16) / 32768) - 1;
          const decay = Math.pow(1 - i / len, 2.7);
          lp += (white - lp) * (ch === 0 ? 0.14 : 0.12);
          d[i] = lp * decay;
        }
      }
      return buf;
    }

    post(msg) {
      if (this.mode === 'worklet' && this.audioNode) {
        this.audioNode.port.postMessage(msg);
      } else if (this.fallbackCore) {
        this.fallbackCore.handleMessage(msg);
      }
    }

    async init(song, digis) {
      if (this.initialized) return;
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      this.ctx = new AudioCtx();

      const handleTelem = (data) => {
        if (data && data.type === 'telemetry') {
          this.lastTelemetry = data;
          if (this.onTelemetry) this.onTelemetry(data);
        }
      };

      // Try AudioWorklet first (Secure Contexts: http://localhost, https://).
      // Automatically fall back to ScriptProcessorNode on file:// in Chrome where audioWorklet is undefined.
      let workletReady = false;
      if (this.ctx.audioWorklet && typeof AudioWorkletNode === 'function') {
        try {
          const blob = new Blob([WORKLET_CODE], { type: 'application/javascript' });
          const url = URL.createObjectURL(blob);
          try {
            await this.ctx.audioWorklet.addModule(url);
          } finally {
            URL.revokeObjectURL(url);
          }
          const node = new AudioWorkletNode(this.ctx, 'sid-6581-processor', {
            numberOfInputs: 0,
            numberOfOutputs: 1,
            outputChannelCount: [2]
          });
          node.port.onmessage = (e) => handleTelem(e.data);
          this.audioNode = node;
          this.mode = 'worklet';
          workletReady = true;
        } catch (_err) {
          workletReady = false;
        }
      }

      if (!workletReady) {
        // Identical SID 6581 DSP core running via ScriptProcessorNode (works directly on file:// in Chrome!)
        const sp = this.ctx.createScriptProcessor(1024, 0, 2);
        const core = new SID6581CoreClass(this.ctx.sampleRate, handleTelem);
        sp.onaudioprocess = (e) => {
          const outL = e.outputBuffer.getChannelData(0);
          const outR = e.outputBuffer.getChannelData(1);
          core.renderBlock(outL, outR);
        };
        this.audioNode = sp;
        this.fallbackCore = core;
        this.mode = 'script';
      }

      // Master chain: Dry SID + Subtle Vangelis Noir Hall -> Limiter -> Master Gain
      const dryGain = this.ctx.createGain();
      dryGain.gain.value = 0.88;

      const convolver = this.ctx.createConvolver();
      convolver.buffer = this.createSubtleHallIR(this.ctx);

      const wetGain = this.ctx.createGain();
      wetGain.gain.value = 0.24;

      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -8;
      comp.knee.value = 10;
      comp.ratio.value = 4;
      comp.attack.value = 0.004;
      comp.release.value = 0.16;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;

      this.audioNode.connect(dryGain);
      this.audioNode.connect(convolver);
      convolver.connect(wetGain);
      dryGain.connect(comp);
      wetGain.connect(comp);
      comp.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.post({ type: 'loadSong', song });
      this.post({ type: 'loadDigis', digis });
      this.initialized = true;
    }

    async play() {
      if (!this.ctx) return;
      if (this.ctx.state === 'suspended') {
        await this.ctx.resume();
      }
      this.post({ type: 'play' });
    }

    pause() {
      this.post({ type: 'pause' });
    }

    seekPattern(patIdx) {
      this.post({ type: 'seek', patIdx });
    }

    triggerDigi(name) {
      this.post({ type: 'triggerDigi', name });
    }

    setVolume(v) {
      this.volume = Math.max(0, Math.min(1, v));
      if (this.masterGain && !this.muted) {
        this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.02);
      }
    }

    setMuted(m) {
      this.muted = !!m;
      if (this.masterGain) {
        this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.02);
      }
    }
  }

  C64.SIDEngine = SIDEngine;
})(window);
