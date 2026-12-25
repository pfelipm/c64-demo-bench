/* Interacción de C64-demo-bench. La web se lee completa sin este archivo. */
'use strict';
const PAL = ['#000000', '#ffffff', '#813338', '#75cec8', '#8e3c97', '#56ac4d', '#2e2c9b', '#edf171', '#8e5029', '#553800', '#c46c71', '#4a4a4a', '#7b7b7b', '#a9ff9f', '#706deb', '#b2b2b2'];
const $ = s => document.querySelector(s), raiz = document.documentElement;

/* El borde cambia de color con cada parte, salvo que hayas hecho un POKE */
let poke = false;
const borde = n => raiz.style.setProperty('--borde', PAL[n]);
const ojo = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && !poke) borde(+e.target.dataset.borde); }), { rootMargin: '-50% 0px -50% 0px' });
document.querySelectorAll('[data-borde]').forEach(e => ojo.observe(e));

/* Vídeos: YouTube solo se carga al pulsar */
document.querySelectorAll('[data-video]').forEach(a => a.addEventListener('click', e => {
  if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault();
  const f = document.createElement('iframe');
  f.src = `https://www.youtube-nocookie.com/embed/${a.dataset.video}?autoplay=1&rel=0&hl=${raiz.lang}`; f.title = a.dataset.titulo;
  f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin';
  a.replaceWith(f); f.focus();
}));

/* Un BASIC de mentira */
const term = $('#terminal'), salida = $('#salida'), entrada = $('#entrada'), inicial = salida.innerHTML;
const PROGRAMAS = [[/^(ELE|1$|OPUS ?5\.5)/, 'opus-5.5'], [/^(OVE|2$|OPUS ?5\.6)/, 'opus-5.6'], [/^(SHE|3$|GEM(?!INI ?NEON))/, 'gemini-carbon'], [/^(NEO|4$|GEMINI ?NEON)/, 'gemini-neon'], [/^(FLA|DO |B$)/, 'gemini-3.8-flash']];
let cargado = null;
const di = (...ls) => { for (const l of ls) { const p = document.createElement('p'); p.textContent = l || '\u00a0'; salida.append(p); } while (salida.children.length > 26) salida.firstChild.remove(); };
function ejecuta(txt) {
  const c = txt.trim().toUpperCase(); if (!c) return; let m;
  di('ready.', c);
  if (m = c.match(/^POKE ?(53280|53281) ?, ?(\d+)$/)) { if (+m[2] > 255) return di('?illegal quantity error'); const n = m[2] & 15; if (m[1] === '53280') { poke = true; borde(n); } else raiz.style.setProperty('--fondo', PAL[n]); }
  else if (/^POKE ?\d+ ?, ?\d+$/.test(c)) di('');
  else if (/^LIST$/.test(c)) { const p = document.createElement('div'); p.innerHTML = inicial; salida.append(p.querySelector('pre')); }
  else if (/^LOAD ?"\$"/.test(c)) di('', 'searching for $', 'loading');
  else if (m = c.match(/^LOAD ?"([^"]*)"?/)) { const p = PROGRAMAS.find(p => p[0].test(m[1])) || (m[1] === '*' && PROGRAMAS[0]); di('', 'searching for ' + m[1]); if (p) { cargado = p[1]; di('loading'); } else di('?file not found  error'); }
  else if (c === 'RUN') { if (!cargado) return di('?LOAD"ELECTRIC" / "OVEJAS" / "SHEEP" / "NEON"'); location.href = document.getElementById(cargado).querySelector('.boton').href; }
  else if (/^10 ?PRINT/.test(c)) { for (let i = 0; i < 9; i++) di(Array.from({ length: 38 }, () => Math.random() < .5 ? '╱' : '╲').join('')); }
  else if (/^SYS ?64738$/.test(c)) { poke = false; cargado = null; raiz.style.removeProperty('--fondo'); borde(14); salida.innerHTML = inicial; }
  else if (m = c.match(/^(?:PRINT|\?) ?"([^"]*)"?$/)) di(m[1]);
  else if (c === 'HELP') di(...term.dataset.ayuda.split(/, (?=[A-Z0-9])/));
  else di('?syntax  error');
}
$('#orden').addEventListener('submit', e => { e.preventDefault(); ejecuta(entrada.value); entrada.value = ''; });
term.querySelectorAll('.pistas button').forEach(b => b.addEventListener('click', () => ejecuta(b.textContent)));

