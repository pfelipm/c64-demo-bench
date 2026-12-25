(function (global) {
  'use strict';

  const C64 = (global.C64Demo = global.C64Demo || {});

  // Authentic Commodore 64 PETSCII-style 8x8 uppercase ROM font
  const FONT_8X8 = {
    ' ': [0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00],
    '!': [0x18,0x18,0x18,0x18,0x18,0x00,0x18,0x00],
    '"': [0x66,0x66,0x66,0x00,0x00,0x00,0x00,0x00],
    '#': [0x66,0x66,0xFF,0x66,0xFF,0x66,0x66,0x00],
    '$': [0x18,0x3E,0x60,0x3C,0x06,0x7C,0x18,0x00],
    '%': [0x62,0x64,0x08,0x10,0x26,0x46,0x00,0x00],
    '&': [0x38,0x6C,0x38,0x76,0xDC,0xCC,0x76,0x00],
    "'": [0x18,0x18,0x30,0x00,0x00,0x00,0x00,0x00],
    '(': [0x0C,0x18,0x30,0x30,0x30,0x18,0x0C,0x00],
    ')': [0x30,0x18,0x0C,0x0C,0x0C,0x18,0x30,0x00],
    '*': [0x00,0x66,0x3C,0xFF,0x3C,0x66,0x00,0x00],
    '+': [0x00,0x18,0x18,0x7E,0x18,0x18,0x00,0x00],
    ',': [0x00,0x00,0x00,0x00,0x00,0x18,0x18,0x30],
    '-': [0x00,0x00,0x00,0x7E,0x00,0x00,0x00,0x00],
    '.': [0x00,0x00,0x00,0x00,0x00,0x18,0x18,0x00],
    '/': [0x00,0x06,0x0C,0x18,0x30,0x60,0x00,0x00],
    '0': [0x3C,0x66,0x6E,0x76,0x66,0x66,0x3C,0x00],
    '1': [0x18,0x38,0x18,0x18,0x18,0x18,0x7E,0x00],
    '2': [0x3C,0x66,0x06,0x1C,0x30,0x60,0x7E,0x00],
    '3': [0x7E,0x0C,0x18,0x1C,0x06,0x66,0x3C,0x00],
    '4': [0x0C,0x1C,0x3C,0x6C,0x7E,0x0C,0x0C,0x00],
    '5': [0x7E,0x60,0x7C,0x06,0x06,0x66,0x3C,0x00],
    '6': [0x3C,0x60,0x7C,0x66,0x66,0x66,0x3C,0x00],
    '7': [0x7E,0x66,0x0C,0x18,0x18,0x18,0x18,0x00],
    '8': [0x3C,0x66,0x66,0x3C,0x66,0x66,0x3C,0x00],
    '9': [0x3C,0x66,0x66,0x3E,0x06,0x0C,0x38,0x00],
    ':': [0x00,0x18,0x18,0x00,0x18,0x18,0x00,0x00],
    ';': [0x00,0x18,0x18,0x00,0x18,0x18,0x30,0x00],
    '<': [0x0E,0x18,0x30,0x60,0x30,0x18,0x0E,0x00],
    '=': [0x00,0x00,0x7E,0x00,0x7E,0x00,0x00,0x00],
    '>': [0x70,0x18,0x0C,0x06,0x0C,0x18,0x70,0x00],
    '?': [0x3C,0x66,0x06,0x0C,0x18,0x00,0x18,0x00],
    '@': [0x3C,0x66,0x6E,0x6A,0x6E,0x60,0x3C,0x00],
    'A': [0x18,0x3C,0x66,0x7E,0x66,0x66,0x66,0x00],
    'B': [0x7C,0x66,0x66,0x7C,0x66,0x66,0x7C,0x00],
    'C': [0x3C,0x66,0x60,0x60,0x60,0x66,0x3C,0x00],
    'D': [0x78,0x6C,0x66,0x66,0x66,0x6C,0x78,0x00],
    'E': [0x7E,0x60,0x60,0x78,0x60,0x60,0x7E,0x00],
    'F': [0x7E,0x60,0x60,0x78,0x60,0x60,0x60,0x00],
    'G': [0x3C,0x66,0x60,0x6E,0x66,0x66,0x3E,0x00],
    'H': [0x66,0x66,0x66,0x7E,0x66,0x66,0x66,0x00],
    'I': [0x3C,0x18,0x18,0x18,0x18,0x18,0x3C,0x00],
    'J': [0x1E,0x0C,0x0C,0x0C,0x6C,0x6C,0x38,0x00],
    'K': [0x66,0x6C,0x78,0x70,0x78,0x6C,0x66,0x00],
    'L': [0x60,0x60,0x60,0x60,0x60,0x60,0x7E,0x00],
    'M': [0x63,0x77,0x7F,0x6B,0x63,0x63,0x63,0x00],
    'N': [0x66,0x76,0x7E,0x7E,0x6E,0x66,0x66,0x00],
    'O': [0x3C,0x66,0x66,0x66,0x66,0x66,0x3C,0x00],
    'P': [0x7C,0x66,0x66,0x7C,0x60,0x60,0x60,0x00],
    'Q': [0x3C,0x66,0x66,0x66,0x6A,0x6C,0x36,0x00],
    'R': [0x7C,0x66,0x66,0x7C,0x6C,0x66,0x66,0x00],
    'S': [0x3C,0x66,0x60,0x3C,0x06,0x66,0x3C,0x00],
    'T': [0x7E,0x18,0x18,0x18,0x18,0x18,0x18,0x00],
    'U': [0x66,0x66,0x66,0x66,0x66,0x66,0x3C,0x00],
    'V': [0x66,0x66,0x66,0x66,0x66,0x3C,0x18,0x00],
    'W': [0x63,0x63,0x63,0x6B,0x7F,0x77,0x63,0x00],
    'X': [0x66,0x66,0x3C,0x18,0x3C,0x66,0x66,0x00],
    'Y': [0x66,0x66,0x66,0x3C,0x18,0x18,0x18,0x00],
    'Z': [0x7E,0x06,0x0C,0x18,0x30,0x60,0x7E,0x00],
    '[': [0x3C,0x30,0x30,0x30,0x30,0x30,0x3C,0x00],
    ']': [0x3C,0x0C,0x0C,0x0C,0x0C,0x0C,0x3C,0x00],
    '_': [0x00,0x00,0x00,0x00,0x00,0x00,0x7E,0x00],
    '|': [0x18,0x18,0x18,0x18,0x18,0x18,0x18,0x00]
  };

  function getGlyph(ch) {
    return FONT_8X8[ch.toUpperCase()] || FONT_8X8[' '];
  }

  // Standard 8x8 C64 text (screen or full PAL border coordinates)
  function drawText(vic, text, x, y, col, opts = {}) {
    const scaleX = opts.scaleX || 1;
    const scaleY = opts.scaleY || 1;
    const full = !!opts.full;
    const shadow = opts.shadow !== undefined ? opts.shadow : -1;
    const rasterColors = opts.rasterColors || null;
    const spacing = opts.spacing || 8 * scaleX;
    const put = full ? (px, py, c) => vic.psetFull(px, py, c) : (px, py, c) => vic.pset(px, py, c);

    for (let i = 0; i < text.length; i++) {
      const glyph = getGlyph(text[i]);
      const gx = x + i * spacing;
      if (gx + 8 * scaleX < 0 || gx > (full ? vic.W : vic.SW)) continue;
      for (let row = 0; row < 8; row++) {
        const bits = glyph[row];
        if (!bits) continue;
        for (let b = 0; b < 8; b++) {
          if (bits & (0x80 >> b)) {
            for (let sy = 0; sy < scaleY; sy++) {
              const py = (y + row * scaleY + sy) | 0;
              const rc = rasterColors ? rasterColors[(row * scaleY + sy) % rasterColors.length] : col;
              for (let sx = 0; sx < scaleX; sx++) {
                const px = (gx + b * scaleX + sx) | 0;
                if (shadow >= 0) put(px + 1, py + 1, shadow);
                put(px, py, rc);
              }
            }
          }
        }
      }
    }
  }

  // Classic C64 DYCP (Different Y Character Position) wavy scroller
  function drawDYCP(vic, text, scrollX, baseY, amp, freq, phase, opts = {}) {
    const scale = opts.scale || 2;
    const charW = 8 * scale;
    const raster = opts.rasterColors || [1, 3, 14, 6, 14, 3, 1, 7, 10, 2, 10, 7, 1, 3, 14, 6];
    const shadow = opts.shadow !== undefined ? opts.shadow : 0;
    const full = !!opts.full;
    const put = full ? (px, py, c) => vic.psetFull(px, py, c) : (px, py, c) => vic.pset(px, py, c);
    const maxW = full ? vic.W : vic.SW;

    const totalLen = text.length * charW;
    const offset = ((scrollX % totalLen) + totalLen) % totalLen;
    const firstChar = Math.floor(offset / charW);
    const startX = -(offset % charW);
    const visCount = Math.ceil(maxW / charW) + 2;

    for (let i = 0; i < visCount; i++) {
      const chIdx = (firstChar + i) % text.length;
      const glyph = getGlyph(text[chIdx]);
      const cx = startX + i * charW;
      // Per-column sinusoidal wave for buttery Amiga/C64 DYCP feel
      for (let b = 0; b < 8; b++) {
        const colX = cx + b * scale;
        if (colX + scale < 0 || colX >= maxW) continue;
        const dy = Math.round(Math.sin(phase + colX * freq) * amp);
        for (let row = 0; row < 8; row++) {
          if (!(glyph[row] & (0x80 >> b))) continue;
          for (let sy = 0; sy < scale; sy++) {
            const py = (baseY + dy + row * scale + sy) | 0;
            const c = raster[(row * scale + sy) % raster.length];
            for (let sx = 0; sx < scale; sx++) {
              const px = (colX + sx) | 0;
              if (shadow >= 0) put(px + 1, py + 1, shadow);
              put(px, py, c);
            }
          }
        }
      }
    }
  }

  // Pixel-art sprites (C64-style 24x21 / custom multi-color)
  // Police Spinner (20x9, '.' transparent, '1' dark hull, '2' mid hull, '3' cyan glow, '4' headlight yellow, '5' red tail)
  const SPRITE_SPINNER = [
    '......22222.........',
    '....223333222.......',
    '..2111333311122.....',
    '.5111222222211144...',
    '551222111122221144..',
    '..11111111111111....',
    '....33....33........'
  ];

  // Animated White Dove (4 frames, 16x12, '.' transparent, '1' white, '2' light grey, '3' yellow beak)
  const SPRITE_DOVE = [
    [
      '....11..........',
      '...1111.........',
      '..111211........',
      '...11111111.....',
      '.....11111113...',
      '..1111111111....',
      '.121111222......',
      '122...122.......',
      '................'
    ],
    [
      '................',
      '................',
      '.....1111.......',
      '...11111111.....',
      '..11111111113...',
      '11211111111.....',
      '22..11222.......',
      '.....122........',
      '................'
    ],
    [
      '................',
      '................',
      '................',
      '....111111......',
      '..11111111113...',
      '.1211111111.....',
      '12..11122.......',
      '....1122........',
      '...122..........'
    ],
    [
      '................',
      '....111.........',
      '...11211........',
      '...11111111.....',
      '..11111111113...',
      '.121111111......',
      '....1222........',
      '................',
      '................'
    ]
  ];

  // 14x14 Shaded Specular Orb for the 32-Sprite Multiplexer Snake
  const SPRITE_ORB = [
    '....111111....',
    '..1122222211..',
    '.122333322221.',
    '.123443322221.',
    '12234432222111',
    '12233322221111',
    '12222222211111',
    '12222222111111',
    '12222211111111',
    '11222111111111',
    '.111111111111.',
    '.111111111111.',
    '..1111111111..',
    '....111111....'
  ];

  function drawSprite(vic, rows, x, y, paletteMap, opts = {}) {
    const flipX = !!opts.flipX;
    const scaleX = opts.scaleX || 1;
    const scaleY = opts.scaleY || 1;
    const full = !!opts.full;
    const put = full ? (px, py, c) => vic.psetFull(px, py, c) : (px, py, c) => vic.pset(px, py, c);
    const h = rows.length;
    const w = rows[0].length;
    for (let ry = 0; ry < h; ry++) {
      const line = rows[ry];
      for (let rx = 0; rx < w; rx++) {
        const ch = line[flipX ? w - 1 - rx : rx];
        if (ch === '.' || ch === ' ') continue;
        const col = paletteMap[ch];
        if (col === undefined) continue;
        for (let sy = 0; sy < scaleY; sy++) {
          for (let sx = 0; sx < scaleX; sx++) {
            put((x + rx * scaleX + sx) | 0, (y + ry * scaleY + sy) | 0, col);
          }
        }
      }
    }
  }

  // Generate an offscreen 1-bit pixel logo bitmap for Tech-Tech scanline distortion
  function buildLogoBitmap(lines, scaleX = 2, scaleY = 3) {
    const maxChars = Math.max(...lines.map(l => l.length));
    const w = maxChars * 8 * scaleX;
    const lineH = 8 * scaleY + 4;
    const h = lines.length * lineH;
    const data = new Uint8Array(w * h);

    lines.forEach((line, li) => {
      const padX = Math.floor((w - line.length * 8 * scaleX) / 2);
      const oy = li * lineH;
      for (let ci = 0; ci < line.length; ci++) {
        const glyph = getGlyph(line[ci]);
        for (let r = 0; r < 8; r++) {
          const bits = glyph[r];
          if (!bits) continue;
          for (let b = 0; b < 8; b++) {
            if (!(bits & (0x80 >> b))) continue;
            for (let sy = 0; sy < scaleY; sy++) {
              const py = oy + r * scaleY + sy;
              for (let sx = 0; sx < scaleX; sx++) {
                const px = padX + ci * 8 * scaleX + b * scaleX + sx;
                if (px >= 0 && px < w && py >= 0 && py < h) {
                  data[py * w + px] = 1;
                }
              }
            }
          }
        }
      }
    });
    return { w, h, data };
  }

  C64.FONT_8X8 = FONT_8X8;
  C64.drawText = drawText;
  C64.drawDYCP = drawDYCP;
  C64.drawSprite = drawSprite;
  C64.buildLogoBitmap = buildLogoBitmap;
  C64.SPRITES = {
    SPINNER: SPRITE_SPINNER,
    DOVE: SPRITE_DOVE,
    ORB: SPRITE_ORB
  };
})(window);
