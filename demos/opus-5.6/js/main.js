/* main.js — Audio, reloj maestro (manda el sonido) y controles */
(() => {
  const cv = document.getElementById('crt'), scr = new Screen(cv), hud = document.getElementById('hud');
  const song = buildSong(); HITS = song.hits; SNARES = song.snares;
  const speech = SPEECH_CUES.map(c => { const s = Speech.say(c.say, c.o); c.talk = s.data.length / s.rate * 50; c.dur = c.talk + 45; return { f: c.f, data: s.data, rate: s.rate, duck: c.o.duck }; });
  const END = SONG_BARS * BAR;
  let ctx = null, node = null, post = () => {}, state = 'idle', base = 0, t0 = 0, fx = true, last = -1, idle = 0, clock = () => performance.now() / 1000;
  addEventListener('resize', () => { scr.resize(); last = -1; }); scr.resize();

  const pos = () => state === 'idle' ? 0 : Math.max(base, base + (clock() - t0) * 50);
  async function initAudio() {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) throw new Error('Web Audio no disponible');
    ctx = new AC({ latencyHint: 'playback' }); await ctx.resume();
    const data = { tracks: song.tracks, inst: song.inst, filt: song.filt, frames: song.frames };
    const sync = d => { base = d.frame; t0 = d.t; };
    // Con file:// Chrome no admite worklets desde Blob: se prueba también como data: y, si no, ScriptProcessor
    let ok = false;
    if (ctx.audioWorklet) for (const mk of [() => URL.createObjectURL(new Blob([SID_WORKLET], { type: 'text/javascript' })), () => 'data:text/javascript;charset=utf-8,' + encodeURIComponent(SID_WORKLET)]) {
      try { await ctx.audioWorklet.addModule(mk()); ok = true; break; } catch (e) { /* siguiente vía */ }
    }
    if (ok) {
      node = new AudioWorkletNode(ctx, 'sid3', { numberOfInputs: 0, outputChannelCount: [2], processorOptions: { song: data, speech } });
      node.port.onmessage = e => sync(e.data); post = m => node.port.postMessage(m);
    } else {                                    // navegadores antiguos u orígenes no seguros
      const E = new (SIDFactory().Engine)(ctx.sampleRate, data); E.speech = speech; let on = false; node = ctx.createScriptProcessor(4096, 0, 2);
      node.onaudioprocess = e => { if (on) E.process(e.outputBuffer.getChannelData(0), e.outputBuffer.getChannelData(1)); };
      post = m => { if ('seek' in m) { E.seek(m.seek); on = true; sync({ frame: m.seek, t: ctx.currentTime }); } if ('fx' in m) E.fx = m.fx; };
    }
    node.connect(ctx.destination);
    clock = () => ctx.currentTime - Math.min(.3, ctx.outputLatency || ctx.baseLatency || 0);
  }
  async function start(f = 0) {
    if (state === 'loading') return; const first = !ctx; state = 'loading';
    if (first) try { await initAudio(); } catch (e) { console.warn('Sin audio:', e); ctx = null; clock = () => performance.now() / 1000; toast('SIN SONIDO: ' + e.message); }
    if (ctx && ctx.state !== 'running') await ctx.resume();
    base = f; t0 = clock() + .05; post({ seek: f }); state = 'play'; last = -1;
  }
  let pausedAt = 0;
  async function pause() { if (state === 'play') { pausedAt = pos(); state = 'pause'; if (ctx) await ctx.suspend(); toast('PAUSA'); } else if (state === 'pause') { if (ctx) await ctx.resume(); else { base = pausedAt; t0 = clock(); } state = 'play'; } }
  let tm; function toast(s) { hud.textContent = s; hud.classList.add('on'); clearTimeout(tm); tm = setTimeout(() => hud.classList.remove('on'), 1500); }
  function full() { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => {}); }

  function title(t) {
    basicScreen(['READY.'], t, 14, false);
    const y = BY + 62; ctext('OVEJAS ELÉCTRICAS', y, 1); ctext('UNA DEMO EN 16 COLORES Y 9 VOCES', y + 14, 14);
    if ((t >> 5) % 3) ctext('PULSA ESPACIO O HAZ CLIC', y + 42, 7);
    ctext('ESPACIO PAUSA    ◄► CAMBIAR PARTE'.replace('◄►', '< >'), y + 70, 14); ctext('F PANTALLA  C TUBO  R REVERB', y + 82, 14);
    ctext('CONTIENE LUCES INTERMITENTES', y + 104, 3); spr(SHEEP[(t >> 3) % 3], mod(t * 1.1, 460) - 50, 11);
  }
  function loop() {
    requestAnimationFrame(loop);
    if (state === 'idle' || state === 'loading') { const f = performance.now() / 20 | 0; if (f !== idle) { idle = f; title(f); scr.show(); } return; }
    if (state === 'pause') { if (last === -1) { last = pausedAt | 0; drawFrame(last); scr.show(); } return; }
    let f = pos() | 0; if (f >= END) { f = END - 1 - (performance.now() / 320 & 1) * 16; }
    if (f !== last) { last = f; drawFrame(f); scr.show(); }
  }
  const jump = d => { if (state !== 'play') return; const p = partAt(Math.min(pos(), END - 1)), i = PARTS.indexOf(p); const n = d < 0 && pos() - p.f > 100 ? i : clamp(i + d, 0, PARTS.length - 1); start(PARTS[n].f); toast(PARTS[n].id.toUpperCase()); };
  const go = () => { if (state === 'idle') start(0); else if (state === 'play' && pos() >= END) start(0); else pause(); };
  cv.addEventListener('click', go); cv.addEventListener('dblclick', full);
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase();
    if (k === ' ' || k === 'enter') { e.preventDefault(); if (!e.repeat) go(); } else if (k === 'arrowright') jump(1); else if (k === 'arrowleft') jump(-1); else if (k === 'f') full();
    else if (k === 'c') { scr.on = !scr.on; last = state === 'pause' ? -1 : last; toast(scr.on ? 'TUBO CRT' : 'PÍXEL PURO'); } else if (k === 'r') { fx = !fx; post({ fx }); toast(fx ? 'SID + REVERB' : 'SID PURO'); }
  });
  let mt; addEventListener('mousemove', () => { document.body.classList.add('mouse'); clearTimeout(mt); mt = setTimeout(() => document.body.classList.remove('mouse'), 1500); });
  window.DEMO = { start, pos, get state() { return state; }, get ctx() { return ctx; }, get node() { return node; } };
  loop();
})();