/* El prado: la oveja es la de la demo de Opus 5.6 */
const OVEJA = [[".........00000..000..........","......000111110011100........","....0011111111111111100......","...011111111111111111110000..","..0111f1111111f11111110bbbb0.","..011111f11111111f1110bbbbb0.",".011111111111111111110bb3bb0.",".011f11111f11111f111100bbbbb0","00111111111111111111110bbbbb0","70111111f11111f111111110bbb0.","7.0f111111111111111f1111000..","7.0ff11111f111111f1111f0.....","7..0fff1111111111111ff0......","77..0fffff111111ffff00.......",".7...000fffffffff000.........",".......0b0.0b0.0b0.0b0.......",".......0b0.0b0.0b0.0b0.......",".......0b0.0b0.0b0.0b0.......",".......000.000.000.000......."],[".........00000..000..........","......000111110011100........","....0011111111111111100......","...011111111111111111110000..","..0111f1111111f11111110bbbb0.","..011111f11111111f1110bbbbb0.",".011111111111111111110bb3bb0.",".011f11111f11111f111100bbbbb0","00111111111111111111110bbbbb0","70111111f11111f111111110bbb0.","7.0f111111111111111f1111000..","7.0ff11111f111111f1111f0.....","7..0fff1111111111111ff0......","77..0fffff111111ffff00.......",".7...000fffffffff000.........","......0b0...0b00b0...0b0.....",".....0b0...0b0..0b0...0b0....","....0b0....00....0b0...0b0...","....00............00....00..."],[".........00000..000..........","......000111110011100........","....0011111111111111100......","...011111111111111111110000..","..0111f1111111f11111110bbbb0.","..011111f11111111f1110bbbbb0.",".011111111111111111110bb3bb0.",".011f11111f11111f111100bbbbb0","00111111111111111111110bbbbb0","70111111f11111f111111110bbb0.","7.0f111111111111111f1111000..","7.0ff11111f111111f1111f0.....","7..0fff1111111111111ff0......","77..0fffff111111ffff00.......",".7...000fffffffff000.........",".......0b0b0....0b0b0........","........0bb0....0bb0.........",".......0b0b0....0b0b0........",".......00.00....00.00........"]];
(() => {
  const cv = $('#prado'), g = cv.getContext('2d'), quieto = matchMedia('(prefers-reduced-motion: reduce)');
  const spr = OVEJA.map(o => { const c = document.createElement('canvas'); c.width = Math.max(...o.map(f => f.length)); c.height = o.length; const x = c.getContext('2d'); o.forEach((f, j) => [...f].forEach((p, i) => { if (p !== '.') { x.fillStyle = PAL[parseInt(p, 16)]; x.fillRect(i, j, 1, 1); } })); return c; });
  const E = 2, H = 120, PASO = 96; let W, fondo, t = 0, anda = !quieto.matches, visible = false, antes = 0, valla;
  const suelo = x => Math.round(94 + 5 * Math.sin(x / 47) + 3 * Math.sin(x / 19 + 1));
  function mide() {
    W = Math.max(120, Math.ceil(cv.clientWidth / E)); cv.width = W; cv.height = Math.round(cv.clientHeight / E); valla = W >> 1;
    fondo = document.createElement('canvas'); fondo.width = W; fondo.height = H; const f = fondo.getContext('2d');
    let s = 7; const az = () => (s = s * 16807 % 2147483647) / 2147483647;
    const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ((y - 30) / 70 * 16 > BAY[(y & 3) * 4 + (x & 3)]) { f.fillStyle = PAL[6]; f.fillRect(x, y, 1, 1); }
    for (let i = 0; i < W / 9; i++) { f.fillStyle = PAL[[1, 15, 12, 14][i & 3]]; f.fillRect(az() * W | 0, az() * 70 | 0, 1, 1); }
    const lx = W * .82 | 0; for (let y = -13; y <= 13; y++) for (let x = -13; x <= 13; x++) if (x * x + y * y < 170) { const crater = [[-4, -3, 9], [4, 4, 14], [5, -6, 4]].some(([a, b, r]) => (x - a) ** 2 + (y - b) ** 2 < r); f.fillStyle = PAL[crater ? 15 : x + y > 9 ? 15 : 1]; f.fillRect(lx + x, 26 + y, 1, 1); }
    for (let x = 0; x < W; x++) { const y = suelo(x); f.fillStyle = PAL[13]; f.fillRect(x, y, 1, 1); f.fillStyle = PAL[5]; f.fillRect(x, y + 1, 1, H); for (let j = 8; j < 44; j++) if (j / 22 * 16 - 5 > BAY[((y + j) & 3) * 4 + (x & 3)]) { f.fillStyle = PAL[9]; f.fillRect(x, y + j, 1, 1); } }
    const b = suelo(valla); f.fillStyle = PAL[8]; f.fillRect(valla - 9, b - 15, 3, 18); f.fillRect(valla + 7, b - 15, 3, 18); f.fillStyle = PAL[10]; f.fillRect(valla - 12, b - 12, 25, 2); f.fillRect(valla - 12, b - 6, 25, 2);
  }
  function pinta() {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, cv.height); const dy = cv.height - H; g.drawImage(fondo, 0, dy);
    // La oveja i sale en t = i * PASO y avanza un píxel por fotograma
    for (let i = Math.max(0, Math.floor((t - W - 60) / PASO)); i * PASO <= t; i++) {
      const x = t - i * PASO - 34, c = x + 14, u = (c - valla) / 62, salto = Math.abs(u) < .5 ? Math.cos(u * Math.PI) * 32 : 0;
      const s = spr[salto > 4 ? 1 : (t >> 3) % 3]; g.drawImage(s, x, Math.round(suelo(c) - s.height + 2 - salto) + dy);
    }
    const n = Math.max(0, Math.floor((t - 20 - valla) / PASO) + 1); $('#cuenta').textContent = '$' + n.toString(16).padStart(4, '0');
  }
  function paso(ms) { if (!anda || !visible) return; if (ms - antes >= 19) { t += Math.min(4, Math.round((ms - antes) / 20)); antes = ms; pinta(); } requestAnimationFrame(paso); }
  const boton = $('#parar'), textos = [boton.textContent, boton.dataset.play], rotula = () => { boton.textContent = textos[anda ? 0 : 1]; };
  boton.addEventListener('click', () => { anda = !anda; rotula(); if (anda) requestAnimationFrame(paso); });
  new IntersectionObserver(es => { const v = es[es.length - 1].isIntersecting; if (v && !visible) { visible = true; requestAnimationFrame(paso); } visible = v; }).observe(cv);
  new ResizeObserver(() => { mide(); pinta(); }).observe(cv);
  mide(); t = valla + 20; rotula(); pinta();
})();
