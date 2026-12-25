(function (global) {
  'use strict';

  const C64 = (global.C64Demo = global.C64Demo || {});

  // Deterministic PRNG for authentic, repeatable starfields, buildings, and rain
  function makeRNG(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  // Precomputed fast sine LUT (256 steps)
  const SIN256 = new Float32Array(256);
  for (let i = 0; i < 256; i++) {
    SIN256[i] = Math.sin((i / 256) * Math.PI * 2);
  }

  // =========================================================================
  // 3D SOFTWARE ENGINE GEOMETRY: ORIGAMI UNICORN <-> ELECTRIC SHEEP MORPH
  // Both meshes share identical topology (same vertex & face count) so they
  // can morph seamlessly in 3D space!
  // =========================================================================
  function buildPartMesh(boxes) {
    const verts = [];
    const faces = [];
    // Each box is an oriented / tapered 8-vertex hexahedron:
    // [x0,y0,z0, x1,y1,z1, taperTopX, taperTopZ, shiftTopX, shiftTopZ, role]
    for (let b = 0; b < boxes.length; b++) {
      const [cx, cy, cz, rx, ry, rz, ttx, ttz, stx, stz] = boxes[b];
      const base = verts.length;
      const rxTop = rx * ttx;
      const rzTop = rz * ttz;
      // Bottom 4 (y - ry)
      verts.push([cx - rx, cy - ry, cz - rz]);
      verts.push([cx + rx, cy - ry, cz - rz]);
      verts.push([cx + rx, cy - ry, cz + rz]);
      verts.push([cx - rx, cy - ry, cz + rz]);
      // Top 4 (y + ry)
      verts.push([cx - rxTop + stx, cy + ry, cz - rzTop + stz]);
      verts.push([cx + rxTop + stx, cy + ry, cz - rzTop + stz]);
      verts.push([cx + rxTop + stx, cy + ry, cz + rzTop + stz]);
      verts.push([cx - rxTop + stx, cy + ry, cz + rzTop + stz]);

      // 6 quad faces split into 12 outward-wound triangles
      const q = [
        [0, 3, 2, 1], // bottom
        [4, 5, 6, 7], // top
        [0, 1, 5, 4], // back (-z)
        [2, 3, 7, 6], // front (+z)
        [1, 2, 6, 5], // right (+x)
        [3, 0, 4, 7]  // left (-x)
      ];
      for (let i = 0; i < 6; i++) {
        const f = q[i];
        faces.push([base + f[0], base + f[1], base + f[2]]);
        faces.push([base + f[0], base + f[2], base + f[3]]);
      }
    }
    return { verts, faces };
  }

  // 10-part matching topology for Origami Unicorn & Electric Sheep!
  // Order: 0:torso, 1:chest/wool-front, 2:neck, 3:head, 4:horn/crown, 5:tail, 6..9: 4 legs
  const UNICORN_BOXES = [
    // Torso (sleek angular origami fold)
    [ 0.00,  0.10,  0.00,  1.25, 0.45, 0.42,  0.85, 0.72,  0.08, 0.0],
    // Back/saddle ridge
    [-0.10,  0.55,  0.00,  0.85, 0.22, 0.30,  0.40, 0.35,  0.05, 0.0],
    // Tall proud origami neck (leaning right/forward)
    [ 0.95,  0.82,  0.00,  0.34, 0.62, 0.26,  0.65, 0.70,  0.32, 0.0],
    // Angular origami head & snout
    [ 1.48,  1.34,  0.00,  0.52, 0.24, 0.20,  0.55, 0.65,  0.22, 0.0],
    // Iconic tapered long unicorn horn pointing up-forward!
    [ 1.62,  1.88,  0.00,  0.13, 0.56, 0.11,  0.06, 0.06,  0.46, 0.0],
    // Sweeping angular origami tail
    [-1.42,  0.28,  0.00,  0.36, 0.42, 0.16,  0.25, 0.40, -0.45, 0.0],
    // Front-right leg
    [ 0.85, -0.78,  0.22,  0.15, 0.68, 0.13,  1.25, 1.15, -0.08, 0.0],
    // Front-left leg (slightly forward stride)
    [ 1.05, -0.75, -0.22,  0.15, 0.66, 0.13,  1.20, 1.15, -0.18, 0.0],
    // Rear-right leg
    [-0.88, -0.78,  0.22,  0.17, 0.68, 0.14,  1.35, 1.15,  0.12, 0.0],
    // Rear-left leg
    [-1.08, -0.76, -0.22,  0.17, 0.66, 0.14,  1.30, 1.15,  0.20, 0.0]
  ];

  const SHEEP_BOXES = [
    // Fluffy chunky sheep wool torso
    [-0.05,  0.16,  0.00,  1.32, 0.72, 0.78,  0.90, 0.86,  0.00, 0.0],
    // Upper fleece dome
    [-0.08,  0.88,  0.00,  1.04, 0.34, 0.64,  0.65, 0.65,  0.00, 0.0],
    // Front wool collar / ruff
    [ 1.08,  0.48,  0.00,  0.42, 0.44, 0.48,  0.85, 0.80,  0.12, 0.0],
    // Sheep face & dark snout
    [ 1.56,  0.56,  0.00,  0.44, 0.30, 0.32,  0.62, 0.68,  0.18, 0.0],
    // Curly topknot / electric antenna tuft on head
    [ 1.40,  0.96,  0.00,  0.28, 0.19, 0.30,  0.60, 0.75, -0.04, 0.0],
    // Plump little puff tail
    [-1.45,  0.30,  0.00,  0.26, 0.24, 0.26,  0.70, 0.70, -0.10, 0.0],
    // 4 stubby sheep legs
    [ 0.75, -0.82,  0.34,  0.16, 0.46, 0.16,  1.10, 1.10,  0.00, 0.0],
    [ 0.75, -0.82, -0.34,  0.16, 0.46, 0.16,  1.10, 1.10,  0.00, 0.0],
    [-0.82, -0.82,  0.34,  0.16, 0.46, 0.16,  1.10, 1.10,  0.00, 0.0],
    [-0.82, -0.82, -0.34,  0.16, 0.46, 0.16,  1.10, 1.10,  0.00, 0.0]
  ];

  const MESH_UNICORN = buildPartMesh(UNICORN_BOXES);
  const MESH_SHEEP = buildPartMesh(SHEEP_BOXES);

  // =========================================================================
  // SCENE MANAGER & PRECOMPUTED ASSETS
  // =========================================================================
  class DemoScenes {
    constructor() {
      this.rng = makeRNG(0x19822019);

      // 1. Precompute L.A. 2019 Skyline Buildings & Lights
      this.skylineBack = [];
      for (let x = 0; x < 320; ) {
        const w = 10 + Math.floor(this.rng() * 18);
        const h = 30 + Math.floor(this.rng() * 58);
        this.skylineBack.push({ x, w, h, seed: Math.floor(this.rng() * 1000) });
        x += w + Math.floor(this.rng() * 4);
      }

      this.skylineFront = [];
      for (let x = 0; x < 320; ) {
        const w = 14 + Math.floor(this.rng() * 24);
        const h = 16 + Math.floor(this.rng() * 42);
        const hasStack = this.rng() < 0.35;
        this.skylineFront.push({ x, w, h, hasStack, seed: Math.floor(this.rng() * 1000) });
        x += w + Math.floor(this.rng() * 6);
      }

      // Rain particles (reused in LA 2019 and Tears in Rain)
      this.rain = [];
      for (let i = 0; i < 110; i++) {
        this.rain.push({
          x: this.rng() * 360,
          y: this.rng() * 220,
          speed: 2.6 + this.rng() * 3.4,
          len: 5 + Math.floor(this.rng() * 7),
          col: i % 3 === 0 ? 3 : (i % 3 === 1 ? 14 : 12)
        });
      }

      // Police Spinners
      this.spinners = [
        { x: -30,  y: 52,  vx:  0.85, scale: 1, dir: 1 },
        { x: 350,  y: 78,  vx: -1.25, scale: 1, dir: -1 },
        { x: 110,  y: 38,  vx:  0.55, scale: 1, dir: 1 }
      ];

      // 2. Precompute 3D Starfield (Scene 3)
      this.stars3D = [];
      for (let i = 0; i < 120; i++) {
        this.stars3D.push({
          x: (this.rng() - 0.5) * 420,
          y: (this.rng() - 0.5) * 280,
          z: 0.2 + this.rng() * 4.5
        });
      }

      // 3. Precompute Polar Tunnel LUT (160x100 rendered as 2x2 multicolor blocks)
      this.tunW = 160;
      this.tunH = 100;
      this.tunAngle = new Uint8Array(this.tunW * this.tunH);
      this.tunDepth = new Uint8Array(this.tunW * this.tunH);
      this.tunFog   = new Float32Array(this.tunW * this.tunH);
      for (let y = 0; y < this.tunH; y++) {
        const dy = y - this.tunH / 2 + 0.5;
        for (let x = 0; x < this.tunW; x++) {
          const dx = (x - this.tunW / 2 + 0.5) * 0.85;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const idx = y * this.tunW + x;
          const angle = Math.atan2(dy, dx);
          this.tunAngle[idx] = Math.floor(((angle / (Math.PI * 2)) + 0.5) * 256) & 255;
          this.tunDepth[idx] = Math.floor(640 / (dist + 6.5)) & 255;
          this.tunFog[idx] = Math.min(1, dist / 46);
        }
      }

      // Procedural 64x64 Blade Runner Nexus-6 Circuitry Texture (0..1 intensity)
      this.tunTex = new Float32Array(64 * 64);
      for (let ty = 0; ty < 64; ty++) {
        for (let tx = 0; tx < 64; tx++) {
          const gx = tx & 15;
          const gy = ty & 15;
          let v = 0.14;
          // Crisp neon circuit traces
          if (gx === 0 || gy === 0) v = 0.88;
          else if (gx === 1 || gy === 1) v = 0.42;
          else if ((gx === 8 && gy > 2 && gy < 14) || (gy === 8 && gx > 2 && gx < 14)) v = 0.56;
          // Glowing circuit nodes
          if ((gx === 0 && gy === 0) || (gx === 8 && gy === 8)) v = 1.0;
          // Subtle diagonal data lines
          if (((tx + ty) & 31) === 0) v = Math.max(v, 0.72);
          this.tunTex[ty * 64 + tx] = v;
        }
      }

      // 4. Precompute Tech-Tech Logo Bitmap for Scene 5
      this.logoBitmap = C64.buildLogoBitmap(['ELECTRIC', 'SHEEP'], 2, 3);

      // Scroller texts
      this.laScrollText =
        '   *** LOS ANGELES, NOVEMBER 2019 ***   ' +
        'DO ANDROIDS DREAM OF 64 KILOBYTES?   ' +
        'A COMMODORE 64 DEMOSCENE TRIBUTE TO PHILIP K. DICK, BLADE RUNNER & VANGELIS...   ' +
        'REAL-TIME 3-VOICE MOS 6581 SID + $D418 4-BIT DIGI SPEECH + VIC-II PAL 50HZ FRAMEBUFFER!   ' +
        'OPENING BOTTOM BORDER VIA $D011 RASTER IRQ...   ';

      this.vkScrollText =
        '   VOIGHT-KAMPFF EMPATHY TEST // SUBJECT: NEXUS-6 // ' +
        'YOU ARE IN A DESERT WALKING ALONG IN THE SAND... ' +
        'REAL-TIME FLI-STYLE 16-COLOR PLASMA + AMIGA-STYLE DYCP SCROLLER ON A 1MHZ 6510!   ';

      this.greetingsText =
        '   *** TEARS IN RAIN ***   ' +
        'ALL THOSE MOMENTS WILL BE LOST IN TIME, LIKE TEARS IN RAIN...   ' +
        'GREETINGS TO THE ETERNAL C64 DEMOSCENE: ' +
        'BOOZE DESIGN - CENSOR DESIGN - OXYRON - FAIRLIGHT - TRIAD - CREST - BONZAI - LETHARGY - OFFENCE - HORIZON - FOCUS DESIGN - SINGULAR CREW!   ' +
        'RESPECT TO PHILIP K. DICK, VANGELIS, BOB YANNES (SID 6581), AL CHARPENTIER (VIC-II) & ROB HUBBARD...   ' +
        '100% VANILLA HTML5 / CANVAS / WEB AUDIO WORKLET - ZERO DEPENDENCIES - 16 COLODORE COLORS FOREVER!   ';
    }

    // Main render entry point synced directly to SID sequencer time
    render(vic, state) {
      const { partId, partTime, globalTime, patIdx, rowIdx, telem } = state;

      if (partId === 0) this.renderBoot(vic, partTime, globalTime, patIdx, rowIdx, telem);
      else if (partId === 1) this.renderLA2019(vic, partTime, globalTime, patIdx, rowIdx, telem);
      else if (partId === 2) this.renderVoightKampff(vic, partTime, globalTime, patIdx, rowIdx, telem);
      else if (partId === 3) this.renderOrigami3D(vic, partTime, globalTime, patIdx, rowIdx, telem);
      else if (partId === 4) this.renderNexusTunnel(vic, partTime, globalTime, patIdx, rowIdx, telem);
      else this.renderTearsInRain(vic, partTime, globalTime, patIdx, rowIdx, telem);

      // Authentic C64 raster-wipe transition during first 0.36s of each new part (except Boot)
      if (partId > 0 && partTime < 0.36) {
        this.renderRasterTransition(vic, partTime / 0.36);
      }

      vic.present();
    }

    renderRasterTransition(vic, p) {
      // Horizontal venetian blind / flash raster reveal
      const bands = 16;
      const bandH = Math.ceil(vic.H / bands);
      const closed = Math.floor((1 - p) * bandH);
      for (let b = 0; b < bands; b++) {
        const y0 = b * bandH;
        if (closed > 0) {
          vic.fillRect(0, y0, vic.W, closed, 0, true);
          vic.fillRect(0, y0 + closed, vic.W, 1, p < 0.5 ? 1 : 3, true);
        }
      }
    }

    // =========================================================================
    // SCENE 0: COMMODORE 64 BASIC V2 BOOT + EXOMIZER FAST-LOADER DECRUNCH
    // =========================================================================
    renderBoot(vic, t, gt, patIdx, rowIdx, telem) {
      // Phase A: Authentic C64 BASIC V2 power-on & LOAD sequence (0..9.8s)
      if (t < 9.8) {
        vic.fillBorder(14);    // Classic C64 Light Blue border
        vic.clearScreen(6);    // Classic C64 Blue screen

        // Subtle $D418 digi-speech raster jitter line in border while speaking
        if (telem.digi) {
          const ry = 20 + ((gt * 180) | 0) % 230;
          vic.drawRasterBar(ry, [6, 14, 3, 1, 3, 14, 6], true);
        }

        C64.drawText(vic, '    **** COMMODORE 64 BASIC V2 ****', 0, 8, 14);
        C64.drawText(vic, ' 64K RAM SYSTEM  38911 BASIC BYTES FREE', 0, 24, 14);
        C64.drawText(vic, 'READY.', 0, 48, 14);

        const cmd1 = 'LOAD "ELECTRIC SHEEP",8,1';
        const typed1 = Math.min(cmd1.length, Math.max(0, Math.floor((t - 1.1) * 14)));
        if (t >= 1.1) {
          C64.drawText(vic, cmd1.slice(0, typed1), 0, 56, 14);
        }
        if (t >= 3.2) {
          C64.drawText(vic, 'SEARCHING FOR ELECTRIC SHEEP', 0, 72, 14);
        }
        if (t >= 4.2) {
          C64.drawText(vic, 'LOADING', 0, 80, 14);
          // Classic fast-loader drive track indicator
          const track = Math.min(35, Math.floor((t - 4.2) * 14));
          C64.drawText(vic, 'TRACK ' + String(track).padStart(2, '0') + ' // $0801-$CFFF', 0, 96, 3);
        }
        if (t >= 6.8) {
          C64.drawText(vic, 'READY.', 0, 112, 14);
        }
        const cmd2 = 'SYS 2064';
        const typed2 = Math.min(cmd2.length, Math.max(0, Math.floor((t - 7.4) * 12)));
        if (t >= 7.4) {
          C64.drawText(vic, cmd2.slice(0, typed2), 0, 120, 14);
        }

        // Blinking C64 block cursor
        if (((gt * 3) | 0) % 2 === 0) {
          let cx = 0, cy = 56;
          if (t < 1.1) { cx = 0; cy = 56; }
          else if (t < 3.2) { cx = typed1 * 8; cy = 56; }
          else if (t < 6.8) { cx = -16; cy = -16; }
          else if (t < 7.4) { cx = 0; cy = 120; }
          else { cx = typed2 * 8; cy = 120; }
          if (cx >= 0) vic.fillRect(cx, cy, 8, 8, 14);
        }

        // Caption when 4-bit digi speaks
        if (telem.digi) {
          C64.drawText(vic, '[$D418 DIGI]: READY. ELECTRIC SHEEP.', 16, 178, 7, { shadow: 0 });
        }
        return;
      }

      // Phase B: Authentic Exomizer / Fast-Loader Full-Border Decrunch! (9.8..15.36s)
      const dt = t - 9.8;
      const intensity = Math.min(1, dt / 4.8);
      const colors = [0, 6, 14, 3, 1, 7, 10, 2, 4, 8];

      // Frantic full-PAL raster stripes in border & screen (classic C64 depacker!)
      const frame = (gt * 50) | 0;
      for (let y = 0; y < vic.H; y++) {
        const stripeH = Math.max(2, 12 - Math.floor(intensity * 9));
        const cIdx = (Math.floor(y / stripeH) + frame * 3 + ((y * 7) & 3)) % colors.length;
        vic.fb.fill(colors[cIdx], y * vic.W, (y + 1) * vic.W);
      }

      // Inner decrunch status panel with scrolling hex memory dump
      vic.fillRect(28, 44, 264, 112, 0);
      vic.fillRect(30, 46, 260, 108, 6);
      C64.drawText(vic, 'EXOMIZER 6502 DECRUNCHER', 64, 56, 7, { shadow: 0 });
      const addr = (0x0801 + Math.floor(dt * 11200)) & 0xFFFF;
      const pct = Math.min(100, Math.floor((dt / 5.2) * 100));
      C64.drawText(vic, 'UNPACKING $' + addr.toString(16).toUpperCase().padStart(4, '0') + '  ' + pct + '%', 64, 74, 3);

      // Progress bar
      vic.fillRect(52, 92, 216, 12, 0);
      vic.fillRect(54, 94, Math.floor(2.12 * pct), 8, pct > 80 ? 7 : 3);

      // Authentic garbage hex lines
      const hexChars = '0123456789ABCDEF';
      for (let r = 0; r < 3; r++) {
        let line = '$' + ((addr + r * 16) & 0xFFFF).toString(16).toUpperCase().padStart(4, '0') + ': ';
        for (let b = 0; b < 8; b++) {
          const v = ((frame * 13 + r * 31 + b * 17) ^ (b * 73)) & 255;
          line += hexChars[v >> 4] + hexChars[v & 15] + ' ';
        }
        C64.drawText(vic, line.slice(0, 30), 42, 114 + r * 11, 14);
      }

      // Final 0.35s white/cyan impact flash right on the Vangelis boom!
      if (dt > 5.1) {
        vic.clear(dt > 5.28 ? 1 : 3);
      }
    }

    // =========================================================================
    // SCENE 1: L.A. 2019 — TYRELL PYRAMID, FIREBALLS, SPINNERS & BORDER SCROLLER
    // =========================================================================
    renderLA2019(vic, t, gt, patIdx, rowIdx, telem) {
      // Open top & bottom borders with dark noir midnight blue/black
      vic.clear(0);

      // Beat-synced subtle raster flash in top border
      const beatCol = telem.kick > 0.35 ? 2 : (telem.beat > 0.4 ? 6 : 0);
      if (beatCol) {
        vic.drawRasterBar(18, [0, 6, beatCol, 6, 0], true);
      }
      C64.drawText(vic, 'PART I // LOS ANGELES, NOVEMBER 2019', 48, 14, 3, { full: true, shadow: 0 });

      // 1. Polluted Neon Raster-Split Sky (320x155) with Bayer dithering
      const skyRamp = [0, 0, 6, 4, 2, 8, 10, 7];
      const horizonY = 148;
      const fireGlow = Math.max(0, Math.sin(t * 2.2) * 0.5 + 0.5) * 0.14 + telem.kick * 0.10;
      for (let y = 0; y < horizonY; y++) {
        const norm = Math.pow(y / horizonY, 1.55) + fireGlow * (y / horizonY);
        const row = (y + vic.SY) * vic.W + vic.SX;
        for (let x = 0; x < 320; x++) {
          vic.fb[row + x] = vic.ditherRamp(skyRamp, Math.min(0.95, norm), x, y);
        }
      }

      // Horizon smog & reflection base
      vic.fillRect(0, horizonY, 320, 52, 0);

      // 2. Distant Parallax Megastructures
      const scrollBack = (t * 4) % 320;
      for (let i = 0; i < this.skylineBack.length; i++) {
        const b = this.skylineBack[i];
        const bx = ((b.x - scrollBack + 320) % 320) - 20;
        const by = horizonY - b.h;
        vic.fillRect(bx, by, b.w, b.h + 10, 11);
        vic.fillRect(bx + 1, by + 1, b.w - 2, b.h, 0);
        // Tiny twinkling window dots
        for (let wy = by + 4; wy < horizonY - 4; wy += 6) {
          for (let wx = bx + 3; wx < bx + b.w - 3; wx += 4) {
            const hash = (wx * 19 + wy * 37 + b.seed) & 31;
            if (hash < 7) {
              vic.pset(wx, wy, hash === 0 ? 7 : (hash < 3 ? 3 : 8));
            }
          }
        }
      }

      // 3. The Iconic Colossal Tyrell Corporation Stepped Pyramid!
      this.drawTyrellPyramid(vic, 160, 168, 118, 96, gt, telem);
      // Secondary distant pyramid silhouette on left
      this.drawTyrellPyramid(vic, 52, 162, 54, 46, gt + 1.4, telem);

      // 4. Industrial Refinery Fireballs erupting periodically (Blade Runner opening!)
      this.drawRefineryFire(vic, 34, 152, t, 0.0);
      this.drawRefineryFire(vic, 286, 156, t, 2.3);
      this.drawRefineryFire(vic, 242, 150, t, 4.1);

      // 5. Foreground dark silhouette rooftops & neon signage
      for (let i = 0; i < this.skylineFront.length; i++) {
        const b = this.skylineFront[i];
        const by = 200 - b.h;
        vic.fillRect(b.x, by, b.w, b.h, 0);
        // Subtle cyan/orange rim highlight on left edge
        vic.fillRect(b.x, by, 1, b.h, 11);
        if (b.hasStack) {
          vic.fillRect(b.x + 4, by - 10, 3, 10, 11);
          // Blinking red warning beacon
          if (((gt * 2.5 + i) | 0) % 2 === 0) {
            vic.pset(b.x + 5, by - 11, 10);
            vic.pset(b.x + 5, by - 12, 2);
          }
        }
      }

      // Neon kanji-style glowing cyan billboard block on right building
      const billFlash = ((gt * 4) | 0) % 5 !== 0;
      if (billFlash) {
        vic.fillRect(268, 158, 36, 22, 6);
        vic.fillRect(270, 160, 32, 18, 3);
        C64.drawText(vic, 'TYRL', 270, 165, 0);
      }

      // 6. Flying Police Spinners + Searchlight Cones
      const spinnerPal = { '1': 11, '2': 15, '3': 3, '4': 7, '5': 2 };
      for (let i = 0; i < this.spinners.length; i++) {
        const sp = this.spinners[i];
        const sx = ((sp.x + t * sp.vx * 34) % 380 + 380) % 380 - 30;
        const sy = sp.y + Math.sin(gt * 1.6 + i * 2) * 5;
        // Diagonal cyan searchlight beam
        for (let b = 0; b < 26; b++) {
          const bx = sx + (sp.dir > 0 ? 15 + b * 0.9 : 4 - b * 0.9);
          const by = sy + 6 + b * 1.4;
          const halfW = 1 + b * 0.25;
          for (let dx = -halfW; dx <= halfW; dx += 2) {
            if (((dx + b + ((gt * 30) | 0)) & 1) === 0) {
              vic.pset(bx + dx, by, b < 10 ? 3 : 14);
            }
          }
        }
        C64.drawSprite(vic, C64.SPRITES.SPINNER, sx, sy, spinnerPal, { flipX: sp.dir < 0 });
      }

      // 7. Diagonal Cyberpunk Rain
      for (let i = 0; i < this.rain.length; i++) {
        const r = this.rain[i];
        const rx = ((r.x - t * r.speed * 14) % 340 + 340) % 340 - 10;
        const ry = ((r.y + t * r.speed * 42) % 210 + 210) % 210 - 5;
        vic.drawLine(rx, ry, rx - 2, ry + r.len, r.col);
      }

      // 8. OPEN BOTTOM BORDER ($D011 Trick!) — Raster Bar Divider + Scrolling Text!
      vic.drawRasterBar(239, [6, 14, 3, 1, 3, 14, 6], true);
      vic.drawRasterBar(268, [0, 2, 8, 7, 8, 2, 0], true);
      const scrollPx = Math.floor(t * 78);
      const scrollerColors = [1, 7, 10, 2, 8, 7, 1, 3, 14, 6, 14, 3, 1, 7, 10, 7];
      const charW = 16;
      const totalW = this.laScrollText.length * charW;
      const off = ((scrollPx % totalW) + totalW) % totalW;
      const first = Math.floor(off / charW);
      const sx0 = -(off % charW);
      for (let i = 0; i < 26; i++) {
        const ch = this.laScrollText[(first + i) % this.laScrollText.length];
        C64.drawText(vic, ch, sx0 + i * charW, 246, 1, {
          scaleX: 2, scaleY: 2, full: true, shadow: 0, rasterColors: scrollerColors
        });
      }
    }

    drawTyrellPyramid(vic, cx, baseY, halfW, height, gt, telem) {
      // Stepped ziggurat profile with dark basalt body + lit amber/cyan slant rows
      const topHalfW = halfW * 0.24;
      for (let dy = 0; dy < height; dy++) {
        const progress = dy / height; // 0=top, 1=bottom
        // Classic stepped setback ledges every 22%
        const step = Math.floor(progress * 5) * 0.04;
        const hw = Math.floor(topHalfW + (halfW - topHalfW) * (progress + step * 0.4));
        const y = baseY - height + dy;
        const x0 = cx - hw;
        const x1 = cx + hw;

        // Main silhouette body
        vic.fillRect(x0, y, hw * 2, 1, 0);
        // Subtle sunlit/smog left bevel
        vic.pset(x0, y, 8);
        vic.pset(x0 + 1, y, 9);
        vic.pset(x1 - 1, y, 11);

        // Glowing horizontal window bands along Tyrell facade
        if (dy > 6 && (dy % 5 === 0)) {
          for (let wx = x0 + 6; wx < x1 - 6; wx += 4) {
            const lit = ((wx * 13 + dy * 29) & 15);
            if (lit < 5) {
              const col = lit === 0 ? 7 : (lit === 1 ? 3 : 8);
              vic.pset(wx, y, col);
              vic.pset(wx + 1, y, col);
            }
          }
        }
      }
      // Glowing diagonal buttress ribs
      vic.drawLine(cx - topHalfW, baseY - height, cx - halfW + 4, baseY, 9);
      vic.drawLine(cx + topHalfW, baseY - height, cx + halfW - 4, baseY, 11);
      vic.drawLine(cx - topHalfW * 0.35, baseY - height, cx - halfW * 0.35, baseY, 11);
      vic.drawLine(cx + topHalfW * 0.35, baseY - height, cx + halfW * 0.35, baseY, 11);

      // Twin aviation warning beacons at pyramid crown
      const blink = ((gt * 3) | 0) % 2 === 0 || telem.kick > 0.3;
      if (blink) {
        vic.fillRect(cx - topHalfW - 1, baseY - height - 2, 3, 2, 10);
        vic.fillRect(cx + topHalfW - 1, baseY - height - 2, 3, 2, 10);
        vic.pset(cx - topHalfW, baseY - height - 3, 1);
        vic.pset(cx + topHalfW, baseY - height - 3, 1);
      }
    }

    drawRefineryFire(vic, x, y, t, phaseOffset) {
      // Periodic towering fireball burst every ~4.5 seconds
      const cycle = (t + phaseOffset) % 4.6;
      if (cycle > 1.35) return;
      const env = Math.sin((cycle / 1.35) * Math.PI);
      const flameH = Math.floor(env * 34);
      const flameW = Math.floor(env * 10) + 2;
      for (let dy = 0; dy < flameH; dy++) {
        const w = Math.max(1, Math.floor(flameW * (1 - dy / (flameH + 4))));
        const sway = Math.round(Math.sin(t * 16 + dy * 0.4) * 2);
        const col = dy < flameH * 0.25 ? 1 : (dy < flameH * 0.55 ? 7 : (dy < flameH * 0.8 ? 10 : 8));
        vic.fillRect(x - w + sway, y - dy, w * 2, 1, col);
      }
    }

    // =========================================================================
    // SCENE 2: VOIGHT-KAMPFF — FLI 16-COLOR PLASMA + REACTIVE EYE + DYCP SCROLLER
    // =========================================================================
    renderVoightKampff(vic, t, gt, patIdx, rowIdx, telem) {
      vic.fillBorder(0);

      // Border diagnostic raster pulse linked to SID filter cutoff
      const fltNorm = Math.min(1, Math.max(0, (telem.flt.cut - 400) / 2600));
      const barY = 18 + Math.round(Math.sin(t * 2.1) * 8);
      vic.drawRasterBar(barY, [0, 6, 14, 3, 14, 6, 0], true);
      C64.drawText(vic, 'PART II // VOIGHT-KAMPFF EMPATHY TEST', 44, 14, 7, { full: true, shadow: 0 });

      // 1. Real-Time FLI-Style 16-Color Multicolor Plasma (160x200 double-wide pixels)
      const ramp = [0, 6, 4, 2, 8, 10, 7, 3, 14, 6];
      const t1 = (t * 48) | 0;
      const t2 = (t * 31) | 0;
      const t3 = (t * 23) | 0;

      for (let y = 0; y < 200; y++) {
        const sy = SIN256[(y * 2 + t2) & 255];
        const rowBase = (y + vic.SY) * vic.W + vic.SX;
        for (let mx = 0; mx < 160; mx++) {
          const sx = SIN256[(mx * 3 + t1) & 255];
          const sd = SIN256[((mx + y) * 2 - t3) & 255];
          const sr = SIN256[((mx - y) * 2 + t1) & 255];
          const val = (sx + sy + sd + sr + 4) * 0.125; // 0..1
          const c = vic.ditherRamp(ramp, val, mx, y);
          vic.fb[rowBase + mx * 2] = c;
          vic.fb[rowBase + mx * 2 + 1] = c;
        }
      }

      // 2. Iconic Blade Runner Reflection Eye in center (cx=160, cy=82)
      const cx = 160;
      const cy = 82;
      const eyeRx = 78;
      const eyeRy = 38;
      // Reactive pupil radius driven by SID filter cutoff + beat!
      const pupilR = 11 + fltNorm * 9 + telem.kick * 4;
      const irisR = 33;

      for (let y = cy - eyeRy - 3; y <= cy + eyeRy + 3; y++) {
        const dy = y - cy;
        for (let x = cx - eyeRx - 3; x <= cx + eyeRx + 3; x++) {
          const dx = x - cx;
          // Almond eye contour: y^2 / ry^2 + x^2 / rx^2 <= 1 with pinched corners
          const nx = dx / eyeRx;
          const maxEy = eyeRy * Math.max(0, 1 - nx * nx);
          const absDy = Math.abs(dy);
          if (absDy > maxEy + 2.5) continue;

          if (absDy > maxEy) {
            // Dark eyelid outline & lashes
            vic.pset(x, y, 0);
            continue;
          }

          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < pupilR) {
            // Deep black pupil with animated city fireball reflection!
            const reflDx = dx - 4;
            const reflDy = dy + 3;
            const flameFlicker = Math.sin(gt * 14 + dx * 0.6) * 2;
            if (Math.abs(reflDx) < 5 && reflDy > -5 && reflDy < 5 + flameFlicker * 0.4) {
              vic.pset(x, y, reflDy < 0 ? 7 : 10);
            } else if (dx > -7 && dx < -4 && dy > -6 && dy < -3) {
              vic.pset(x, y, 1); // Cornea specular glint
            } else {
              vic.pset(x, y, 0);
            }
          } else if (dist < irisR) {
            // Radial fibrous Blade Runner amber/cyan iris
            const ang = Math.atan2(dy, dx);
            const fiber = Math.sin(ang * 22 + t * 1.4) * 0.5 + 0.5;
            const ring = (dist - pupilR) / (irisR - pupilR);
            const irisRamp = [0, 9, 8, 10, 7, 3, 1];
            const shade = Math.min(0.92, (1 - Math.abs(ring - 0.45) * 1.3) * 0.75 + fiber * 0.35);
            vic.pset(x, y, vic.ditherRamp(irisRamp, shade, x, y));
          } else if (dist < irisR + 2.2) {
            vic.pset(x, y, 0); // Limbal ring
          } else {
            // Shaded sclera (curved shadow near upper lid)
            const lidShade = (dy < -maxEy * 0.45) ? 11 : (Math.abs(nx) > 0.72 ? 12 : 15);
            vic.pset(x, y, lidShade);
          }
        }
      }

      // 3. Voight-Kampff Reticle & Live SID-Driven Telemetry Corners
      // Crosshair brackets around the eye
      vic.drawLine(76, 40, 92, 40, 3);  vic.drawLine(76, 40, 76, 52, 3);
      vic.drawLine(244, 40, 228, 40, 3); vic.drawLine(244, 40, 244, 52, 3);
      vic.drawLine(76, 124, 92, 124, 3); vic.drawLine(76, 124, 76, 112, 3);
      vic.drawLine(244, 124, 228, 124, 3); vic.drawLine(244, 124, 244, 112, 3);

      // Top-left & top-right telemetry readout boxes
      vic.fillRect(6, 6, 98, 30, 0);
      C64.drawText(vic, 'VK-MK4 SCAN', 10, 10, 3);
      C64.drawText(vic, 'IRIS:' + String(Math.round(pupilR * 4.5)).padStart(3, '0'), 10, 22, 7);

      vic.fillRect(228, 6, 86, 30, 0);
      C64.drawText(vic, 'EMPATHY', 232, 10, 10);
      for (let i = 0; i < 3; i++) {
        const env = telem.voices[i] ? telem.voices[i].env : 0;
        vic.fillRect(232, 20 + i * 4, Math.floor(env * 76), 2, i === 0 ? 3 : (i === 1 ? 7 : 10));
      }

      // 4. Classic Amiga/C64 DYCP Wavy Scroller across the bottom third!
      C64.drawDYCP(vic, this.vkScrollText, t * 92, 152, 16, 0.032, t * 4.2, {
        scale: 2,
        rasterColors: [1, 3, 14, 6, 14, 3, 1, 7, 10, 2, 10, 7, 1, 3, 14, 1],
        shadow: 0
      });

      // Bottom border digi caption if speaking
      if (telem.digi) {
        C64.drawText(vic, '[$D418 DIGI]: VOIGHT KAMPFF TEST.', 64, 248, 7, { full: true, shadow: 0 });
      } else {
        C64.drawText(vic, 'FLI 16-COL PLASMA + DYCP SCROLLER', 60, 248, 14, { full: true, shadow: 0 });
      }
    }

    // =========================================================================
    // SCENE 3: ORIGAMI UNICORN <-> ELECTRIC SHEEP (3D VECTOR ENGINE + MORPH)
    // =========================================================================
    renderOrigami3D(vic, t, gt, patIdx, rowIdx, telem) {
      vic.clear(0);

      // 1. Undulating Amiga/C64 Copper/Raster Bars weaving full-width behind 3D!
      const bars = [
        { y: 136 + Math.sin(t * 1.9) * 86,       cols: [0, 6, 14, 3, 1, 3, 14, 6, 0] },
        { y: 136 + Math.sin(t * 1.9 + 1.3) * 86, cols: [0, 4, 2, 10, 7, 10, 2, 4, 0] },
        { y: 136 + Math.sin(t * 1.9 + 2.6) * 86, cols: [0, 9, 8, 7, 1, 7, 8, 9, 0] }
      ];
      for (let i = 0; i < bars.length; i++) {
        vic.drawRasterBar(bars[i].y, bars[i].cols, true);
      }

      // 2. 3D Starfield flying toward camera (speed reactive to music beat)
      const starSpeed = 1.15 + telem.kick * 0.9;
      for (let i = 0; i < this.stars3D.length; i++) {
        const st = this.stars3D[i];
        const z = ((st.z - t * starSpeed) % 4.5 + 4.5) % 4.5 + 0.18;
        const sx = 160 + (st.x / z) * 0.55;
        const sy = 100 + (st.y / z) * 0.55;
        if (sx >= 0 && sx < 320 && sy >= 0 && sy < 200) {
          const col = z < 1.1 ? 1 : (z < 2.2 ? 3 : (z < 3.3 ? 14 : 11));
          vic.pset(sx, sy, col);
          if (z < 0.9) vic.pset(sx + 1, sy, col);
        }
      }

      // 3. Morph Factor between Origami Unicorn (0) and Electric Sheep (1)
      // 0..14s: Origami Unicorn | 14..18.5s: Smooth 3D Morph! | 18.5..38.4s: Electric Sheep (+ wireframe climax)
      let morph = 0;
      if (t > 14.0 && t < 18.5) {
        const u = (t - 14.0) / 4.5;
        morph = u * u * (3 - 2 * u); // smoothstep
      } else if (t >= 18.5) {
        morph = 1;
      }

      // Rotation angles (showcase proud side profile + graceful 3D tumble)
      const rotY = t * 0.72 + Math.sin(t * 0.4) * 0.35;
      const rotX = -0.22 + Math.sin(t * 0.55) * 0.24;
      const rotZ = Math.sin(t * 0.42) * 0.10;
      const cosY = Math.cos(rotY), sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX), sinX = Math.sin(rotX);
      const cosZ = Math.cos(rotZ), sinZ = Math.sin(rotZ);

      const scale = 58 + telem.kick * 4.5;
      const camDist = 6.2;

      // Transform morphed vertices
      const nVerts = MESH_UNICORN.verts.length;
      const proj = new Array(nVerts);
      const world = new Array(nVerts);

      for (let i = 0; i < nVerts; i++) {
        const u = MESH_UNICORN.verts[i];
        const s = MESH_SHEEP.verts[i];
        let x = u[0] + (s[0] - u[0]) * morph;
        let y = u[1] + (s[1] - u[1]) * morph;
        let z = u[2] + (s[2] - u[2]) * morph;

        // Rotate Y
        let x1 = x * cosY - z * sinY;
        let z1 = x * sinY + z * cosY;
        // Rotate X
        let y2 = y * cosX - z1 * sinX;
        let z2 = y * sinX + z1 * cosX;
        // Rotate Z
        let x3 = x1 * cosZ - y2 * sinZ;
        let y3 = x1 * sinZ + y2 * cosZ;

        world[i] = [x3, y3, z2];
        const invZ = scale / (camDist - z2);
        proj[i] = [160 + x3 * invZ * 2.2, 102 - y3 * invZ * 2.2, z2];
      }

      // Light direction (normalized)
      const lx = 0.48, ly = 0.65, lz = 0.59;
      const ramp = morph < 0.5 ? C64.RAMPS.origamiIce : C64.RAMPS.sheepGold;
      const faces = MESH_UNICORN.faces;
      const drawList = [];

      for (let i = 0; i < faces.length; i++) {
        const [ia, ib, ic] = faces[i];
        const pA = proj[ia], pB = proj[ib], pC = proj[ic];

        // 2D Backface culling (screen-space signed area)
        const cross2D = (pB[0] - pA[0]) * (pC[1] - pA[1]) - (pB[1] - pA[1]) * (pC[0] - pA[0]);
        if (cross2D >= 0) continue;

        // 3D Face normal for Lambert shading
        const wA = world[ia], wB = world[ib], wC = world[ic];
        const ux = wB[0] - wA[0], uy = wB[1] - wA[1], uz = wB[2] - wA[2];
        const vx = wC[0] - wA[0], vy = wC[1] - wA[1], vz = wC[2] - wA[2];
        let nx = uy * vz - uz * vy;
        let ny = uz * vx - ux * vz;
        let nz = ux * vy - uy * vx;
        const nLen = Math.hypot(nx, ny, nz) || 1;
        nx /= nLen; ny /= nLen; nz /= nLen;

        const diff = Math.max(0.08, Math.min(1.0, (nx * lx + ny * ly + nz * lz) * 0.65 + 0.42));
        const avgZ = (wA[2] + wB[2] + wC[2]) / 3;
        drawList.push({ pts: [pA, pB, pC], z: avgZ, light: diff });
      }

      // Painter's algorithm (back-to-front Z sort)
      drawList.sort((a, b) => a.z - b.z);

      const wireBoost = patIdx === 14; // Final bar wireframe+glenz highlight!
      for (let i = 0; i < drawList.length; i++) {
        const f = drawList[i];
        const scaled = f.light * (ramp.length - 1);
        const i0 = Math.min(ramp.length - 2, Math.floor(scaled));
        const dither = Math.floor((scaled - i0) * 16);
        vic.fillPolygon(f.pts, ramp[i0], ramp[i0 + 1], dither);

        // Crisp origami fold crease edges / electric wireframe climax
        if (wireBoost || morph < 0.25) {
          const edgeCol = wireBoost ? 3 : 1;
          vic.drawLine(f.pts[0][0], f.pts[0][1], f.pts[1][0], f.pts[1][1], edgeCol);
          vic.drawLine(f.pts[1][0], f.pts[1][1], f.pts[2][0], f.pts[2][1], edgeCol);
        }
      }

      // Crackling Electric Cyan Lightning Arcs around the Electric Sheep!
      if (morph > 0.55) {
        const numArcs = 5;
        const frameSeed = ((gt * 18) | 0);
        for (let a = 0; a < numArcs; a++) {
          const v1 = proj[(frameSeed * 7 + a * 19) % nVerts];
          const v2 = proj[(frameSeed * 13 + a * 29 + 7) % nVerts];
          const mx = (v1[0] + v2[0]) * 0.5 + Math.sin(gt * 35 + a) * 14;
          const my = (v1[1] + v2[1]) * 0.5 + Math.cos(gt * 29 + a) * 14;
          vic.drawLine(v1[0], v1[1], mx, my, a % 2 === 0 ? 3 : 1);
          vic.drawLine(mx, my, v2[0], v2[1], 3);
        }
      }

      // Top & Bottom Border Tech Labels
      const label = morph < 0.1
        ? 'MODEL: ORIGAMI UNICORN // 120 TRIS'
        : (morph < 0.9 ? 'REAL-TIME 3D VERTEX MORPHING...' : 'MODEL: ELECTRIC SHEEP // 50HZ 3D');
      C64.drawText(vic, 'PART III // 6502 VECTOR 3D ENGINE', 58, 12, 3, { full: true, shadow: 0 });
      C64.drawText(vic, label, Math.floor((384 - label.length * 8) / 2), 248, 7, { full: true, shadow: 0 });
      if (telem.digi) {
        C64.drawText(vic, 'DO ANDROIDS DREAM OF ELECTRIC SHEEP?', 16, 184, 1, { shadow: 0 });
      }
    }

    // =========================================================================
    // SCENE 4: NEXUS-6 WARPING TUNNEL + 32-SPRITE MULTIPLEXER SNAKE
    // =========================================================================
    renderNexusTunnel(vic, t, gt, patIdx, rowIdx, telem) {
      vic.clear(0);

      // 1. Precomputed Polar-LUT Tunnel (160x100 -> 2x2 C64 multicolor blocks)
      const speed = Math.floor(t * 74);
      const rot = Math.floor(t * 28 + Math.sin(t * 1.1) * 18);
      const shiftX = Math.round(Math.sin(t * 1.3) * 18);
      const shiftY = Math.round(Math.cos(t * 0.95) * 11);

      // Dynamic palette ramp shifts on each pattern!
      const palCycle = (patIdx - 15) % 3;
      const tunRamp = palCycle === 0
        ? C64.RAMPS.noirCyan
        : (palCycle === 1 ? C64.RAMPS.cyberNeon : C64.RAMPS.fireGold);

      const W = vic.W;
      const sx = vic.SX;
      const sy = vic.SY;
      const fb = vic.fb;
      const tW = this.tunW;
      const tH = this.tunH;
      const angLUT = this.tunAngle;
      const depLUT = this.tunDepth;
      const fogLUT = this.tunFog;
      const tex = this.tunTex;
      const beatBright = telem.kick * 0.22;

      for (let y = 0; y < tH; y++) {
        const ly = Math.max(0, Math.min(tH - 1, y + shiftY));
        const lutRow = ly * tW;
        const r0 = (sy + y * 2) * W + sx;
        const r1 = r0 + W;
        for (let x = 0; x < tW; x++) {
          const lx = Math.max(0, Math.min(tW - 1, x + shiftX));
          const li = lutRow + lx;
          const u = (angLUT[li] + rot) & 63;
          const v = (depLUT[li] + speed) & 63;
          const shade = Math.min(1, tex[(v << 6) | u] * fogLUT[li] + beatBright * fogLUT[li]);
          const col = vic.ditherRamp(tunRamp, shade, x, y);
          const px = x * 2;
          fb[r0 + px] = col;
          fb[r0 + px + 1] = col;
          fb[r1 + px] = col;
          fb[r1 + px + 1] = col;
        }
      }

      // 2. 32-SPRITE MULTIPLEXER SNAKE (breaking the 8-sprite VIC-II limit via Raster IRQ!)
      const orbs = [];
      const orbCount = 32;
      for (let i = 0; i < orbCount; i++) {
        const p = t * 2.1 - i * 0.17;
        const ox = 160 + Math.sin(p * 1.4) * 108 + Math.cos(p * 2.3) * 28;
        const oy = 100 + Math.cos(p * 1.8) * 68 + Math.sin(p * 1.1) * 18;
        const oz = Math.sin(p * 1.1 + i * 0.2); // -1..1 depth
        orbs.push({ x: ox - 7, y: oy - 7, z: oz, idx: i });
      }
      orbs.sort((a, b) => a.z - b.z);

      const orbPalCyan = { '1': 6, '2': 14, '3': 3, '4': 1 };
      const orbPalGold = { '1': 2, '2': 8,  '3': 7, '4': 1 };
      for (let i = 0; i < orbs.length; i++) {
        const o = orbs[i];
        const pal = (o.idx & 1) === 0 ? orbPalCyan : orbPalGold;
        C64.drawSprite(vic, C64.SPRITES.ORB, o.x, o.y, pal);
      }

      // 3. Top & Bottom Border Live SID Voice Raster Equalizer Bars
      for (let v = 0; v < 3; v++) {
        const env = telem.voices[v] ? telem.voices[v].env : 0;
        const barW = Math.floor(env * 100);
        const col = v === 0 ? 3 : (v === 1 ? 7 : 10);
        vic.fillRect(32 + v * 112, 244, barW, 6, col, true);
        vic.fillRect(32 + v * 112, 252, barW, 2, 1, true);
      }

      C64.drawText(vic, 'PART IV // NEXUS-6 TUNNEL + 32X SPRITE MUX', 24, 13, 7, { full: true, shadow: 0 });
      C64.drawText(vic, 'V1:BASS       V2:DRUMS      V3:SYNC LEAD', 32, 258, 15, { full: true, shadow: 0 });

      if (telem.digi) {
        vic.fillRect(46, 88, 228, 22, 0);
        C64.drawText(vic, 'MORE HUMAN THAN HUMAN.', 72, 95, 7, { shadow: 2 });
      }
    }

    // =========================================================================
    // SCENE 5: TEARS IN RAIN — TECH-TECH LOGO, ASCENDING DOVE & GREETINGS
    // =========================================================================
    renderTearsInRain(vic, t, gt, patIdx, rowIdx, telem) {
      vic.clear(0);

      // Subtle periodic distant lightning flash in midnight clouds
      const flashCycle = (t + 2.5) % 9.5;
      const lightning = (flashCycle < 0.14 || (flashCycle > 0.22 && flashCycle < 0.30)) ? 1 : 0;

      // 1. Stormy Midnight Rain Sky (deep noir blue / grey / lightning highlight)
      const skyRamp = lightning ? [6, 14, 15, 1] : [0, 0, 6, 11, 14];
      for (let y = 0; y < 156; y++) {
        const cloud = Math.sin(y * 0.06 + t * 0.4) * 0.12 + (y / 156) * 0.55;
        const row = (y + vic.SY) * vic.W + vic.SX;
        for (let x = 0; x < 320; x++) {
          const w = cloud + Math.sin(x * 0.025 + t * 0.35) * 0.12;
          vic.fb[row + x] = vic.ditherRamp(skyRamp, Math.max(0, Math.min(0.95, w)), x, y);
        }
      }

      // 2. Classic C64 TECH-TECH ($D016) Sine-Wave Distorted Logo ("ELECTRIC SHEEP")
      const logo = this.logoBitmap;
      const logoBaseX = Math.floor((320 - logo.w) / 2);
      const logoBaseY = 16;
      const logoColors = [1, 3, 14, 6, 14, 3, 1, 15, 12, 15, 1, 3, 14, 3];
      // Tech-Tech wave amplitude settles gracefully during the spoken monologue
      const waveAmp = patIdx >= 24 ? 4 : 11;

      for (let ly = 0; ly < logo.h; ly++) {
        // Authentic scanline-by-scanline horizontal scroll shift!
        const dx = Math.round(Math.sin(t * 2.8 + ly * 0.14) * waveAmp);
        const col = logoColors[(ly + Math.floor(t * 10)) % logoColors.length];
        const py = logoBaseY + ly;
        const rowOff = ly * logo.w;
        for (let lx = 0; lx < logo.w; lx++) {
          if (logo.data[rowOff + lx]) {
            const px = logoBaseX + lx + dx;
            vic.pset(px + 1, py + 1, 0);
            vic.pset(px, py, col);
          }
        }
      }

      // 3. Distant City Glow & Wet Rooftop Silhouette + Kneeling Replicant Silhouette
      vic.fillRect(0, 156, 320, 44, 0);
      // Distant amber/cyan horizon glow behind rooftop
      for (let x = 0; x < 320; x += 6) {
        const bh = 8 + ((x * 17) % 22);
        vic.fillRect(x, 156 - bh, 5, bh, lightning ? 11 : 0);
        if ((x % 18) === 0) vic.pset(x + 2, 156 - bh + 3, 8);
      }
      // Wet rooftop parapet ledge with glistening cyan rain highlight
      vic.fillRect(0, 166, 320, 34, 0);
      vic.fillRect(0, 166, 320, 1, 14);
      vic.fillRect(0, 167, 320, 1, 6);

      // Lone kneeling figure silhouette on left rooftop edge (homage to Roy Batty)
      const rx = 68, ry = 166;
      vic.fillCircle(rx + 6, ry - 26, 4, 0);          // Head bowed slightly
      vic.fillRect(rx + 1, ry - 21, 11, 14, 0);       // Broad trenchcoat shoulders
      vic.fillRect(rx - 3, ry - 8, 18, 9, 0);         // Kneeling coat base
      // Subtle cyan rain rim-light on shoulder & head
      vic.pset(rx + 9, ry - 29, 3);
      vic.pset(rx + 11, ry - 21, 3);
      vic.pset(rx + 11, ry - 17, 14);

      // 4. Ascending White Dove (launches from rooftop during the emotional climax!)
      if (t > 12.0) {
        const dt = t - 12.0;
        const doveX = rx + 12 + dt * 11.5;
        const doveY = ry - 22 - dt * 5.8 - Math.sin(dt * 1.4) * 8;
        if (doveX < 330 && doveY > -16) {
          const frame = Math.floor(gt * 8) % C64.SPRITES.DOVE.length;
          const dovePal = { '1': 1, '2': 15, '3': 7 };
          C64.drawSprite(vic, C64.SPRITES.DOVE[frame], doveX, doveY, dovePal);
          // Soft fading luminous trail droplets
          for (let s = 1; s <= 4; s++) {
            vic.pset(doveX - s * 7, doveY + 4 + ((s * 3) & 3), s < 3 ? 3 : 14);
          }
        }
      }

      // 5. Heavy Diagonal Rain + Rooftop Splashes
      for (let i = 0; i < this.rain.length; i++) {
        const r = this.rain[i];
        const rxp = ((r.x - t * r.speed * 18) % 340 + 340) % 340 - 10;
        const ryp = ((r.y + t * r.speed * 48) % 175 + 175) % 175 - 5;
        const col = lightning ? 1 : r.col;
        vic.drawLine(rxp, ryp, rxp - 2, ryp + r.len, col);
        if (ryp > 158 && ryp < 166) {
          vic.pset(rxp - 2, 165, 3);
          vic.pset(rxp, 164, 15);
        }
      }

      // 6. Poetic Monologue Caption during Pattern 24-26 (synced with $D418 4-bit Digi!)
      if (patIdx >= 24) {
        const line1 = '"ALL THOSE MOMENTS WILL BE LOST';
        const line2 = ' IN TIME, LIKE TEARS IN RAIN."';
        C64.drawText(vic, line1, 36, 108, 1, { shadow: 0 });
        C64.drawText(vic, line2, 40, 122, 3, { shadow: 0 });
      } else {
        C64.drawText(vic, 'TIME ENOUGH TO DREAM...', 68, 114, 15, { shadow: 0 });
      }

      // 7. Top Border Title & Open Bottom Border Classic Greetings Scroller
      C64.drawText(vic, 'PART V // TEARS IN RAIN - FINALE', 64, 13, 3, { full: true, shadow: 0 });
      vic.drawRasterBar(239, [0, 6, 14, 3, 14, 6, 0], true);
      C64.drawDYCP(vic, this.greetingsText, t * 76, 248, 3, 0.025, t * 3.0, {
        scale: 2,
        full: true,
        rasterColors: [1, 3, 14, 15, 1, 7, 3, 14, 1, 3, 15, 1, 3, 14, 6, 14],
        shadow: 0
      });
    }
  }

  C64.DemoScenes = DemoScenes;
})(window);
