(function (global) {
  'use strict';

  const C64 = (global.C64Demo = global.C64Demo || {});

  const NOTE_NAMES = ['C-', 'C#', 'D-', 'D#', 'E-', 'F-', 'F#', 'G-', 'G#', 'A-', 'A#', 'B-'];
  function formatMidi(m) {
    if (!m || m < 12) return '---';
    const oct = Math.floor(m / 12) - 1;
    return NOTE_NAMES[m % 12] + oct;
  }

  function formatWave(w) {
    if (!w) return '----';
    let s = '';
    if (w & 1) s += 'T';
    if (w & 2) s += 'S';
    if (w & 4) s += 'P';
    if (w & 8) s += 'N';
    if (w & 16) s += 'R';
    if (w & 32) s += 'Y';
    return s || '----';
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0');
  }

  function main() {
    const canvas = document.getElementById('vic-canvas');
    const stage = document.getElementById('stage');
    const powerOverlay = document.getElementById('power-overlay');
    const powerLed = document.getElementById('power-led');
    const btnStart = document.getElementById('btn-start');
    const btnPlay = document.getElementById('btn-play');
    const btnRestart = document.getElementById('btn-restart');
    const btnSid = document.getElementById('btn-sid');
    const btnCrt = document.getElementById('btn-crt');
    const btnMute = document.getElementById('btn-mute');
    const btnFs = document.getElementById('btn-fs');
    const volSlider = document.getElementById('vol-slider');
    const hudTime = document.getElementById('hud-time');
    const partButtons = Array.from(document.querySelectorAll('.part-btn'));
    const sidMonitor = document.getElementById('sid-monitor');
    const sidPos = document.getElementById('sid-pos');
    const sidFltMode = document.getElementById('sid-flt-mode');
    const sidFltCut = document.getElementById('sid-flt-cut');
    const sidFltRes = document.getElementById('sid-flt-res');
    const sidDigiState = document.getElementById('sid-digi-state');
    const sidScopeCanvas = document.getElementById('sid-scope');
    const sidScopeCtx = sidScopeCanvas.getContext('2d');

    const voiceEls = [1, 2, 3].map((idx) => {
      const root = document.getElementById('sid-v' + idx);
      return {
        note: root.querySelector('.v-note'),
        wave: root.querySelector('.v-wave'),
        fill: root.querySelector('.v-bar-fill'),
        pw: root.querySelector('.v-pw'),
        flt: root.querySelector('.v-flt')
      };
    });

    const vic = new C64.VICII(canvas);
    const scenes = new C64.DemoScenes();
    const song = C64.buildSoundtrack();
    const sid = new C64.SIDEngine();

    // Compute exact pattern start times (in seconds) for rock-solid A/V sync
    const patStartSec = [];
    let accSec = 0;
    for (let i = 0; i < song.order.length; i++) {
      patStartSec.push(accSec);
      const p = song.patterns[song.order[i]];
      accSec += (p.rows * (p.speed || song.ticksPerRow)) / 50;
    }
    const totalDurSec = accSec;

    let started = false;
    let playing = false;
    let activePart = 0;
    let lastRaf = 0;
    let visualTime = 0;
    let hudHidden = false;
    let sidVisible = false;

    // Draw idle classic C64 blue screen before power-on
    function drawIdleScreen() {
      vic.fillBorder(14);
      vic.clearScreen(6);
      C64.drawText(vic, '    **** COMMODORE 64 BASIC V2 ****', 0, 8, 14);
      C64.drawText(vic, ' 64K RAM SYSTEM  38911 BASIC BYTES FREE', 0, 24, 14);
      C64.drawText(vic, 'READY.', 0, 48, 14);
      vic.present();
    }
    drawIdleScreen();

    function getPartForPat(patIdx) {
      for (let i = 0; i < song.parts.length; i++) {
        const pt = song.parts[i];
        if (patIdx >= pt.startPat && patIdx < pt.endPat) return pt.id;
      }
      return 0;
    }

    function updatePartButtons(partId) {
      if (partId === activePart && started) return;
      activePart = partId;
      partButtons.forEach((btn) => {
        const isCurrent = Number(btn.dataset.part) === partId;
        btn.classList.toggle('active', isCurrent);
        btn.setAttribute('aria-selected', isCurrent ? 'true' : 'false');
      });
    }

    function renderSIDMonitor(telem) {
      if (!sidVisible) return;
      sidPos.textContent =
        'PAT ' + String(telem.patIdx).padStart(2, '0') +
        ' : ROW ' + String(telem.rowIdx).padStart(2, '0');

      sidFltMode.textContent = telem.flt.mode;
      const cutHex = Math.min(0x7FF, Math.max(0, Math.round((telem.flt.cut / 4200) * 0x7FF)));
      sidFltCut.textContent = '$' + cutHex.toString(16).toUpperCase().padStart(3, '0');
      sidFltRes.textContent = '$' + Math.round(telem.flt.res * 15).toString(16).toUpperCase();
      sidDigiState.textContent = telem.digi ? telem.digi.toUpperCase() : 'IDLE';
      sidDigiState.style.color = telem.digi ? '#edf171' : '#7b7b7b';

      for (let i = 0; i < 3; i++) {
        const v = telem.voices[i];
        const el = voiceEls[i];
        if (!v || !el) continue;
        el.note.textContent = v.env > 0.02 ? formatMidi(v.note) : '---';
        el.wave.textContent = formatWave(v.wave);
        el.fill.style.width = Math.round(Math.min(1, v.env) * 100) + '%';
        const pwHex = Math.round(v.pw * 0xFFF);
        el.pw.textContent = 'PW $' + pwHex.toString(16).toUpperCase().padStart(3, '0');
        el.flt.textContent = v.flt ? 'FLT' : 'DRY';
        el.flt.style.color = v.flt ? '#75cec8' : '#7b7b7b';
      }

      // Draw crisp phosphor oscilloscope
      const ctx = sidScopeCtx;
      const sw = sidScopeCanvas.width;
      const sh = sidScopeCanvas.height;
      ctx.fillStyle = '#04070e';
      ctx.fillRect(0, 0, sw, sh);
      ctx.strokeStyle = 'rgba(117, 206, 200, 0.16)';
      ctx.beginPath();
      ctx.moveTo(0, sh / 2);
      ctx.lineTo(sw, sh / 2);
      ctx.stroke();

      const scope = telem.scope;
      if (scope && scope.length) {
        ctx.strokeStyle = telem.digi ? '#edf171' : '#75cec8';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let i = 0; i < scope.length; i++) {
          const x = (i / (scope.length - 1)) * sw;
          const y = sh * 0.5 - scope[i] * (sh * 0.44);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }

    sid.onTelemetry = (telem) => {
      // Smoothly lock visualTime to authoritative 50Hz PAL audio ticks
      const audioTime = telem.totalTicks / 50;
      if (Math.abs(audioTime - visualTime) > 0.12) {
        visualTime = audioTime;
      } else {
        visualTime += (audioTime - visualTime) * 0.35;
      }
      renderSIDMonitor(telem);
    };

    function loop(now) {
      requestAnimationFrame(loop);
      if (!started) return;

      const dt = lastRaf ? Math.min(0.05, (now - lastRaf) / 1000) : 0;
      lastRaf = now;

      if (playing) {
        visualTime += dt;
        if (visualTime >= totalDurSec) visualTime -= totalDurSec;
      }

      const telem = sid.lastTelemetry;
      const patIdx = telem.patIdx || 0;
      const partId = getPartForPat(patIdx);
      const partDef = song.parts[partId];
      const partStart = patStartSec[partDef.startPat] || 0;
      const partTime = Math.max(0, visualTime - partStart);

      updatePartButtons(partId);
      hudTime.textContent = formatTime(visualTime) + ' / ' + formatTime(totalDurSec);

      scenes.render(vic, {
        partId,
        partTime,
        globalTime: visualTime,
        patIdx,
        rowIdx: telem.rowIdx || 0,
        telem
      });
    }

    async function startDemo() {
      if (started) return;
      btnStart.disabled = true;
      btnStart.textContent = 'INITIALIZING SID 6581...';

      try {
        // Build all 4-bit C64 digi speech buffers & init SID engine (Worklet or file:// fallback)
        const digis = C64.VoiceSynth.buildAllDigis();
        await sid.init(song, digis);
        sid.seekPattern(0);
        await sid.play();

        started = true;
        playing = true;
        visualTime = 0;
        lastRaf = performance.now();

        powerOverlay.classList.add('hidden');
        powerLed.classList.add('on');
        btnPlay.textContent = 'PAUSE';
        updatePartButtons(0);
      } catch (err) {
        console.error('SID 6581 init failed:', err);
        btnStart.disabled = false;
        btnStart.textContent = 'RETRY // SYS 2064';
      }
    }

    async function togglePlay() {
      if (!started) {
        await startDemo();
        return;
      }
      playing = !playing;
      if (playing) {
        await sid.play();
        btnPlay.textContent = 'PAUSE';
      } else {
        sid.pause();
        btnPlay.textContent = 'PLAY';
      }
    }

    function jumpToPart(partIdx) {
      if (!started) return;
      const part = song.parts[partIdx];
      if (!part) return;
      sid.seekPattern(part.startPat);
      visualTime = patStartSec[part.startPat] || 0;
      sid.lastTelemetry.patIdx = part.startPat;
      sid.lastTelemetry.rowIdx = 0;
      sid.lastTelemetry.totalTicks = Math.round(visualTime * 50);
      updatePartButtons(partIdx);
      if (!playing) {
        playing = true;
        sid.play();
        btnPlay.textContent = 'PAUSE';
      }
    }

    function toggleSIDMonitor() {
      sidVisible = !sidVisible;
      sidMonitor.classList.toggle('hidden', !sidVisible);
      btnSid.classList.toggle('active', sidVisible);
    }

    function toggleCRT() {
      const enabled = document.body.classList.toggle('crt-enabled');
      btnCrt.classList.toggle('active', enabled);
    }

    function toggleMute() {
      const next = !sid.muted;
      sid.setMuted(next);
      btnMute.textContent = next ? 'MUTED' : 'VOL';
      btnMute.classList.toggle('active', next);
    }

    function toggleHUD() {
      hudHidden = !hudHidden;
      stage.classList.toggle('hud-hidden', hudHidden);
    }

    function toggleFullscreen() {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
    }

    // UI Event Listeners
    btnStart.addEventListener('click', startDemo);
    btnPlay.addEventListener('click', togglePlay);
    btnRestart.addEventListener('click', () => jumpToPart(0));
    btnSid.addEventListener('click', toggleSIDMonitor);
    btnCrt.addEventListener('click', toggleCRT);
    btnMute.addEventListener('click', toggleMute);
    btnFs.addEventListener('click', toggleFullscreen);

    volSlider.addEventListener('input', () => {
      const v = Number(volSlider.value) / 100;
      sid.setVolume(v);
      if (sid.muted && v > 0) toggleMute();
    });

    partButtons.forEach((btn) => {
      btn.addEventListener('click', () => jumpToPart(Number(btn.dataset.part)));
    });

    // Keyboard shortcuts
    global.addEventListener('keydown', (e) => {
      if (e.target && e.target.tagName === 'INPUT') return;
      const k = e.key.toLowerCase();
      if (k === ' ' || (k === 'enter' && !started)) {
        e.preventDefault();
        togglePlay();
      } else if (k >= '1' && k <= '6') {
        jumpToPart(Number(k) - 1);
      } else if (k === 'r') {
        jumpToPart(0);
      } else if (k === 's') {
        toggleSIDMonitor();
      } else if (k === 'c') {
        toggleCRT();
      } else if (k === 'm') {
        toggleMute();
      } else if (k === 'h') {
        toggleHUD();
      } else if (k === 'f') {
        toggleFullscreen();
      }
    });

    requestAnimationFrame(loop);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', main);
  } else {
    main();
  }
})(window);
