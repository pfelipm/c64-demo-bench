/**
 * ELECTRIC SHEEP // 6510
 * Main Demo Loop, Demoscene HUD Controller, 4-Channel SID Oscilloscope & Keyboard Shortcuts.
 */
(function () {
  'use strict';

  const { PARTS, TOTAL_DURATION, VIC2, SIDEngine, SoundtrackDirector, SceneRenderer } = window.E64;
  const { PALETTE_HEX } = window.E64.CONST;

  document.addEventListener('DOMContentLoaded', () => {
    const screenCanvas = document.getElementById('vic-canvas');
    const monitorFrame = document.getElementById('monitor-frame');
    const bootOverlay = document.getElementById('power-overlay');
    const replayOverlay = document.getElementById('replay-overlay');
    const powerBtn = document.getElementById('btn-power-on');
    const replayBtn = document.getElementById('btn-replay');
    const powerLed = document.getElementById('power-led');

    const hud = document.getElementById('demo-hud');
    const hudShowPill = document.getElementById('btn-show-hud');
    const partButtonsContainer = document.getElementById('part-buttons');
    const progressFill = document.getElementById('timeline-fill');
    const progressTrack = document.getElementById('timeline-track');
    const timeReadout = document.getElementById('time-readout');
    const partTitleReadout = document.getElementById('part-title-readout');

    const btnPlayPause = document.getElementById('btn-play-pause');
    const btnChip = document.getElementById('btn-chip');
    const btnCrt = document.getElementById('btn-crt');
    const btnLoop = document.getElementById('btn-loop');
    const btnFullscreen = document.getElementById('btn-fullscreen');
    const btnHideHud = document.getElementById('btn-hide-hud');

    const scopeCanvas = document.getElementById('sid-scope');
    const scopeCtx = scopeCanvas.getContext('2d');
    const chButtons = [
      document.getElementById('btn-ch0'),
      document.getElementById('btn-ch1'),
      document.getElementById('btn-ch2'),
      document.getElementById('btn-ch3')
    ];

    // Instantiate Hardware Engines
    const vic = new VIC2(screenCanvas);
    const sid = new SIDEngine();
    const director = new SoundtrackDirector(sid);
    const renderer = new SceneRenderer(vic, sid, director);

    let poweredOn = false;
    let paused = false;
    let crtEnabled = true;
    let hudVisible = true;
    let lastRafTime = performance.now();
    let lastSeenAudioTick = 0;
    let lastAudioAdvanceMs = performance.now();
    let fallbackTickAccum = 0;

    // Build Part Navigation Buttons dynamically
    const partBtnEls = PARTS.map((p) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'hud-btn part-btn';
      btn.dataset.part = String(p.id);
      btn.textContent = p.code;
      btn.title = `${p.code}: ${p.title}`;
      btn.addEventListener('click', () => {
        if (!poweredOn) startDemo(p.startSec);
        else {
          director.seekToPart(p.id);
          replayOverlay.hidden = true;
          if (paused) togglePause();
        }
      });
      partButtonsContainer.appendChild(btn);
      return btn;
    });

    // Render atmospheric standby frame on cold CRT before power-on
    function renderStandbyPreview() {
      vic.topBottomOpen = false;
      vic.sideBordersOpen = false;
      vic.resetRasters(11, 0);
      vic.clearWithRasterTables();
      vic.drawTextCentered('COMMODORE 1702 // PAL MONITOR', 120, 12);
      vic.drawTextCentered('AWAITING 6510 POWER-ON SIGNAL...', 138, 11);
      vic.present(crtEnabled);
    }
    renderStandbyPreview();

    function startDemo(initialSeekSec = 0) {
      poweredOn = true;
      paused = false;
      bootOverlay.hidden = true;
      replayOverlay.hidden = true;
      powerLed.classList.add('on');
      sid.init();
      sid.setPaused(false);
      director.seek(initialSeekSec);
      lastRafTime = performance.now();
      lastSeenAudioTick = sid.tickCount;
      lastAudioAdvanceMs = lastRafTime;
      updateControlsUI();
    }

    function togglePause() {
      if (!poweredOn) {
        startDemo(0);
        return;
      }
      if (director.finished) {
        director.seek(0);
        replayOverlay.hidden = true;
        paused = false;
        sid.setPaused(false);
        updateControlsUI();
        return;
      }
      paused = !paused;
      sid.setPaused(paused);
      updateControlsUI();
    }

    function toggleChip() {
      sid.chipModel = sid.chipModel === '6581' ? '8580' : '6581';
      updateControlsUI();
    }

    function toggleCRT() {
      crtEnabled = !crtEnabled;
      monitorFrame.classList.toggle('crt-active', crtEnabled);
      monitorFrame.classList.toggle('rgb-active', !crtEnabled);
      updateControlsUI();
    }

    function toggleLoop() {
      director.loop = !director.loop;
      updateControlsUI();
    }

    function setHudVisible(vis) {
      hudVisible = vis;
      hud.classList.toggle('hud-hidden', !hudVisible);
      hudShowPill.hidden = hudVisible;
    }

    function toggleChannelMute(chIdx) {
      if (chIdx < 3) {
        sid.voices[chIdx].muted = !sid.voices[chIdx].muted;
      } else {
        sid.sam.muted = !sid.sam.muted;
      }
      updateControlsUI();
    }

    function toggleFullscreen() {
      const stage = document.getElementById('stage-root');
      if (!document.fullscreenElement) {
        if (stage.requestFullscreen) stage.requestFullscreen().catch(() => {});
      } else if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    }

    function formatTime(sec) {
      const s = Math.max(0, Math.floor(sec));
      const m = Math.floor(s / 60);
      const rem = s % 60;
      return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
    }

    function updateControlsUI() {
      btnPlayPause.textContent = paused ? 'PLAY' : 'PAUSE';
      btnPlayPause.setAttribute('aria-pressed', String(!paused));

      btnChip.textContent = `SID ${sid.chipModel}`;
      btnChip.dataset.model = sid.chipModel;

      btnCrt.textContent = crtEnabled ? 'CRT 1702' : 'RGB PIXEL';
      btnCrt.setAttribute('aria-pressed', String(crtEnabled));

      btnLoop.textContent = director.loop ? 'LOOP ON' : 'LOOP OFF';
      btnLoop.setAttribute('aria-pressed', String(director.loop));

      for (let i = 0; i < 4; i++) {
        const muted = i < 3 ? sid.voices[i].muted : sid.sam.muted;
        chButtons[i].classList.toggle('is-muted', muted);
        chButtons[i].setAttribute('aria-pressed', String(!muted));
      }
    }

    // Wire UI Events
    powerBtn.addEventListener('click', () => startDemo(0));
    replayBtn.addEventListener('click', () => {
      replayOverlay.hidden = true;
      director.seek(0);
      paused = false;
      sid.setPaused(false);
      updateControlsUI();
    });

    btnPlayPause.addEventListener('click', togglePause);
    btnChip.addEventListener('click', toggleChip);
    btnCrt.addEventListener('click', toggleCRT);
    btnLoop.addEventListener('click', toggleLoop);
    btnFullscreen.addEventListener('click', toggleFullscreen);
    btnHideHud.addEventListener('click', () => setHudVisible(false));
    hudShowPill.addEventListener('click', () => setHudVisible(true));

    chButtons.forEach((btn, idx) => {
      btn.addEventListener('click', () => toggleChannelMute(idx));
    });

    // Seek by clicking on timeline bar
    progressTrack.addEventListener('click', (e) => {
      const rect = progressTrack.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const targetSec = ratio * TOTAL_DURATION;
      if (!poweredOn) startDemo(targetSec);
      else {
        replayOverlay.hidden = true;
        director.seek(targetSec);
      }
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (!poweredOn) startDemo(0);
        else togglePause();
      } else if (e.code === 'Enter' && !poweredOn) {
        e.preventDefault();
        startDemo(0);
      } else if (e.key === 'c' || e.key === 'C') {
        toggleCRT();
      } else if (e.key === 's' || e.key === 'S') {
        toggleChip();
      } else if (e.key === 'l' || e.key === 'L') {
        toggleLoop();
      } else if (e.key === 'h' || e.key === 'H') {
        setHudVisible(!hudVisible);
      } else if (e.key === 'f' || e.key === 'F') {
        toggleFullscreen();
      } else if (e.key >= '0' && e.key <= '5') {
        const pid = parseInt(e.key, 10);
        if (!poweredOn) startDemo(PARTS[pid].startSec);
        else {
          replayOverlay.hidden = true;
          director.seekToPart(pid);
        }
      }
    });

    // Draw 4-Track Real-Time SID + $D418 Oscilloscope
    function renderScopes() {
      const w = scopeCanvas.width;
      const h = scopeCanvas.height;
      scopeCtx.fillStyle = '#07090f';
      scopeCtx.fillRect(0, 0, w, h);

      const laneW = w / 4;
      const colors = [
        PALETTE_HEX[3],  // CH1 Bass/Drums: C64 Cyan
        PALETTE_HEX[7],  // CH2 50Hz Arp:   C64 Yellow
        PALETTE_HEX[10], // CH3 CS-80 Lead: C64 Light Red
        PALETTE_HEX[13]  // $D418 S.A.M.:   C64 Light Green
      ];

      for (let ch = 0; ch < 4; ch++) {
        const x0 = ch * laneW;
        const midY = h * 0.5;
        const muted = ch < 3 ? sid.voices[ch].muted : sid.sam.muted;

        // Subtle grid separator & baseline
        scopeCtx.strokeStyle = 'rgba(112, 109, 235, 0.2)';
        scopeCtx.beginPath();
        if (ch > 0) {
          scopeCtx.moveTo(x0, 0);
          scopeCtx.lineTo(x0, h);
        }
        scopeCtx.moveTo(x0 + 3, midY);
        scopeCtx.lineTo(x0 + laneW - 3, midY);
        scopeCtx.stroke();

        const buf = sid.scopes[ch];
        const readStart = sid.scopeWriteIdx;
        scopeCtx.strokeStyle = muted ? '#4a4a4a' : colors[ch];
        scopeCtx.lineWidth = 1.4;
        scopeCtx.beginPath();
        const plotW = laneW - 8;
        for (let i = 0; i < 128; i++) {
          const sample = muted ? 0 : buf[(readStart + i * 2) & 255];
          const px = x0 + 4 + (i / 127) * plotW;
          const py = midY - Math.max(-1, Math.min(1, sample)) * (h * 0.39);
          if (i === 0) scopeCtx.moveTo(px, py);
          else scopeCtx.lineTo(px, py);
        }
        scopeCtx.stroke();
      }
    }

    // Master 60/50Hz Animation Loop
    function frame(now) {
      const dt = Math.min(0.1, (now - lastRafTime) / 1000);
      lastRafTime = now;

      if (poweredOn) {
        if (!paused && !director.finished) {
          // Check if Web Audio hardware callback is actively advancing CIA ticks;
          // if suspended/headless (no audio output device), smoothly advance fallback 50.125Hz clock!
          if (sid.tickCount !== lastSeenAudioTick) {
            lastSeenAudioTick = sid.tickCount;
            lastAudioAdvanceMs = now;
          } else if (now - lastAudioAdvanceMs > 95) {
            fallbackTickAccum += dt * 50.125;
            while (fallbackTickAccum >= 1) {
              fallbackTickAccum -= 1;
              director._onTick50Hz();
            }
          }
        }

        renderer.render(director.timeSec);
        vic.present(crtEnabled);

        if (director.finished && replayOverlay.hidden) {
          replayOverlay.hidden = false;
        }

        // Update HUD status readouts
        const curPart = director.getPartAt(director.timeSec);
        partTitleReadout.textContent = `${curPart.code} · ${curPart.title}`;
        timeReadout.textContent = `${formatTime(director.timeSec)} / ${formatTime(TOTAL_DURATION)}`;
        progressFill.style.width = `${Math.min(100, (director.timeSec / TOTAL_DURATION) * 100).toFixed(2)}%`;

        for (let i = 0; i < partBtnEls.length; i++) {
          partBtnEls[i].classList.toggle('active', i === curPart.id);
        }
      }

      if (hudVisible) {
        renderScopes();
      }

      requestAnimationFrame(frame);
    }

    monitorFrame.classList.toggle('crt-active', crtEnabled);
    updateControlsUI();
    requestAnimationFrame(frame);

    // Expose debug/inspection handle on window.E64.app for verification
    window.E64.app = { vic, sid, director, renderer, startDemo, togglePause, toggleCRT, toggleChip };
  });
})();
