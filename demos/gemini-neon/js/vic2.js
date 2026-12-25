(function (global) {
  'use strict';

  const C64 = (global.C64Demo = global.C64Demo || {});

  // Authentic Colodore 16-color VIC-II PAL palette (by Pepto)
  const PALETTE_HEX = [
    '#000000', // 0  Black
    '#ffffff', // 1  White
    '#813338', // 2  Red
    '#75cec8', // 3  Cyan
    '#8e3c97', // 4  Purple
    '#56ac4d', // 5  Green
    '#2e2c9b', // 6  Blue
    '#edf171', // 7  Yellow
    '#8e5029', // 8  Orange
    '#553800', // 9  Brown
    '#c46c71', // 10 Light Red
    '#4a4a4a', // 11 Dark Grey
    '#7b7b7b', // 12 Medium Grey
    '#a9ff9f', // 13 Light Green
    '#706deb', // 14 Light Blue
    '#b2b2b2'  // 15 Light Grey
  ];

  // Precomputed little-endian ABGR Uint32 values for instant ImageData blit
  const PALETTE_U32 = new Uint32Array(16);
  for (let i = 0; i < 16; i++) {
    const hex = PALETTE_HEX[i];
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    PALETTE_U32[i] = (255 << 24) | (b << 16) | (g << 8) | r;
  }

  // Ordered 4x4 Bayer matrix (0..15) for authentic C64 FLI/dithered gradients
  const BAYER4 = new Uint8Array([
     0,  8,  2, 10,
    12,  4, 14,  6,
     3, 11,  1,  9,
    15,  7, 13,  5
  ]);

  // Curated C64 Blade Runner / Demoscene color ramps (dark -> bright)
  const RAMPS = {
    noirCyan:   [0, 6, 11, 14, 12, 3, 15, 1],
    fireGold:   [0, 9, 2, 8, 10, 7, 1],
    cyberNeon:  [0, 6, 4, 2, 10, 3, 1],
    silverRain: [0, 11, 12, 15, 1],
    plasmaFLI:  [0, 6, 14, 4, 2, 8, 10, 7, 1, 3, 13, 5, 11, 12, 15, 1],
    origamiIce: [6, 14, 12, 3, 15, 1],
    sheepGold:  [9, 8, 10, 7, 15, 1]
  };

  class VICII {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d', { alpha: false });
      this.ctx.imageSmoothingEnabled = false;

      // Full PAL visible area including borders
      this.W = 384;
      this.H = 272;
      // Standard 320x200 inner VIC-II screen coordinates
      this.SX = 32;
      this.SY = 36;
      this.SW = 320;
      this.SH = 200;

      canvas.width = this.W;
      canvas.height = this.H;

      this.fb = new Uint8Array(this.W * this.H);
      this.imageData = this.ctx.createImageData(this.W, this.H);
      this.u32 = new Uint32Array(this.imageData.data.buffer);
    }

    clear(col) {
      this.fb.fill(col & 15);
    }

    clearScreen(col) {
      const c = col & 15;
      const fb = this.fb;
      const W = this.W;
      const x0 = this.SX;
      const x1 = x0 + this.SW;
      for (let y = this.SY; y < this.SY + this.SH; y++) {
        fb.fill(c, y * W + x0, y * W + x1);
      }
    }

    fillBorder(col) {
      const c = col & 15;
      const fb = this.fb;
      const W = this.W;
      // Top & bottom border
      fb.fill(c, 0, this.SY * W);
      fb.fill(c, (this.SY + this.SH) * W, this.H * W);
      // Left & right border
      const rx = this.SX + this.SW;
      for (let y = this.SY; y < this.SY + this.SH; y++) {
        const row = y * W;
        fb.fill(c, row, row + this.SX);
        fb.fill(c, row + rx, row + W);
      }
    }

    // Set pixel in full PAL coordinates (0..383, 0..271)
    psetFull(x, y, col) {
      if (x < 0 || x >= this.W || y < 0 || y >= this.H) return;
      this.fb[(y | 0) * this.W + (x | 0)] = col & 15;
    }

    // Set pixel in inner 320x200 screen coordinates (clipped to border)
    pset(x, y, col) {
      if (x < 0 || x >= this.SW || y < 0 || y >= this.SH) return;
      this.fb[((y | 0) + this.SY) * this.W + ((x | 0) + this.SX)] = col & 15;
    }

    // Multicolor C64 double-wide pixel (160x200 coordinate space)
    psetMC(mx, my, col) {
      if (mx < 0 || mx >= 160 || my < 0 || my >= 200) return;
      const c = col & 15;
      const idx = ((my | 0) + this.SY) * this.W + ((mx | 0) * 2 + this.SX);
      this.fb[idx] = c;
      this.fb[idx + 1] = c;
    }

    // Dithered ramp color selector for smooth 16-color shading
    ditherRamp(ramp, t, x, y) {
      if (t <= 0) return ramp[0];
      const maxIdx = ramp.length - 1;
      if (t >= 1) return ramp[maxIdx];
      const scaled = t * maxIdx;
      const i0 = scaled | 0;
      const frac = scaled - i0;
      const threshold = BAYER4[((y & 3) << 2) | (x & 3)] / 16;
      return frac > threshold ? ramp[i0 + 1] : ramp[i0];
    }

    fillRect(x, y, w, h, col, fullFrame = false) {
      const c = col & 15;
      const fb = this.fb;
      const W = this.W;
      let x0 = x | 0;
      let y0 = y | 0;
      let x1 = (x + w) | 0;
      let y1 = (y + h) | 0;
      if (fullFrame) {
        if (x0 < 0) x0 = 0;
        if (y0 < 0) y0 = 0;
        if (x1 > W) x1 = W;
        if (y1 > this.H) y1 = this.H;
      } else {
        x0 += this.SX;
        x1 += this.SX;
        y0 += this.SY;
        y1 += this.SY;
        if (x0 < this.SX) x0 = this.SX;
        if (y0 < this.SY) y0 = this.SY;
        if (x1 > this.SX + this.SW) x1 = this.SX + this.SW;
        if (y1 > this.SY + this.SH) y1 = this.SY + this.SH;
      }
      if (x0 >= x1 || y0 >= y1) return;
      for (let yy = y0; yy < y1; yy++) {
        fb.fill(c, yy * W + x0, yy * W + x1);
      }
    }

    // Draw full-width or screen-width raster bar centered at y
    drawRasterBar(yCenter, colors, fullWidth = true) {
      const fb = this.fb;
      const W = this.W;
      const startY = (yCenter - (colors.length >> 1)) | 0;
      const x0 = fullWidth ? 0 : this.SX;
      const x1 = fullWidth ? W : this.SX + this.SW;
      const minY = fullWidth ? 0 : this.SY;
      const maxY = fullWidth ? this.H : this.SY + this.SH;
      for (let i = 0; i < colors.length; i++) {
        const yy = startY + i;
        if (yy >= minY && yy < maxY) {
          fb.fill(colors[i] & 15, yy * W + x0, yy * W + x1);
        }
      }
    }

    // Bresenham line in inner 320x200 coordinates
    drawLine(x0, y0, x1, y1, col) {
      x0 |= 0; y0 |= 0; x1 |= 0; y1 |= 0;
      const c = col & 15;
      let dx = Math.abs(x1 - x0);
      let dy = -Math.abs(y1 - y0);
      const sx = x0 < x1 ? 1 : -1;
      const sy = y0 < y1 ? 1 : -1;
      let err = dx + dy;
      const fb = this.fb;
      const W = this.W;
      const ox = this.SX;
      const oy = this.SY;

      while (true) {
        if (x0 >= 0 && x0 < 320 && y0 >= 0 && y0 < 200) {
          fb[(y0 + oy) * W + (x0 + ox)] = c;
        }
        if (x0 === x1 && y0 === y1) break;
        const e2 = err << 1;
        if (e2 >= dy) { err += dy; x0 += sx; }
        if (e2 <= dx) { err += dx; y0 += sy; }
      }
    }

    // Scanline polygon rasterizer with authentic C64 2-color Bayer dithering
    fillPolygon(pts, colA, colB, ditherLevel) {
      const n = pts.length;
      if (n < 3) return;
      let minY = 200;
      let maxY = -1;
      for (let i = 0; i < n; i++) {
        const y = pts[i][1];
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
      const yStart = Math.max(0, Math.ceil(minY));
      const yEnd = Math.min(199, Math.floor(maxY));
      if (yStart > yEnd) return;

      const fb = this.fb;
      const W = this.W;
      const ox = this.SX;
      const oy = this.SY;
      const cA = colA & 15;
      const cB = (colB !== undefined ? colB : colA) & 15;
      const dither = ditherLevel || 0;
      const xs = [];

      for (let y = yStart; y <= yEnd; y++) {
        xs.length = 0;
        const sy = y + 0.5;
        for (let i = 0, j = n - 1; i < n; j = i++) {
          const yi = pts[i][1];
          const yj = pts[j][1];
          if ((yi <= sy && yj > sy) || (yj <= sy && yi > sy)) {
            const xi = pts[i][0];
            const xj = pts[j][0];
            xs.push(xi + ((sy - yi) * (xj - xi)) / (yj - yi));
          }
        }
        if (xs.length < 2) continue;
        xs.sort((a, b) => a - b);
        const row = (y + oy) * W + ox;
        const bRow = (y & 3) << 2;

        for (let k = 0; k < xs.length - 1; k += 2) {
          let x0 = Math.max(0, Math.ceil(xs[k]));
          let x1 = Math.min(319, Math.floor(xs[k + 1]));
          if (x0 > x1) continue;
          if (cA === cB || dither <= 0) {
            fb.fill(cA, row + x0, row + x1 + 1);
          } else if (dither >= 16) {
            fb.fill(cB, row + x0, row + x1 + 1);
          } else {
            for (let x = x0; x <= x1; x++) {
              fb[row + x] = dither > BAYER4[bRow | (x & 3)] ? cB : cA;
            }
          }
        }
      }
    }

    // Draw circle outline or filled with dithered shade
    fillCircle(cx, cy, r, col, fullFrame = false) {
      const r2 = r * r;
      const x0 = Math.floor(cx - r);
      const x1 = Math.ceil(cx + r);
      const y0 = Math.floor(cy - r);
      const y1 = Math.ceil(cy + r);
      for (let y = y0; y <= y1; y++) {
        const dy = y - cy;
        const dy2 = dy * dy;
        for (let x = x0; x <= x1; x++) {
          const dx = x - cx;
          if (dx * dx + dy2 <= r2) {
            if (fullFrame) this.psetFull(x, y, col);
            else this.pset(x, y, col);
          }
        }
      }
    }

    // Blit indexed 16-color framebuffer to canvas
    present() {
      const fb = this.fb;
      const u32 = this.u32;
      const len = fb.length;
      for (let i = 0; i < len; i++) {
        u32[i] = PALETTE_U32[fb[i]];
      }
      this.ctx.putImageData(this.imageData, 0, 0);
    }
  }

  C64.PALETTE_HEX = PALETTE_HEX;
  C64.PALETTE_U32 = PALETTE_U32;
  C64.BAYER4 = BAYER4;
  C64.RAMPS = RAMPS;
  C64.VICII = VICII;
})(window);
