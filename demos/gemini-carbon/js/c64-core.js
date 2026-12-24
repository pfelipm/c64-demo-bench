/**
 * ELECTRIC SHEEP // 6510
 * VIC-II Hardware Framebuffer, Colodore 16-Color Palette,
 * 8x8 C64 Character/PETSCII ROM, Dithering & Sprite/Polygon Primitives.
 * Zero external dependencies.
 */
(function () {
  'use strict';

  // Full visible PAL VIC-II canvas including opened borders:
  // 320x200 active area + 32px left/right border + 36px top/bottom border = 384x272
  const FB_W = 384;
  const FB_H = 272;
  const INNER_X = 32;
  const INNER_Y = 36;
  const INNER_W = 320;
  const INNER_H = 200;

  // Authentic Colodore / Pepto PAL C64 16-color palette
  const PALETTE_RGB = [
    [0x00, 0x00, 0x00], // 0: Black
    [0xff, 0xff, 0xff], // 1: White
    [0x81, 0x33, 0x38], // 2: Red
    [0x75, 0xce, 0xc8], // 3: Cyan
    [0x8e, 0x3c, 0x97], // 4: Purple
    [0x56, 0xac, 0x4d], // 5: Green
    [0x2e, 0x2c, 0x9b], // 6: Blue
    [0xed, 0xf1, 0x71], // 7: Yellow
    [0x8e, 0x50, 0x29], // 8: Orange
    [0x55, 0x38, 0x00], // 9: Brown
    [0xc4, 0x6c, 0x71], // 10: Light Red (Pink)
    [0x4a, 0x4a, 0x4a], // 11: Dark Grey
    [0x7b, 0x7b, 0x7b], // 12: Medium Grey
    [0xa9, 0xff, 0x9f], // 13: Light Green
    [0x70, 0x6d, 0xeb], // 14: Light Blue
    [0xb2, 0xb2, 0xb2]  // 15: Light Grey
  ];

  // Brightness-sorted C64 luminance ramps (authentic scene fade tables!)
  const RAMP_GREY = [0, 11, 6, 12, 14, 15, 3, 1];
  const RAMP_WARM = [0, 9, 2, 8, 10, 15, 7, 1];
  const RAMP_CYBER = [0, 6, 11, 4, 14, 12, 3, 1];
  const RAMP_FIRE = [0, 9, 2, 8, 10, 7, 13, 1];

  // Detect endianness and precompute Uint32 ABGR values for direct ImageData writes
  const PALETTE_U32 = new Uint32Array(16);
  const PALETTE_HEX = [];
  (function initPalette() {
    const buf = new ArrayBuffer(4);
    const u8 = new Uint8Array(buf);
    const u32 = new Uint32Array(buf);
    for (let i = 0; i < 16; i++) {
      const [r, g, b] = PALETTE_RGB[i];
      u8[0] = r;
      u8[1] = g;
      u8[2] = b;
      u8[3] = 255;
      PALETTE_U32[i] = u32[0];
      PALETTE_HEX.push(
        '#' +
          r.toString(16).padStart(2, '0') +
          g.toString(16).padStart(2, '0') +
          b.toString(16).padStart(2, '0')
      );
    }
  })();

  // 4x4 Bayer matrix (0..15) for authentic C64 multicolor ordered dithering
  const BAYER4 = [
     0,  8,  2, 10,
    12,  4, 14,  6,
     3, 11,  1,  9,
    15,  7, 13,  5
  ];

  // Complete 8x8 C64-style Bitmap Font & PETSCII Graphic Set
  // Each glyph is 8 bytes (bit 7 = leftmost pixel, bit 0 = rightmost pixel)
  const FONT_HEX = {
    ' ': '0000000000000000',
    '!': '1818181800001800',
    '"': '6666660000000000',
    '#': '6666ff66ff666600',
    '$': '183e603c067c1800',
    '%': '62660c1830664600',
    '&': '3c663c3867663b00',
    "'": '1818300000000000',
    '(': '0c18303030180c00',
    ')': '30180c0c0c183000',
    '*': '00663cff3c660000',
    '+': '0018187e18180000',
    ',': '0000000000181830',
    '-': '0000007e00000000',
    '.': '0000000000181800',
    '/': '0003060c18306000',
    '0': '3c666e7666663c00',
    '1': '1838181818187e00',
    '2': '3c66060c30607e00',
    '3': '3c66061c06663c00',
    '4': '060e1e667f060600',
    '5': '7e607c0606663c00',
    '6': '3c66607c66663c00',
    '7': '7e660c1818181800',
    '8': '3c66663c66663c00',
    '9': '3c66663e06663c00',
    ':': '0000180000180000',
    ';': '0000180000181830',
    '<': '0e18306030180e00',
    '=': '00007e007e000000',
    '>': '70180c060c187000',
    '?': '3c66060c18001800',
    '@': '3c666e6e60623c00',
    'A': '183c667e66666600',
    'B': '7c66667c66667c00',
    'C': '3c66606060663c00',
    'D': '786c6666666c7800',
    'E': '7e60607860607e00',
    'F': '7e60607860606000',
    'G': '3c66606e66663c00',
    'H': '6666667e66666600',
    'I': '3c18181818183c00',
    'J': '1e0c0c0c0c6c3800',
    'K': '666c7870786c6600',
    'L': '6060606060607e00',
    'M': '63777f6b63636300',
    'N': '66767e7e6e666600',
    'O': '3c66666666663c00',
    'P': '7c66667c60606000',
    'Q': '3c666666663c0e00',
    'R': '7c66667c786c6600',
    'S': '3c66603c06663c00',
    'T': '7e18181818181800',
    'U': '6666666666663c00',
    'V': '66666666663c1800',
    'W': '6363636b7f776300',
    'X': '66663c183c666600',
    'Y': '6666663c18181800',
    'Z': '7e060c1830607e00',
    '[': '3c30303030303c00',
    '\\': '006030180c060300',
    ']': '3c0c0c0c0c0c3c00',
    '^': '183c661818181800',
    '_': '000000000000ff00',
    'Ä': '66003c667e666600',
    'Ö': '66003c6666663c00',
    'Ü': '6600666666663c00',
    'Á': '0e18003c667e6600',
    'É': '0e18007e60787e00',
    'Í': '0c18003c18183c00',
    'Ó': '0e18003c66663c00',
    'Ú': '0e18006666663c00',
    'Ñ': '366c00767e6e6600',
    '¿': '1800183060663c00',
    '¡': '1800181818181800',
    // PETSCII special graphic symbols mapped to private chars \uE000..\uE013
    '\uE000': 'ffffffffffffffff', // Full solid block (reverse space)
    '\uE001': 'aa55aa55aa55aa55', // 50% checkerboard dither
    '\uE002': '8822882288228822', // 25% sparse dither
    '\uE003': 'f0f0f0f000000000', // Top-left quadrant
    '\uE004': '0f0f0f0f00000000', // Top-right quadrant
    '\uE005': '00000000f0f0f0f0', // Bottom-left quadrant
    '\uE006': '000000000f0f0f0f', // Bottom-right quadrant
    '\uE007': 'f0f0f0f00f0f0f0f', // Checkerboard 4x4 quadrants
    '\uE008': '80c0e0f0f8fcfeff', // PETSCII lower-left triangle
    '\uE009': 'ff7f3f1f0f070301', // PETSCII upper-right triangle
    '\uE00A': '0103070f1f3f7fff', // PETSCII lower-right triangle
    '\uE00B': 'fefcf8f0e0c08000', // PETSCII upper-left triangle
    '\uE00C': '8142241818244281', // PETSCII diagonal X cross
    '\uE00D': '181818ff18181818', // PETSCII + cross line
    '\uE00E': '0066ff7f7f3e1c08', // PETSCII Heart
    '\uE00F': '10387cfe7c381000', // PETSCII Diamond
    '\uE010': 'ffff000000000000', // Top horizontal bar
    '\uE011': '000000000000ffff', // Bottom horizontal bar
    '\uE012': 'c0c0c0c0c0c0c0c0', // Left vertical bar
    '\uE013': '1824428181422418'  // PETSCII circle/ring
  };

  // Pre-decode font glyphs into Uint8Array(8) for instant pixel lookup
  const GLYPHS = new Map();
  for (const ch in FONT_HEX) {
    const hex = FONT_HEX[ch];
    const rows = new Uint8Array(8);
    for (let r = 0; r < 8; r++) {
      rows[r] = parseInt(hex.slice(r * 2, r * 2 + 2), 16);
    }
    GLYPHS.set(ch, rows);
  }

  function getGlyph(ch) {
    return GLYPHS.get(ch) || GLYPHS.get(ch.toUpperCase()) || GLYPHS.get(' ');
  }

  class VIC2 {
    constructor(canvas) {
      this.canvas = canvas;
      this.canvas.width = FB_W;
      this.canvas.height = FB_H;
      this.ctx = canvas.getContext('2d', { alpha: false });
      this.ctx.imageSmoothingEnabled = false;

      this.imageData = this.ctx.createImageData(FB_W, FB_H);
      this.u32 = new Uint32Array(this.imageData.data.buffer);
      // Color index buffer (0..15) so post-effects/collisions/rasters can inspect C64 color IDs
      this.idxBuf = new Uint8Array(FB_W * FB_H);

      // Per-scanline border color table ($D020 per rasterline 0..271) & background ($D021)
      this.borderRaster = new Uint8Array(FB_H);
      this.bgRaster = new Uint8Array(FB_H);
      this.topBottomOpen = false;
      this.sideBordersOpen = false;
    }

    resetRasters(borderCol = 14, bgCol = 6) {
      this.borderRaster.fill(borderCol & 15);
      this.bgRaster.fill(bgCol & 15);
    }

    clear(bgCol = 0, borderCol = 0) {
      const b = borderCol & 15;
      const bg = bgCol & 15;
      this.idxBuf.fill(bg);
      if (!this.topBottomOpen || !this.sideBordersOpen) {
        // Fill screen with background inside active window, border outside
        for (let y = 0; y < FB_H; y++) {
          const rowOff = y * FB_W;
          const inY = this.topBottomOpen || (y >= INNER_Y && y < INNER_Y + INNER_H);
          if (!inY) {
            this.idxBuf.fill(b, rowOff, rowOff + FB_W);
          } else if (!this.sideBordersOpen) {
            this.idxBuf.fill(b, rowOff, rowOff + INNER_X);
            this.idxBuf.fill(b, rowOff + INNER_X + INNER_W, rowOff + FB_W);
          }
        }
      }
    }

    clearWithRasterTables() {
      for (let y = 0; y < FB_H; y++) {
        const rowOff = y * FB_W;
        const bCol = this.borderRaster[y] & 15;
        const bgCol = this.bgRaster[y] & 15;
        const inY = this.topBottomOpen || (y >= INNER_Y && y < INNER_Y + INNER_H);
        if (!inY) {
          this.idxBuf.fill(bCol, rowOff, rowOff + FB_W);
        } else if (!this.sideBordersOpen) {
          this.idxBuf.fill(bCol, rowOff, rowOff + INNER_X);
          this.idxBuf.fill(bgCol, rowOff + INNER_X, rowOff + INNER_X + INNER_W);
          this.idxBuf.fill(bCol, rowOff + INNER_X + INNER_W, rowOff + FB_W);
        } else {
          this.idxBuf.fill(bgCol, rowOff, rowOff + FB_W);
        }
      }
    }

    // Apply VIC-II hardware border mask AFTER drawing inner screen (when borders are closed)
    enforceClosedBorders() {
      if (this.topBottomOpen && this.sideBordersOpen) return;
      for (let y = 0; y < FB_H; y++) {
        const rowOff = y * FB_W;
        const bCol = this.borderRaster[y] & 15;
        const inY = this.topBottomOpen || (y >= INNER_Y && y < INNER_Y + INNER_H);
        if (!inY) {
          this.idxBuf.fill(bCol, rowOff, rowOff + FB_W);
        } else if (!this.sideBordersOpen) {
          this.idxBuf.fill(bCol, rowOff, rowOff + INNER_X);
          this.idxBuf.fill(bCol, rowOff + INNER_X + INNER_W, rowOff + FB_W);
        }
      }
    }

    // Plot single hires pixel in full 384x272 coordinate space
    pset(x, y, col) {
      const ix = x | 0;
      const iy = y | 0;
      if (ix < 0 || ix >= FB_W || iy < 0 || iy >= FB_H) return;
      this.idxBuf[iy * FB_W + ix] = col & 15;
    }

    // Plot C64 Multicolor double-wide pixel (2x1 physical pixels, snapped to even X)
    mset(x, y, col) {
      const ix = (x | 0) & ~1;
      const iy = y | 0;
      if (ix < 0 || ix >= FB_W - 1 || iy < 0 || iy >= FB_H) return;
      const c = col & 15;
      const off = iy * FB_W + ix;
      this.idxBuf[off] = c;
      this.idxBuf[off + 1] = c;
    }

    // Plot inner 320x200 coordinate hires pixel
    psetInner(x, y, col) {
      const ix = x | 0;
      const iy = y | 0;
      if (ix < 0 || ix >= INNER_W || iy < 0 || iy >= INNER_H) return;
      this.idxBuf[(iy + INNER_Y) * FB_W + (ix + INNER_X)] = col & 15;
    }

    // Plot inner 160x200 multicolor pixel (mx in 0..159, my in 0..199)
    psetMCM(mx, my, col) {
      const ix = mx | 0;
      const iy = my | 0;
      if (ix < 0 || ix >= 160 || iy < 0 || iy >= 200) return;
      const c = col & 15;
      const off = (iy + INNER_Y) * FB_W + INNER_X + (ix << 1);
      this.idxBuf[off] = c;
      this.idxBuf[off + 1] = c;
    }

    // Plot ordered-dithered multicolor pixel between colA and colB (ratio t in 0..1)
    psetMCMDither(mx, my, colA, colB, t) {
      const ix = mx | 0;
      const iy = my | 0;
      if (ix < 0 || ix >= 160 || iy < 0 || iy >= 200) return;
      const threshold = BAYER4[((iy & 3) << 2) | (ix & 3)] / 16;
      const c = (t > threshold ? colB : colA) & 15;
      const off = (iy + INNER_Y) * FB_W + INNER_X + (ix << 1);
      this.idxBuf[off] = c;
      this.idxBuf[off + 1] = c;
    }

    // Plot dithered pixel along a C64 color ramp array for smooth 8-color gradients (v in 0..1)
    psetMCMRamp(mx, my, ramp, v) {
      const ix = mx | 0;
      const iy = my | 0;
      if (ix < 0 || ix >= 160 || iy < 0 || iy >= 200) return;
      const clamped = v <= 0 ? 0 : v >= 1 ? 0.9999 : v;
      const scaled = clamped * (ramp.length - 1);
      const idx = scaled | 0;
      const frac = scaled - idx;
      const threshold = BAYER4[((iy & 3) << 2) | (ix & 3)] / 16;
      const c = ramp[frac > threshold ? idx + 1 : idx] & 15;
      const off = (iy + INNER_Y) * FB_W + INNER_X + (ix << 1);
      this.idxBuf[off] = c;
      this.idxBuf[off + 1] = c;
    }

    // Fast horizontal span in full 384x272 coordinates
    hline(x0, x1, y, col) {
      const iy = y | 0;
      if (iy < 0 || iy >= FB_H) return;
      let a = Math.max(0, Math.min(x0 | 0, x1 | 0));
      let b = Math.min(FB_W - 1, Math.max(x0 | 0, x1 | 0));
      if (a > b) return;
      const off = iy * FB_W;
      this.idxBuf.fill(col & 15, off + a, off + b + 1);
    }

    // Filled rectangle in full 384x272 coordinates
    fillRect(x, y, w, h, col) {
      const x0 = Math.max(0, x | 0);
      const y0 = Math.max(0, y | 0);
      const x1 = Math.min(FB_W, (x + w) | 0);
      const y1 = Math.min(FB_H, (y + h) | 0);
      const c = col & 15;
      for (let py = y0; py < y1; py++) {
        this.idxBuf.fill(c, py * FB_W + x0, py * FB_W + x1);
      }
    }

    // Bresenham line (hires or multicolor double-pixel)
    line(x0, y0, x1, y1, col, multicolor = false) {
      let ax = x0 | 0;
      let ay = y0 | 0;
      const bx = x1 | 0;
      const by = y1 | 0;
      const dx = Math.abs(bx - ax);
      const sx = ax < bx ? 1 : -1;
      const dy = -Math.abs(by - ay);
      const sy = ay < by ? 1 : -1;
      let err = dx + dy;
      while (true) {
        if (multicolor) this.mset(ax, ay, col);
        else this.pset(ax, ay, col);
        if (ax === bx && ay === by) break;
        const e2 = err << 1;
        if (e2 >= dy) {
          err += dy;
          ax += sx;
        }
        if (e2 <= dx) {
          err += dx;
          ay += sy;
        }
      }
    }

    // Scanline-filled triangle with optional dithered two-tone or Glenz XOR/blend table!
    fillTriangle(x0, y0, x1, y1, x2, y2, colA, colB = colA, ditherRatio = 0, glenzMap = null) {
      // Sort vertices by Y ascending
      let vx0 = x0, vy0 = y0;
      let vx1 = x1, vy1 = y1;
      let vx2 = x2, vy2 = y2;
      if (vy0 > vy1) { [vx0, vx1] = [vx1, vx0]; [vy0, vy1] = [vy1, vy0]; }
      if (vy1 > vy2) { [vx1, vx2] = [vx2, vx1]; [vy1, vy2] = [vy2, vy1]; }
      if (vy0 > vy1) { [vx0, vx1] = [vx1, vx0]; [vy0, vy1] = [vy1, vy0]; }

      const iy0 = Math.max(0, Math.ceil(vy0));
      const iy2 = Math.min(FB_H - 1, Math.floor(vy2));
      if (iy0 > iy2 || vy2 - vy0 < 0.5) return;

      for (let y = iy0; y <= iy2; y++) {
        const secondHalf = y > vy1 || vy1 === vy0;
        const segH = secondHalf ? (vy2 - vy1) : (vy1 - vy0);
        if (segH === 0) continue;
        const alpha = (y - vy0) / (vy2 - vy0);
        const beta = (y - (secondHalf ? vy1 : vy0)) / segH;
        let ax = vx0 + (vx2 - vx0) * alpha;
        let bx = secondHalf
          ? vx1 + (vx2 - vx1) * beta
          : vx0 + (vx1 - vx0) * beta;
        if (ax > bx) { const t = ax; ax = bx; bx = t; }
        const startX = Math.max(0, Math.ceil(ax));
        const endX = Math.min(FB_W - 1, Math.floor(bx));
        const rowOff = y * FB_W;

        if (glenzMap) {
          // Authentic C64 Glenz Vector transparency (remaps underlying color index!)
          for (let x = startX; x <= endX; x++) {
            const cur = this.idxBuf[rowOff + x];
            this.idxBuf[rowOff + x] = glenzMap[cur];
          }
        } else if (colA === colB || ditherRatio <= 0) {
          this.idxBuf.fill(colA & 15, rowOff + startX, rowOff + endX + 1);
        } else {
          const byRow = (y & 3) << 2;
          for (let x = startX; x <= endX; x++) {
            const thr = BAYER4[byRow | ((x >> 1) & 3)] / 16;
            this.idxBuf[rowOff + x] = (ditherRatio > thr ? colB : colA) & 15;
          }
        }
      }
    }

    // Render 8x8 C64 character at full-canvas pixel coordinates (supports scaleX, scaleY, rasterColorFn)
    drawChar(ch, x, y, col, scaleX = 1, scaleY = 1, bgCol = -1, rasterColors = null) {
      const glyph = getGlyph(ch);
      const ix = x | 0;
      const iy = y | 0;
      for (let r = 0; r < 8; r++) {
        const bits = glyph[r];
        for (let sy = 0; sy < scaleY; sy++) {
          const py = iy + r * scaleY + sy;
          if (py < 0 || py >= FB_H) continue;
          const rowOff = py * FB_W;
          const lineCol = rasterColors ? (rasterColors[(r * scaleY + sy) % rasterColors.length] & 15) : (col & 15);
          for (let c = 0; c < 8; c++) {
            const on = (bits & (0x80 >> c)) !== 0;
            if (!on && bgCol < 0) continue;
            const pixCol = on ? lineCol : (bgCol & 15);
            for (let sx = 0; sx < scaleX; sx++) {
              const px = ix + c * scaleX + sx;
              if (px >= 0 && px < FB_W) {
                this.idxBuf[rowOff + px] = pixCol;
              }
            }
          }
        }
      }
    }

    // Render string in 40x25 C64 character grid or arbitrary pixel coordinates
    drawText(str, x, y, col, scaleX = 1, scaleY = 1, bgCol = -1, rasterColors = null) {
      const step = 8 * scaleX;
      for (let i = 0; i < str.length; i++) {
        this.drawChar(str[i], x + i * step, y, col, scaleX, scaleY, bgCol, rasterColors);
      }
    }

    drawTextCentered(str, y, col, scaleX = 1, scaleY = 1, bgCol = -1, rasterColors = null) {
      const w = str.length * 8 * scaleX;
      const x = ((FB_W - w) >> 1);
      this.drawText(str, x, y, col, scaleX, scaleY, bgCol, rasterColors);
    }

    // Per-column Sine-Wave Scroller (authentic C64 smooth pixel + Y-sine scroller!)
    drawSineScroller(text, scrollPx, baseY, amp, freq, phase, scale = 2, rasterColors = null, shadowCol = -1) {
      const charW = 8 * scale;
      const totalW = text.length * charW;
      const normScroll = ((scrollPx % totalW) + totalW) % totalW;
      const firstChar = Math.floor(normScroll / charW);
      const subOffset = Math.floor(normScroll % charW);

      for (let screenX = -subOffset, ci = 0; screenX < FB_W + charW; screenX += charW, ci++) {
        const ch = text[(firstChar + ci) % text.length];
        if (ch === ' ') continue;
        const glyph = getGlyph(ch);
        for (let c = 0; c < 8; c++) {
          for (let sx = 0; sx < scale; sx++) {
            const px = screenX + c * scale + sx;
            if (px < 0 || px >= FB_W) continue;
            const yOff = Math.round(Math.sin(px * freq + phase) * amp);
            for (let r = 0; r < 8; r++) {
              if ((glyph[r] & (0x80 >> c)) === 0) continue;
              for (let sy = 0; sy < scale; sy++) {
                const rowIdx = r * scale + sy;
                const py = baseY + yOff + rowIdx;
                const cIdx = rasterColors
                  ? rasterColors[rowIdx % rasterColors.length] & 15
                  : 1;
                if (shadowCol >= 0 && py + scale >= 0 && py + scale < FB_H) {
                  this.idxBuf[(py + scale) * FB_W + px] = shadowCol & 15;
                }
                if (py >= 0 && py < FB_H) {
                  this.idxBuf[py * FB_W + px] = cIdx;
                }
              }
            }
          }
        }
      }
    }

    // Draw a C64 Multicolor Sprite (12x21 double-wide pixels = 24x21 physical, optional 2x expansion)
    // pattern: array of 21 strings, each 12 chars: '.' transparent, '1' mc0, '2' mainCol, '3' mc1
    drawMCMSprite(pattern, x, y, mainCol, mc0, mc1, expandX = 1, expandY = 1) {
      const ix = x | 0;
      const iy = y | 0;
      const pw = 2 * expandX;
      const ph = expandY;
      for (let row = 0; row < pattern.length; row++) {
        const line = pattern[row];
        for (let col = 0; col < line.length; col++) {
          const code = line[col];
          if (code === '.' || code === ' ') continue;
          const c = code === '0' ? 0 : code === '1' ? mc0 : code === '3' ? mc1 : mainCol;
          for (let dy = 0; dy < ph; dy++) {
            const py = iy + row * ph + dy;
            if (py < 0 || py >= FB_H) continue;
            const rowOff = py * FB_W;
            for (let dx = 0; dx < pw; dx++) {
              const px = ix + col * pw + dx;
              if (px >= 0 && px < FB_W) {
                this.idxBuf[rowOff + px] = c & 15;
              }
            }
          }
        }
      }
    }

    // Draw 1:1 square-pixel multi-palette C64 sprite (e.g. detailed layered C64 hardware sprite overlay)
    drawColorSprite(pattern, x, y, colorMap, scaleX = 2, scaleY = 2) {
      const ix = x | 0;
      const iy = y | 0;
      for (let row = 0; row < pattern.length; row++) {
        const line = pattern[row];
        for (let col = 0; col < line.length; col++) {
          const code = line[col];
          if (code === '.' || code === ' ') continue;
          const c = colorMap[code];
          if (c === undefined) continue;
          for (let dy = 0; dy < scaleY; dy++) {
            const py = iy + row * scaleY + dy;
            if (py < 0 || py >= FB_H) continue;
            const rowOff = py * FB_W;
            for (let dx = 0; dx < scaleX; dx++) {
              const px = ix + col * scaleX + dx;
              if (px >= 0 && px < FB_W) {
                this.idxBuf[rowOff + px] = c & 15;
              }
            }
          }
        }
      }
    }

    // Flush C64 4-bit color index buffer to RGBA ImageData and blit to Canvas
    present(simulatePALChroma = false) {
      const u32 = this.u32;
      const idx = this.idxBuf;
      const pal = PALETTE_U32;
      const len = FB_W * FB_H;

      if (!simulatePALChroma) {
        for (let i = 0; i < len; i++) {
          u32[i] = pal[idx[i]];
        }
      } else {
        // Authentic PAL VIC-II Luma/Chroma scanline warmth:
        // Slight horizontal chroma blend + odd/even PAL scanline phase shading
        const data = this.imageData.data;
        for (let y = 0; y < FB_H; y++) {
          const rowOff = y * FB_W;
          const scanShade = (y & 1) === 0 ? 1.0 : 0.90;
          let prevR = PALETTE_RGB[idx[rowOff]][0];
          let prevG = PALETTE_RGB[idx[rowOff]][1];
          let prevB = PALETTE_RGB[idx[rowOff]][2];
          for (let x = 0; x < FB_W; x++) {
            const c = PALETTE_RGB[idx[rowOff + x]];
            // Subtle 18% horizontal PAL color bleed (makes C64 dithering melt into rich gradients!)
            const r = ((c[0] * 0.82 + prevR * 0.18) * scanShade) | 0;
            const g = ((c[1] * 0.82 + prevG * 0.18) * scanShade) | 0;
            const b = ((c[2] * 0.82 + prevB * 0.18) * scanShade) | 0;
            prevR = c[0];
            prevG = c[1];
            prevB = c[2];
            const di = (rowOff + x) << 2;
            data[di] = r;
            data[di + 1] = g;
            data[di + 2] = b;
            data[di + 3] = 255;
          }
        }
      }
      this.ctx.putImageData(this.imageData, 0, 0);
    }
  }

  window.E64 = window.E64 || {};
  window.E64.VIC2 = VIC2;
  window.E64.CONST = {
    FB_W,
    FB_H,
    INNER_X,
    INNER_Y,
    INNER_W,
    INNER_H,
    PALETTE_RGB,
    PALETTE_HEX,
    PALETTE_U32,
    RAMP_GREY,
    RAMP_WARM,
    RAMP_CYBER,
    RAMP_FIRE,
    BAYER4
  };
})();
