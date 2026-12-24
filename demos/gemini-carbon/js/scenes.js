/**
 * ELECTRIC SHEEP // 6510
 * Multi-Part VIC-II Visual Demo Scenes (Boot + Parts I..V)
 * Strictly renders into the 384x272 16-color Colodore C64 framebuffer.
 */
(function () {
  'use strict';

  const {
    FB_W,
    FB_H,
    INNER_X,
    INNER_Y,
    INNER_W,
    INNER_H,
    RAMP_GREY,
    RAMP_WARM,
    RAMP_CYBER,
    RAMP_FIRE,
    BAYER4
  } = window.E64.CONST;

  // =========================================================================
  // PIXEL-ART C64 MULTICOLOR SPRITES (12x21 double-wide MCM pixels = 24x21)
  // Codes: '.' transparent, '1' mc0, '2' mainCol, '3' mc1
  // =========================================================================

  // Police Spinner flying car (Blade Runner 2019)
  const SPRITE_SPINNER = [
    '....131.....',
    '...12221....',
    '..1233321...',
    '.122222221..',
    '12233333221.',
    '222222222223',
    '112211122113',
    '.111...111..'
  ];

  // C=64 / Nexus-6 Orb Sprite for Multiplexed Border Swarm
  const SPRITE_ORB = [
    '....1111....',
    '..11222211..',
    '.1223322221.',
    '.1231322221.',
    '122332222221',
    '122222222121',
    '122222211221',
    '.1222111221.',
    '.1122222211.',
    '..11122111..',
    '....1111....'
  ];

  // High-Contrast Layered C64 Pixel-Art Cybernetic Electric Sheep (28x20 square 2x2 pixels = 56x40)
  // Palette codes: '0'=Black outline, 'w'=White wool, 'g'=Light Grey wool curl,
  // 'c'=Cyan electric wool spark, 'd'=Dark Grey face/legs, 'm'=Med Grey ear/muzzle, 'y'=Yellow/Cyan LED eye
  const SHEEP_POSE_TROT = [
    '.......0000...0000..........',
    '.....00wwww000wwww00..000...',
    '...00wwcwwwwwwwwwwww00www0..',
    '..00wwwwwwggwwwwwwcwwwwww0..',
    '.00wcwwwwgwwgwwwwwwww000000.',
    '.0wwwwwwwwggwwwwwwww0mmdd00.',
    '00wwgwwwwwwwwwwgwwww0dddydd0',
    '0wwwgwwwwcwwwwgwwgww0dddddd0',
    '00wwwggwwwwwwwwggwww00ddddm0',
    '.0wwwwwwwwgwwwwwwww0..00000.',
    '.00wwgggwwwwgggwww00........',
    '..000wwwwwwwwwwww00.........',
    '....0000dd00000dd00.........',
    '......0dd00..0dd00..........',
    '......0dd0...00dd0..........',
    '.....00dd0....0dd0..........',
    '.....0000.....0000..........'
  ];

  const SHEEP_POSE_LEAP = [
    '.......0000...0000..........',
    '.....00wwww000wwww00..000...',
    '...00wwcwwwwwwwwwwww00www0..',
    '..00wwwwwwggwwwwwwcwwwwww0..',
    '.00wcwwwwgwwgwwwwwwww000000.',
    '.0wwwwwwwwggwwwwwwww0mmdd00.',
    '00wwgwwwwwwwwwwgwwww0dddydd0',
    '0wwwgwwwwcwwwwgwwgww0dddddd0',
    '00wwwggwwwwwwwwggwww00ddddm0',
    '.0wwwwwwwwgwwwwwwww0..00000.',
    '.00wwgggwwwwgggwww00........',
    '..000wwwwwwwwwwww0000.......',
    '...0dd00000000000ddd00......',
    '..0dd00.........000ddd0.....',
    '.00d00.............0000.....'
  ];

  // Ascending White Dove (2 frames of wing flap for Part V "Tears in Rain")
  const SPRITE_DOVE_UP = [
    '..22....22..',
    '.2222..2222.',
    '..22222222..',
    '....222223..',
    '...222222...',
    '..222..22...'
  ];
  const SPRITE_DOVE_DOWN = [
    '............',
    '....2222....',
    '..22222223..',
    '.22222222...',
    '222......22.',
    '2.........2.'
  ];

  // Glenz Vector Color Remap Table (brightens underlying C64 color by 1 step along cyan/white glass!)
  const GLENZ_CYAN_MAP = new Uint8Array([
    6,  // 0 Black -> 6 Blue
    1,  // 1 White -> 1 White
    10, // 2 Red -> 10 Light Red
    1,  // 3 Cyan -> 1 White
    14, // 4 Purple -> 14 Light Blue
    13, // 5 Green -> 13 Light Green
    14, // 6 Blue -> 14 Light Blue
    1,  // 7 Yellow -> 1 White
    7,  // 8 Orange -> 7 Yellow
    8,  // 9 Brown -> 8 Orange
    1,  // 10 Light Red -> 1 White
    14, // 11 Dark Grey -> 14 Light Blue
    3,  // 12 Med Grey -> 3 Cyan
    1,  // 13 Light Green -> 1 White
    3,  // 14 Light Blue -> 3 Cyan
    1   // 15 Light Grey -> 1 White
  ]);

  // =========================================================================
  // 3D MESHES FOR PART III ("NEXUS-6 // AMIGA ENVY")
  // 1. Gaff's Folded Origami Unicorn (Distinct Equine Head/Ears + Slender Contrasting Horn)
  // =========================================================================
  const UNICORN_VERTS = [
    // Body folded diamond prism (0..8)
    [ 0.52,  0.10,  0.00], // 0: chest front
    [ 0.15,  0.22,  0.22], // 1: shoulder L
    [ 0.15,  0.22, -0.22], // 2: shoulder R
    [ 0.10, -0.18,  0.16], // 3: belly front L
    [ 0.10, -0.18, -0.16], // 4: belly front R
    [-0.55,  0.16,  0.18], // 5: hip L
    [-0.55,  0.16, -0.18], // 6: hip R
    [-0.65, -0.12,  0.00], // 7: rump center
    [ 0.00,  0.28,  0.00], // 8: dorsal spine ridge
    // Arched Origami Neck, Poll & Equine Head pointing forward-downward (9..14)
    [ 0.52,  0.74,  0.00], // 9: head poll / crown
    [ 0.36,  0.54,  0.13], // 10: neck mid L
    [ 0.36,  0.54, -0.13], // 11: neck mid R
    [ 1.05,  0.38,  0.00], // 12: muzzle / snout tip (distinctly lower than horn!)
    [ 0.64,  0.48,  0.12], // 13: cheek / jaw L
    [ 0.64,  0.48, -0.12], // 14: cheek / jaw R
    // Slender Long Unicorn Horn Apex (15)
    [ 1.08,  1.15,  0.00], // 15: razor-sharp horn tip
    // Front Origami Legs (16..17)
    [ 0.34, -0.82,  0.13], // 16: front foot L
    [ 0.34, -0.82, -0.13], // 17: front foot R
    // Hind Origami Legs (18..19)
    [-0.58, -0.82,  0.14], // 18: hind foot L
    [-0.58, -0.82, -0.14], // 19: hind foot R
    // Folded Paper Tail (20)
    [-1.06,  0.52,  0.00], // 20: tail tip
    // Folded Origami Ears sweeping back (21..22)
    [ 0.37,  0.91,  0.11], // 21: ear tip L
    [ 0.37,  0.91, -0.11], // 22: ear tip R
    // Lower chin & Compact Forehead Horn Socket (23..28)
    [ 0.96,  0.28,  0.00], // 23: lower muzzle chin
    [ 0.72,  0.60,  0.00], // 24: nose bridge below horn
    [ 0.59,  0.71,  0.00], // 25: horn socket top
    [ 0.69,  0.62,  0.00], // 26: horn socket bottom
    [ 0.64,  0.665, 0.045], // 27: horn socket L
    [ 0.64,  0.665,-0.045]  // 28: horn socket R
  ];

  const UNICORN_FACES = [
    // Body sides & back folds
    [0, 1, 8], [0, 8, 2],
    [1, 5, 8], [2, 8, 6],
    [0, 3, 1], [0, 2, 4],
    [1, 3, 5], [2, 6, 4],
    [3, 7, 5], [4, 6, 7],
    [5, 7, 6],
    // Neck folds
    [0, 10, 1], [0, 2, 11],
    [1, 10, 8], [2, 8, 11],
    [10, 9, 8], [11, 8, 9],
    [0, 13, 10], [0, 11, 14],
    // Folded Origami Ears
    [9, 21, 10], [9, 11, 22],
    // Distinct Equine Head & Tapered Muzzle
    [9, 13, 24], [9, 24, 14],
    [13, 10, 9], [14, 9, 11],
    [24, 13, 12], [24, 12, 14],
    [13, 23, 12], [14, 12, 23],
    [13, 14, 23],
    // Front legs
    [0, 16, 3], [1, 3, 16],
    [0, 4, 17], [2, 17, 4],
    // Hind legs
    [5, 18, 3], [5, 7, 18],
    [6, 4, 19], [6, 19, 7],
    // Tail
    [5, 20, 7], [6, 7, 20], [5, 6, 20],
    // Slender Spiraled Golden-Ivory Horn (indices >= HORN_FACE_START!)
    [25, 15, 27], [25, 28, 15], [27, 15, 26], [28, 26, 15]
  ];
  const HORN_FACE_START = UNICORN_FACES.length - 4;

  // 2. Amiga-Envy Boing Sphere / Geodesic Polyhedron (UV-faceted 8x6 sphere = 96 triangles, classic red/white!)
  const BOING_VERTS = [];
  const BOING_FACES = [];
  (function buildBoingMesh() {
    const rings = 6;
    const segs = 10;
    BOING_VERTS.push([0, 0.95, 0]); // top pole 0
    for (let r = 1; r < rings; r++) {
      const phi = (r / rings) * Math.PI;
      const y = Math.cos(phi) * 0.95;
      const rad = Math.sin(phi) * 0.95;
      for (let s = 0; s < segs; s++) {
        const th = (s / segs) * Math.PI * 2;
        BOING_VERTS.push([Math.cos(th) * rad, y, Math.sin(th) * rad]);
      }
    }
    const botIdx = BOING_VERTS.length;
    BOING_VERTS.push([0, -0.95, 0]); // bottom pole

    // Top cap
    for (let s = 0; s < segs; s++) {
      const ns = (s + 1) % segs;
      BOING_FACES.push({ idx: [0, 1 + s, 1 + ns], checker: (s & 1) });
    }
    // Middle quads -> 2 triangles each
    for (let r = 0; r < rings - 2; r++) {
      const rowA = 1 + r * segs;
      const rowB = 1 + (r + 1) * segs;
      for (let s = 0; s < segs; s++) {
        const ns = (s + 1) % segs;
        const chk = ((r + s) & 1);
        BOING_FACES.push({ idx: [rowA + s, rowB + s, rowB + ns], checker: chk });
        BOING_FACES.push({ idx: [rowA + s, rowB + ns, rowA + ns], checker: chk });
      }
    }
    // Bottom cap
    const lastRow = 1 + (rings - 2) * segs;
    for (let s = 0; s < segs; s++) {
      const ns = (s + 1) % segs;
      BOING_FACES.push({ idx: [lastRow + s, botIdx, lastRow + ns], checker: ((rings - 1 + s) & 1) });
    }
  })();

  // Scroller texts (calibrated so 100% of every message enters from the right edge and finishes cleanly with margin!)
  // Part I (32.0s, scale=2 -> 16px/char, speed=106 px/s): 24 lead spaces + 160 msg chars + 32 trail spaces
  const SCROLLER_PART1 =
    '                        ' +
    '*** LOS ANGELES, NOV 2019 ***  "DO ANDROIDS DREAM OF ELECTRIC SHEEP?" — A C64 TRACKMO TRIBUTE TO PHILIP K. DICK, VANGELIS & THE IMMORTAL 6510 / SID 6581 SCENE!' +
    '                                ';

  // Part V (36.7s before CRT collapse, scale=1 -> 8px/char, speed=84 px/s): 48 lead spaces + 301 msg chars + 64 trail spaces
  const SCROLLER_PART5 =
    '                                                ' +
    'IDEA Y DIRECCIÓN: PABLO FELIP (AKA NEXUS 10) +++ CODE & 6581 VANGELIS SUITE EN HTML5/JS PURO +++ TRIBUTO A BOB YANNES (SID), VANGELIS, PHILIP K. DICK & RIDLEY SCOTT +++ GREETINGS: BOOZE DESIGN * CENSOR DESIGN * CREST * FAIRLIGHT * TRIAD * 1001 CREW * BONZAI * LETHARGY * ARISE * PERFORMERS +++ FIN.' +
    '                                                                ';

  const ASM_LINES = [
    '080D: 78       SEI',
    '080E: A9 35    LDA #$35',
    '0810: 85 01    STA $01',
    '0812: A9 00    LDA #$00',
    '0814: 8D 20 D0 STA $D020',
    '0817: 8D 21 D0 STA $D021',
    '081A: A9 1B    LDA #$1B',
    '081C: 8D 11 D0 STA $D011',
    '081F: A9 8F    LDA #$8F',
    '0821: 8D 18 D4 STA $D418',
    '0824: AD 12 D0 LDA $D012',
    '0827: C9 F9    CMP #$F9',
    '0829: D0 F9    BNE $0824',
    '082B: A9 13    LDA #$13',
    '082D: 8D 11 D0 STA $D011 ;OPEN BORDER!',
    '0830: 20 00 10 JSR $1000 ;SID PLAY',
    '0833: 4C 24 08 JMP $0824 ;PENFIELD #594'
  ];

  // Precomputed Rain Drops for atmospheric scenes
  const RAIN_DROPS = Array.from({ length: 110 }, (_, i) => ({
    x: (i * 73) % FB_W,
    y: (i * 47) % FB_H,
    speed: 3.2 + (i % 4) * 1.1,
    len: 4 + (i % 4) * 2,
    col: i % 3 === 0 ? 3 : i % 2 === 0 ? 14 : 11
  }));

  // Skyline Buildings for Part I
  const MID_TOWERS = [
    { x: 12,  w: 22, h: 68, stack: true },
    { x: 46,  w: 28, h: 54, stack: false },
    { x: 88,  w: 18, h: 74, stack: true },
    { x: 124, w: 32, h: 48, stack: false },
    { x: 172, w: 20, h: 78, stack: true },
    { x: 210, w: 26, h: 58, stack: false },
    { x: 252, w: 20, h: 72, stack: true },
    { x: 292, w: 30, h: 52, stack: false },
    { x: 338, w: 22, h: 66, stack: true }
  ];

  const FRONT_TOWERS = [
    { x: 0,   w: 70, h: 56, sign: 'PENFIELD', col: 3 },
    { x: 84,  w: 64, h: 72, sign: 'NEXUS-6',  col: 10 },
    { x: 162, w: 64, h: 46, sign: 'C= 6510',  col: 7 },
    { x: 240, w: 58, h: 64, sign: 'TYRELL',   col: 3 },
    { x: 312, w: 70, h: 52, sign: 'OFFWORLD', col: 10 },
    { x: 396, w: 70, h: 70, sign: 'SID 6581', col: 7 }
  ];

  class SceneRenderer {
    constructor(vic, sid, director) {
      this.vic = vic;
      this.sid = sid;
      this.director = director;
      this._lastTypedCount = 0;
      this._driveClicked = false;
    }

    render(timeSec) {
      const part = this.director.getPartAt(timeSec);
      const localSec = timeSec - part.startSec;
      const partDur = part.endSec - part.startSec;

      switch (part.id) {
        case 0: this._renderBoot(localSec); break;
        case 1: this._renderPart1(localSec, timeSec); break;
        case 2: this._renderPart2(localSec, timeSec); break;
        case 3: this._renderPart3(localSec, timeSec); break;
        case 4: this._renderPart4(localSec, timeSec); break;
        case 5: this._renderPart5(localSec, timeSec); break;
      }

      // Authentic C64 Venetian Raster Curtain transition between parts 1..5!
      if (part.id >= 1) {
        if (localSec < 0.55) {
          this._drawRasterVenetian(1 - localSec / 0.55);
        } else if (part.id < 5 && partDur - localSec < 0.45) {
          this._drawRasterVenetian(1 - (partDur - localSec) / 0.45);
        }
      }
    }

    // Venetian horizontal raster blind transition (pure C64 $D012 raster split wipe!)
    _drawRasterVenetian(amount) {
      const bandH = 16;
      const closedRows = Math.round(Math.max(0, Math.min(1, amount)) * bandH);
      if (closedRows <= 0) return;
      for (let by = 0; by < FB_H; by += bandH) {
        for (let r = 0; r < closedRows && by + r < FB_H; r++) {
          const edgeCol = r === closedRows - 1 ? 3 : r === closedRows - 2 ? 14 : r === closedRows - 3 ? 6 : 0;
          this.vic.hline(0, FB_W - 1, by + r, edgeCol);
        }
      }
    }

    // Apply $D418 4-Bit Speech Digi Raster Jitter on outer $D020 borders!
    _applyDigiBorderRasters(baseCol = 0) {
      if (!this.sid.sam.active) {
        this.vic.borderRaster.fill(baseCol);
        return;
      }
      const nib = this.sid.sam.d418Register;
      for (let y = 0; y < FB_H; y++) {
        const wave = ((y * 7 + nib * 13) & 15);
        this.vic.borderRaster[y] = wave > 11 ? RAMP_CYBER[nib >> 1] : baseCol;
      }
    }

    // =======================================================================
    // PART 0: C64 COLD RESET -> BASIC V2 -> 1541 FASTLOAD -> EXOMIZER DECRUNCH
    // =======================================================================
    _renderBoot(sec) {
      const vic = this.vic;

      // 0.0s .. 0.38s: Cold power-on DRAM garbage flash
      if (sec < 0.38) {
        this._lastTypedCount = 0;
        this._driveClicked = false;
        vic.topBottomOpen = true;
        vic.sideBordersOpen = true;
        for (let y = 0; y < FB_H; y++) {
          const c = ((y >> 2) + Math.floor(sec * 90)) % 2 === 0 ? 0 : 11;
          vic.hline(0, FB_W - 1, y, c);
        }
        return;
      }

      // 0.38s .. 7.8s: Standard 40x25 C64 BASIC V2 Screen (Borders Closed: 14 Light Blue / 6 Blue)
      if (sec < 7.8) {
        vic.topBottomOpen = false;
        vic.sideBordersOpen = false;
        vic.resetRasters(14, 6);
        vic.clearWithRasterTables();

        const tx = (col) => INNER_X + col * 8;
        const ty = (row) => INNER_Y + row * 8;

        vic.drawText('    **** COMMODORE 64 BASIC V2 ****', tx(0), ty(1), 14);
        vic.drawText(' 64K RAM SYSTEM  38911 BASIC BYTES FREE', tx(0), ty(3), 14);
        vic.drawText('READY.', tx(0), ty(5), 14);

        const cmd1 = 'LOAD"ELECTRIC SHEEP",8,1';
        let cursorCol = 0;
        let cursorRow = 6;

        if (sec >= 1.0) {
          const typed1 = Math.min(cmd1.length, Math.floor((sec - 1.0) * 11.5));
          if (typed1 > this._lastTypedCount && sec < 3.4) {
            this._lastTypedCount = typed1;
            this.sid.triggerSFX('click');
          }
          vic.drawText(cmd1.slice(0, typed1), tx(0), ty(6), 14);
          cursorCol = typed1;
          cursorRow = 6;
        }

        if (sec >= 3.5) {
          if (!this._driveClicked) {
            this._driveClicked = true;
            this.sid.triggerSFX('driveStep');
          }
          vic.drawText('SEARCHING FOR ELECTRIC SHEEP', tx(0), ty(8), 14);
          cursorRow = 9;
          cursorCol = 0;
        }
        if (sec >= 4.5) {
          vic.drawText('LOADING', tx(0), ty(9), 14);
          cursorRow = 10;
        }
        if (sec >= 5.7) {
          vic.drawText('READY.', tx(0), ty(10), 14);
          cursorRow = 11;
        }
        if (sec >= 6.2) {
          const cmd2 = 'RUN';
          const typed2 = Math.min(cmd2.length, Math.floor((sec - 6.2) * 10));
          if (cmd1.length + typed2 > this._lastTypedCount && sec < 6.8) {
            this._lastTypedCount = cmd1.length + typed2;
            this.sid.triggerSFX('click');
          }
          vic.drawText(cmd2.slice(0, typed2), tx(0), ty(11), 14);
          cursorCol = typed2;
          cursorRow = 11;
        }
        if (sec >= 7.1) {
          vic.drawText('SYS 2061 // EXOMIZER DECRUNCH...', tx(0), ty(13), 3);
          cursorRow = 14;
          cursorCol = 0;
        }

        // Authentic 50Hz C64 blinking reverse-video cursor
        if (sec < 7.1 && (Math.floor(sec * 3.2) & 1) === 0) {
          vic.fillRect(tx(cursorCol), ty(cursorRow), 8, 8, 14);
        }
        vic.enforceClosedBorders();
        return;
      }

      // 7.8s .. 9.7s: EXOMIZER FASTLOADER BORDER DECRUNCH!
      if (sec < 9.7) {
        vic.topBottomOpen = false;
        vic.sideBordersOpen = false;
        const seed = Math.floor(sec * 50.125);
        for (let y = 0; y < FB_H; y++) {
          // Classic Exomizer pseudo-random horizontal color bars in $D020
          const h = ((y * 37 + seed * 53) ^ (y >> 1) * 19) & 15;
          vic.borderRaster[y] = h;
          vic.bgRaster[y] = 0;
        }
        vic.clearWithRasterTables();

        // Live unpacking memory hex dump in center
        const progress = Math.min(1, (sec - 7.8) / 1.85);
        const addr = (0x0801 + Math.floor(progress * 0xf7fe)).toString(16).toUpperCase().padStart(4, '0');
        for (let row = 0; row < 22; row++) {
          let line = '';
          for (let col = 0; col < 38; col++) {
            const code = 0xe000 + (((row * 13 + col * 7 + seed) & 15));
            line += (row + col + seed) % 5 === 0 ? String.fromCharCode(code) : ' ';
          }
          vic.drawText(line, INNER_X + 8, INNER_Y + 8 + row * 8, (row + seed) & 15);
        }
        vic.fillRect(INNER_X + 44, INNER_Y + 84, 232, 32, 0);
        vic.drawTextCentered('DECRUNCHING $' + addr + ' -> $FFFE', INNER_Y + 96, 1);
        vic.enforceClosedBorders();
        return;
      }

      // 9.7s .. 11.5s: Vangelis CS-80 Brass Swell Intro Title (Borders SNAP OPEN!)
      vic.topBottomOpen = true;
      vic.sideBordersOpen = true;
      vic.clear(0, 0);

      const t = (sec - 9.7) / 1.8; // 0..1
      const rampIdx = Math.min(RAMP_CYBER.length - 1, Math.floor(t * RAMP_CYBER.length * 1.15));
      const cMain = RAMP_CYBER[rampIdx];
      const cSub = RAMP_CYBER[Math.max(0, rampIdx - 2)];

      // Glowing horizon raster bar opening outward from center
      const barHalfW = Math.floor(Math.min(1, t * 1.4) * (FB_W >> 1));
      const midY = 136;
      if (barHalfW > 2) {
        vic.hline((FB_W >> 1) - barHalfW, (FB_W >> 1) + barHalfW, midY - 2, 6);
        vic.hline((FB_W >> 1) - barHalfW, (FB_W >> 1) + barHalfW, midY - 1, 14);
        vic.hline((FB_W >> 1) - barHalfW, (FB_W >> 1) + barHalfW, midY,     3);
        vic.hline((FB_W >> 1) - barHalfW, (FB_W >> 1) + barHalfW, midY + 1, 14);
        vic.hline((FB_W >> 1) - barHalfW, (FB_W >> 1) + barHalfW, midY + 2, 6);
      }

      vic.drawTextCentered('6510 // 6581 DEMOSCENE PRODUCTION', 92, cSub, 1, 1);
      vic.drawTextCentered('DO ANDROIDS DREAM', 112, cMain, 2, 2);
      vic.drawTextCentered('OF ELECTRIC SHEEP?', 148, cMain, 2, 2);
      vic.drawTextCentered('PAL 50HZ // MOS 6581 SID // OPEN BORDERS', 184, cSub, 1, 1);
    }

    // =======================================================================
    // PART I: LOS ANGELES // NOV 2019 (Parallax Cyberpunk Skyline + Open Borders)
    // =======================================================================
    _renderPart1(sec, globalSec) {
      const vic = this.vic;
      vic.topBottomOpen = true;
      vic.sideBordersOpen = true;
      vic.clear(0, 0);

      const pulse = this.sid.beatPulse;

      // 1. TOP OPENED BORDER: Copper Raster Bar + Swinging Demoscene Logo (y = 3..33)
      const copperCols = [6, 14, 3, 1, 3, 14, 6];
      const barY = 14 + Math.round(Math.sin(sec * 2.6) * 4);
      for (let i = 0; i < copperCols.length; i++) {
        vic.hline(0, FB_W - 1, barY + i, copperCols[i]);
      }
      const swingX = Math.round(Math.sin(sec * 1.7) * 34);
      const logoRaster = [14, 3, 1, 1, 3, 14, 6, 11, 14, 3, 1, 7, 8, 2, 9, 6];
      const logoStr = 'ELECTRIC SHEEP';
      const lx = ((FB_W - logoStr.length * 16) >> 1) + swingX;
      vic.drawText(logoStr, lx + 2, 9, 0, 2, 2);
      vic.drawText(logoStr, lx, 7, 1, 2, 2, -1, logoRaster);

      // 2. POLLUTED TWILIGHT RASTER SKY (y = 36..176)
      const skyRamp = pulse > 0.72
        ? [0, 6, 4, 2, 8, 7]
        : [0, 0, 6, 4, 9, 2, 8];
      for (let my = 0; my < 142; my++) {
        const v = my / 142;
        const scaled = v * (skyRamp.length - 1);
        const idx = scaled | 0;
        const frac = scaled - idx;
        const py = INNER_Y + my;
        const byRow = (my & 3) << 2;
        for (let mx = 0; mx < 192; mx++) {
          const thr = BAYER4[byRow | (mx & 3)] / 16;
          const col = skyRamp[frac > thr ? idx + 1 : idx];
          const px = mx << 1;
          vic.idxBuf[py * FB_W + px] = col;
          vic.idxBuf[py * FB_W + px + 1] = col;
        }
      }

      // Sweeping Tyrell Searchlight beams in the smog
      const beam1X = 192 + Math.sin(sec * 0.65) * 120;
      const beam2X = 192 + Math.cos(sec * 0.52) * 135;
      vic.line(178, 92, beam1X, 36, 4, true);
      vic.line(206, 92, beam2X, 36, 6, true);

      // 3. FAR HORIZON: MASSIVE TYRELL / ROSEN ZIGGURAT PYRAMID (centered, slow parallax)
      const pyrShift = Math.round(Math.sin(sec * 0.25) * 10);
      const pyrCx = 192 + pyrShift;
      const pyrTopY = 78;
      const pyrBotY = 178;
      for (let y = pyrTopY; y < pyrBotY; y++) {
        const prog = (y - pyrTopY) / (pyrBotY - pyrTopY);
        const halfW = 16 + Math.floor(prog * 88);
        const x0 = pyrCx - halfW;
        const x1 = pyrCx + halfW;
        // Dithered dark silhouette with bronze edge buttresses
        vic.hline(x0, x1, y, (y & 3) === 0 ? 9 : 0);
        vic.mset(x0, y, 8);
        vic.mset(x1, y, 9);
        // Glowing golden micro-windows inside the pyramid tiers
        if (y % 5 === 0 && prog > 0.14) {
          for (let wx = x0 + 8; wx < x1 - 8; wx += 8) {
            if (((wx * 13 + y * 7) & 7) < 4) {
              vic.mset(wx, y, ((wx + y) & 4) ? 7 : 8);
            }
          }
        }
      }
      // Blinking red aviation warning beacons atop the twin pyramid towers
      const beaconOn = (Math.floor(sec * 3) & 1) === 0;
      vic.mset(pyrCx - 16, pyrTopY - 2, beaconOn ? 10 : 2);
      vic.mset(pyrCx + 14, pyrTopY - 2, !beaconOn ? 10 : 2);

      // 4. MID LAYER: REFINERY TOWERS & ANIMATED INDUSTRIAL FLAME PLUMES
      const scrollMid = sec * 14;
      for (let i = 0; i < MID_TOWERS.length; i++) {
        const t = MID_TOWERS[i];
        const bx = (((t.x - scrollMid) % 410) + 410) % 410 - 26;
        const by = 178 - t.h;
        vic.fillRect(bx, by, t.w, t.h, 0);
        vic.hline(bx, bx + t.w - 1, by, 11);

        // Windows
        for (let wy = by + 6; wy < 174; wy += 7) {
          for (let wx = bx + 4; wx < bx + t.w - 4; wx += 6) {
            if (((wx + wy + i) & 3) === 0) vic.mset(wx, wy, 9);
          }
        }

        // Refinery Flame Stack!
        if (t.stack) {
          const sx = bx + (t.w >> 1);
          vic.fillRect(sx - 2, by - 12, 4, 12, 11);
          const flareBoost = ((i + Math.floor(sec * 1.5)) % 3 === 0) || pulse > 0.65 ? 1.45 : 0.85;
          const flameH = Math.floor((10 + Math.sin(sec * 13 + i * 2) * 4) * flareBoost);
          for (let fy = 0; fy < flameH; fy++) {
            const prog = fy / flameH;
            const sway = Math.round(Math.sin(sec * 18 + fy * 0.5 + i) * (prog * 3));
            const col = prog < 0.25 ? 1 : prog < 0.55 ? 7 : prog < 0.8 ? 8 : 2;
            const rad = Math.max(1, Math.round((1 - prog * 0.7) * 3));
            vic.hline(sx + sway - rad, sx + sway + rad, by - 13 - fy, col);
          }
        }
      }

      // 5. FOREGROUND LAYER: CYBERPUNK TOWERS & NEON BILLBOARDS
      const scrollFront = sec * 30;
      for (let i = 0; i < FRONT_TOWERS.length; i++) {
        const f = FRONT_TOWERS[i];
        const bx = (((f.x - scrollFront) % 480) + 480) % 480 - 72;
        const by = 192 - f.h;
        vic.fillRect(bx, by, f.w, f.h, 0);
        // Architectural rim lighting
        for (let y = by; y < 192; y++) {
          vic.pset(bx, y, 6);
          vic.pset(bx + f.w - 1, y, 11);
        }
        // Lit windows
        for (let wy = by + 14; wy < 188; wy += 6) {
          for (let wx = bx + 4; wx < bx + f.w - 5; wx += 6) {
            const hash = (i * 17 + wx * 3 + wy * 5) & 7;
            if (hash < 3) vic.mset(wx, wy, hash === 0 ? 3 : 14);
          }
        }
        // Glowing Neon Sign atop building
        const blink = ((Math.floor(sec * 4) + i) % 7) !== 0;
        if (blink && bx > -64 && bx < FB_W) {
          vic.drawText(f.sign, bx + 3, by + 3, f.col, 1, 1);
        }
      }

      // 6. WET BAY / STREET RASTER REFLECTION (y = 192..234)
      for (let ry = 0; ry < 42; ry++) {
        const srcY = Math.max(40, 191 - (ry << 1));
        const destY = 192 + ry;
        const shift = Math.round(Math.sin(ry * 0.65 + sec * 7) * (1 + (ry >> 3)));
        for (let x = 0; x < FB_W; x++) {
          if ((ry & 1) === 1 && ((x + ry) & 3) === 0) {
            vic.idxBuf[destY * FB_W + x] = 6;
          } else {
            const sx = Math.max(0, Math.min(FB_W - 1, x + shift));
            const c = vic.idxBuf[srcY * FB_W + sx];
            // Darken reflection into cool nocturnal water hues
            const darkMap = [0, 3, 9, 14, 6, 6, 0, 8, 9, 0, 2, 0, 6, 3, 6, 14];
            vic.idxBuf[destY * FB_W + x] = darkMap[c];
          }
        }
      }
      vic.hline(0, FB_W - 1, 192, 14);

      // 7. MULTIPLEXED HARDWARE SPRITES: FLYING POLICE SPINNERS CROSSING OPEN BORDERS!
      for (let s = 0; s < 3; s++) {
        const dir = s === 1 ? -1 : 1;
        const speed = 52 + s * 22;
        const rawX = ((sec * speed + s * 145) % 460);
        const spX = dir > 0 ? rawX - 36 : 424 - rawX;
        const spY = 54 + s * 34 + Math.round(Math.sin(sec * 2.4 + s) * 6);
        const strobe = (Math.floor(sec * 10 + s) & 1) ? 2 : 3;
        vic.drawMCMSprite(SPRITE_SPINNER, spX, spY, 12, 11, strobe, 1, 1);
        // Headlight beam
        const hx = dir > 0 ? spX + 24 : spX - 14;
        vic.hline(hx, hx + 12, spY + 5, 1);
        vic.hline(hx - 2, hx + 14, spY + 6, 3);
      }

      // 8. DIAGONAL CYBERPUNK RAIN
      this._drawRain(globalSec, 232);

      // 9. BOTTOM OPENED BORDER: CLASSIC 2x2 SINE-WAVE DEMOSCENE SCROLLER (y = 238..270)
      vic.hline(0, FB_W - 1, 235, 6);
      vic.hline(0, FB_W - 1, 236, 14);
      const scrollerRaster = [6, 14, 3, 1, 1, 3, 14, 15, 7, 8, 2, 9, 6, 14, 3, 1];
      const maxScroll1 = (SCROLLER_PART1.length - 24) * 16;
      vic.drawSineScroller(
        SCROLLER_PART1,
        Math.min(maxScroll1, sec * 106),
        245,
        5,
        0.028,
        sec * 4.2,
        2,
        scrollerRaster,
        6
      );
    }

    // =======================================================================
    // PART II: VOIGT-KAMPFF (Dithered FLI Eye + Amiga-Envy Twister + 4-Bit SAM)
    // =======================================================================
    _renderPart2(sec, globalSec) {
      const vic = this.vic;
      vic.topBottomOpen = true;
      vic.sideBordersOpen = false; // Left/Right borders show authentic $D020 4-bit speech rasters!
      this._applyDigiBorderRasters(0);
      vic.bgRaster.fill(0);
      vic.clearWithRasterTables();

      const speaking = this.sid.sam.active;
      const d418 = this.sid.sam.d418Register;
      const pulse = this.sid.beatPulse;

      // 1. LEFT/CENTER: MULTICOLOR ORDERED-DITHERED VOIGT-KAMPFF EYE (mx = 8..108, my = 22..148)
      const eyeCx = 58;
      const eyeCy = 86;
      // Pupil dilates dynamically on S.A.M. questions & bass heartbeat!
      const pupilRad = 11.5 + pulse * 3.0 + (speaking ? (d418 / 15) * 4.2 : Math.sin(sec * 1.8) * 1.8);
      const irisRad = 29.5;
      const blinkClose = Math.pow(Math.max(0, Math.sin(sec * 0.48 - 1.1)), 28) * 0.82;

      for (let my = 22; my < 150; my++) {
        const dy = (my - eyeCy) * 0.88;
        for (let mx = 6; mx < 110; mx++) {
          const dx = (mx - eyeCx);
          // Almond eye aperture curve
          const normX = dx / 48;
          if (Math.abs(normX) > 1.05) continue;
          const lidArch = Math.max(0, (1 - normX * normX)) * 34 * (1 - blinkClose);

          const distLidTop = dy + lidArch;
          const distLidBot = lidArch - dy * 1.12;

          if (distLidTop < 0 || distLidBot < 0) {
            // Chiaroscuro skin / eyelid folds around eye socket (signed negative distance outside aperture)
            const fold = Math.min(distLidTop, distLidBot);
            if (fold > -16) {
              const archGlow = Math.max(0, 1 - normX * normX * 0.85);
              const shade = Math.max(0, (16 + fold) / 16) * (0.52 - normX * 0.14) * archGlow;
              vic.psetMCMRamp(mx, my, RAMP_WARM, shade);
            }
            continue;
          }

          // Dark eyelash crease at top/bottom lid border
          if (distLidTop < 3.2 || distLidBot < 2.4) {
            vic.psetMCM(mx, my, 0);
            continue;
          }

          const r = Math.hypot(dx * 0.92, dy);
          if (r > irisRad) {
            // Sclera (shaded sphere edge + faint red capillary blush on left/right corners!)
            const edgeDark = Math.max(0, 1 - Math.abs(normX) * 0.85 - (Math.abs(dy) / 36) * 0.35);
            if (Math.abs(normX) > 0.72 && ((mx + my) & 3) === 0) {
              vic.psetMCM(mx, my, 2); // Capillary blush response!
            } else {
              vic.psetMCMRamp(mx, my, RAMP_GREY, 0.25 + edgeDark * 0.55);
            }
          } else if (r > pupilRad) {
            // Detailed Radial-Fiber Iris!
            const ang = Math.atan2(dy, dx);
            const radial = Math.sin(ang * 18 + Math.sin(r * 0.5)) * 0.5 + 0.5;
            const ring = (r - pupilRad) / (irisRad - pupilRad);
            const rimShade = ring > 0.84 ? (1 - ring) * 6 : 1;
            const irisVal = Math.min(1, (0.28 + radial * 0.38 + (1 - ring) * 0.28) * rimShade);
            // Warm amber-cyan Blade Runner replicant tapetum glow!
            const ramp = ((mx + my) & 1) ? RAMP_FIRE : RAMP_CYBER;
            vic.psetMCMRamp(mx, my, ramp, irisVal * 0.78);
          } else {
            // Deep black pupil with flickering industrial flame reflection & specular catchlight!
            const fx = dx + 2;
            const fy = dy - 3;
            const flameW = 5.5 - Math.max(-4, fy) * 0.55;
            const flicker = Math.sin(sec * 19 + fy * 0.7) * 1.4;
            if (fy > -7 && fy < 8 && Math.abs(fx - flicker) < flameW) {
              const heat = 1 - Math.abs(fx - flicker) / Math.max(1, flameW);
              vic.psetMCMRamp(mx, my, RAMP_FIRE, 0.45 + heat * 0.55);
            } else if (dx > -9 && dx < -4 && dy > -10 && dy < -5) {
              // Crisp white corneal catchlight
              vic.psetMCM(mx, my, 1);
            } else {
              vic.psetMCM(mx, my, 0);
            }
          }
        }
      }

      // Voigt-Kampff Optical Reticle & Telemetry Overlay
      const rx = INNER_X + (eyeCx << 1);
      const ry = INNER_Y + eyeCy;
      const boxR = 36 + Math.round(pulse * 4);
      // Corner targeting brackets
      vic.hline(rx - boxR, rx - boxR + 10, ry - boxR, 3);
      vic.hline(rx + boxR - 10, rx + boxR, ry - boxR, 3);
      vic.hline(rx - boxR, rx - boxR + 10, ry + boxR, 3);
      vic.hline(rx + boxR - 10, rx + boxR, ry + boxR, 3);
      vic.line(rx - boxR, ry - boxR, rx - boxR, ry - boxR + 10, 3);
      vic.line(rx + boxR, ry - boxR, rx + boxR, ry - boxR + 10, 3);
      vic.line(rx - boxR, ry + boxR - 10, rx - boxR, ry + boxR, 3);
      vic.line(rx + boxR, ry + boxR - 10, rx + boxR, ry + boxR, 3);

      // 2. RIGHT SIDE (STRETCHING INTO TOP/BOTTOM OPENED BORDERS!):
      // "AMIGA-ENVY" 3D RASTER TWISTER / KEFRENS RIBBON (x = 278..348, y = 4..268)
      const twistCx = 314;
      for (let y = 4; y < FB_H - 4; y++) {
        const twistAngle = sec * 2.7 + y * 0.032 + Math.sin(y * 0.018 - sec * 1.9) * 1.35;
        const wobbleX = Math.sin(y * 0.022 + sec * 3.1) * 9;
        const rad = 22 + Math.sin(y * 0.04 + sec * 2) * 3;

        // 4 corners of the rotating square cross-section at scanline y
        const pts = [
          Math.sin(twistAngle) * rad,
          Math.sin(twistAngle + Math.PI * 0.5) * rad,
          Math.sin(twistAngle + Math.PI) * rad,
          Math.sin(twistAngle + Math.PI * 1.5) * rad
        ];
        const faceCols = [
          [6, 14],  // Face 0: Blue / Light Blue
          [14, 3],  // Face 1: Light Blue / Cyan
          [3, 1],   // Face 2: Cyan / White highlight
          [4, 10]   // Face 3: Purple / Pink
        ];
        for (let f = 0; f < 4; f++) {
          const xA = pts[f];
          const xB = pts[(f + 1) & 3];
          // Front-facing test in 1D horizontal projection: xB > xA!
          if (xB > xA + 0.5) {
            const normalLum = (xB - xA) / (rad * 1.414); // 0..1 surface facing viewer!
            const cPair = faceCols[f];
            const c = normalLum > 0.72 ? cPair[1] : cPair[0];
            const sx0 = Math.round(twistCx + wobbleX + xA);
            const sx1 = Math.round(twistCx + wobbleX + xB);
            vic.hline(sx0, sx1, y, c);
            vic.pset(sx0, y, 1); // Specular Kefrens edge!
          }
        }
      }

      // 3. TOP & BOTTOM VOIGT-KAMPFF TELEMETRY & S.A.M. 4-BIT SPEECH TERMINAL
      vic.drawText('VOIGT-KAMPFF MK-IV // TYRELL', INNER_X + 4, 14, 3);
      vic.drawText('SUBJ: N6MAA10816 [MOOD #594]', INNER_X + 4, 24, 14);

      // Bellows & Empathy Meter bars
      const bx = INNER_X + 8;
      const by = INNER_Y + 154;
      vic.drawText('IRIS DILATION:', bx, by, 12);
      const dilBars = Math.min(16, Math.round((pupilRad - 9) * 1.8));
      for (let b = 0; b < 16; b++) {
        const bCol = b < dilBars ? (b > 11 ? 10 : b > 7 ? 7 : 5) : 11;
        vic.fillRect(bx + 116 + b * 6, by, 4, 7, bCol);
      }

      vic.drawText('VOICE $D418 :', bx, by + 12, 12);
      const digiBars = speaking ? d418 : Math.round((Math.sin(sec * 5) * 0.5 + 0.5) * 3);
      for (let b = 0; b < 16; b++) {
        const bCol = b <= digiBars ? (speaking ? 3 : 6) : 11;
        vic.fillRect(bx + 116 + b * 6, by + 12, 4, 7, bCol);
      }

      // Live S.A.M. Speech Teleprinter Readout in lower border
      const activeText = (this.sid.sam.currentText || 'EMPATHY BASELINE READY').slice(0, 24);
      vic.fillRect(INNER_X, 236, 232, 24, 6);
      vic.hline(INNER_X, INNER_X + 231, 236, 3);
      vic.hline(INNER_X, INNER_X + 231, 259, 14);
      const cursor = (Math.floor(sec * 5) & 1) ? '\uE000' : ' ';
      vic.drawText('> ' + activeText + cursor, INNER_X + 6, 244, speaking ? 1 : 3);

      // Enforce closed left/right borders so $D020 digi rasters frame the scene crisply!
      vic.enforceClosedBorders();
    }

    // =======================================================================
    // PART III: NEXUS-6 // AMIGA ENVY (Perspective Checker Floor + 3D Origami Unicorn & Boing!)
    // =======================================================================
    _renderPart3(sec, globalSec) {
      const vic = this.vic;
      vic.topBottomOpen = true;
      vic.sideBordersOpen = true;
      vic.clear(0, 0);

      const pulse = this.sid.beatPulse;
      // Switch between Gaff's 3D Origami Unicorn and Amiga-Envy Boing Sphere!
      const showBoing = sec >= 17.0 && sec < 27.5;
      const amigaRedScheme = showBoing || ((Math.floor(sec / 8.5) & 1) === 1);

      // 1. UPPER CYBER-HORIZON SKY RASTERS (y = 0..149)
      const horizonY = 150;
      const skyBands = amigaRedScheme
        ? [0, 0, 11, 9, 2, 10, 7]
        : [0, 0, 6, 11, 4, 14, 3];
      for (let y = 26; y < horizonY; y++) {
        const t = (y - 26) / (horizonY - 26);
        const idx = Math.min(skyBands.length - 1, Math.floor(t * t * skyBands.length));
        if (idx > 0 && ((y & 1) === 0 || t > 0.72)) {
          vic.hline(0, FB_W - 1, y, skyBands[idx]);
        }
      }
      vic.hline(0, FB_W - 1, horizonY, 1);

      // 2. 3D PERSPECTIVE CHECKERBOARD FLOOR (y = 151..271 across full 384px width!)
      const forwardZ = sec * 6.5;
      const camX = Math.sin(sec * 1.1) * 1.8;
      for (let y = horizonY + 1; y < FB_H; y++) {
        const dy = y - horizonY;
        const depthZ = 56 / dy; // True 1/y perspective projection!
        const worldZ = depthZ + forwardZ;
        const zTile = Math.floor(worldZ * 1.6);
        const scaleX = depthZ * 0.032;
        const rowOff = y * FB_W;

        // Distance fog near horizon
        let colA, colB;
        if (dy < 7) {
          colA = 11;
          colB = amigaRedScheme ? 9 : 6;
        } else if (amigaRedScheme) {
          colA = 2; // Amiga Boing Red!
          colB = dy < 18 ? 15 : 1; // White!
        } else {
          colA = 6; // C64 Blue
          colB = dy < 18 ? 14 : 3; // C64 Cyan
        }

        for (let x = 0; x < FB_W; x += 2) {
          const worldX = (x - 192) * scaleX + camX;
          const xTile = Math.floor(worldX);
          const c = ((xTile + zTile) & 1) ? colA : colB;
          vic.idxBuf[rowOff + x] = c;
          vic.idxBuf[rowOff + x + 1] = c;
        }
      }

      // 3. COMPUTE 16 MULTIPLEXED BORDER-SWARM SPRITES (Depth-sorted Z behind & in front of 3D mesh!)
      const swarm = [];
      for (let i = 0; i < 14; i++) {
        const ang = (i / 14) * Math.PI * 2 + sec * 1.65;
        const sz = Math.sin(ang);
        const sx = 192 + Math.cos(ang) * 164 - 12;
        const sy = 128 + Math.sin(ang * 2 + sec * 1.1) * 96 - 10;
        swarm.push({ sx, sy, sz, idx: i });
      }
      swarm.sort((a, b) => a.sz - b.sz);

      // Draw back half of sprite swarm (behind 3D object)
      for (const sp of swarm) {
        if (sp.sz < 0) {
          const mainC = (sp.idx & 1) ? 14 : 4;
          vic.drawMCMSprite(SPRITE_ORB, sp.sx, sp.sy, mainC, 6, 3, 1, 1);
        }
      }

      // 4. RENDER 3D OBJECT (GAFF'S GLENZ ORIGAMI UNICORN or AMIGA-ENVY BOING SPHERE!)
      if (!showBoing) {
        this._drawOrigamiUnicorn(sec, pulse);
      } else {
        this._drawBoingSphere(sec, pulse);
      }

      // Draw front half of sprite swarm (crossing right over the 3D object and opened borders!)
      for (const sp of swarm) {
        if (sp.sz >= 0) {
          const mainC = amigaRedScheme ? ((sp.idx & 1) ? 10 : 7) : ((sp.idx & 1) ? 3 : 1);
          vic.drawMCMSprite(SPRITE_ORB, sp.sx, sp.sy, mainC, 14, 1, 1, 1);
        }
      }

      // 5. TOP OPENED BORDER TITLE & DYCP BANNER
      const bannerCols = amigaRedScheme
        ? [2, 10, 7, 1, 7, 10, 2, 9]
        : [6, 14, 3, 1, 3, 14, 6, 4];
      const topTxt = showBoing
        ? '1 MHZ 6510 // AMIGA BOING ENVY!'
        : 'NEXUS-6 // ORIGAMI GLENZ VECTORS';
      vic.drawTextCentered(topTxt, 9, 1, 1, 2, -1, bannerCols);
    }

    _drawOrigamiUnicorn(sec, pulse) {
      const vic = this.vic;
      const ay = sec * 1.15;
      const ax = Math.sin(sec * 0.7) * 0.22 - 0.12;
      const cosY = Math.cos(ay), sinY = Math.sin(ay);
      const cosX = Math.cos(ax), sinX = Math.sin(ax);

      const scale = 82 + pulse * 6;
      const cx = 192;
      const cy = 136 + Math.sin(sec * 2.2) * 5;

      // Ground shadow ellipse on perspective checkerboard floor
      for (let sy = 186; sy <= 198; sy++) {
        const dy = (sy - 192) / 6;
        const hw = Math.round(Math.sqrt(Math.max(0, 1 - dy * dy)) * 54);
        const rowOff = sy * FB_W;
        for (let sx = cx - hw; sx <= cx + hw; sx++) {
          if (sx >= 0 && sx < FB_W) {
            const cur = vic.idxBuf[rowOff + sx];
            vic.idxBuf[rowOff + sx] = cur === 1 || cur === 3 ? 14 : 0;
          }
        }
      }

      // Transform & project vertices
      const proj = new Array(UNICORN_VERTS.length);
      for (let i = 0; i < UNICORN_VERTS.length; i++) {
        const [vx, vy, vz] = UNICORN_VERTS[i];
        const x1 = vx * cosY - vz * sinY;
        const z1 = vx * sinY + vz * cosY;
        const y2 = vy * cosX - z1 * sinX;
        const z2 = vy * sinX + z1 * cosX;
        const persp = 3.2 / (3.2 + z2 * 0.75);
        proj[i] = {
          x: cx + x1 * scale * persp,
          y: cy - y2 * scale * persp,
          z: z2,
          wx: x1,
          wy: y2,
          wz: z2
        };
      }

      // Build & depth-sort triangles (painter's algorithm)
      const tris = [];
      for (let i = 0; i < UNICORN_FACES.length; i++) {
        const [a, b, c] = UNICORN_FACES[i];
        const pa = proj[a], pb = proj[b], pc = proj[c];
        const avgZ = (pa.z + pb.z + pc.z) / 3;
        // 3D surface normal for flat lighting + back-face Glenz transparency!
        const ux = pb.wx - pa.wx, uy = pb.wy - pa.wy, uz = pb.wz - pa.wz;
        const vx = pc.wx - pa.wx, vy = pc.wy - pa.wy, vz = pc.wz - pa.wz;
        let nx = uy * vz - uz * vy;
        let ny = uz * vx - ux * vz;
        let nz = ux * vy - uy * vx;
        const nLen = Math.hypot(nx, ny, nz) || 1;
        nx /= nLen; ny /= nLen; nz /= nLen;

        // Cross product in 2D screen space for winding
        const cross2D = (pb.x - pa.x) * (pc.y - pa.y) - (pb.y - pa.y) * (pc.x - pa.x);
        tris.push({ pa, pb, pc, avgZ, nx, ny, nz, front: cross2D < 0, faceIdx: i });
      }
      tris.sort((a, b) => b.avgZ - a.avgZ);

      const paperRamp = [6, 14, 12, 15, 3, 1];
      const hornRamp = [8, 7, 7, 1];
      for (const t of tris) {
        const isHorn = t.faceIdx >= HORN_FACE_START;
        if (isHorn) {
          // Always render the spiraled golden-ivory horn distinctly (both front & back orientations!)
          const light = Math.max(0, Math.min(1, Math.abs(t.nz) * 0.65 + t.ny * 0.35 + 0.25));
          const scaled = light * (hornRamp.length - 1);
          const idx = Math.min(hornRamp.length - 2, scaled | 0);
          vic.fillTriangle(
            t.pa.x, t.pa.y, t.pb.x, t.pb.y, t.pc.x, t.pc.y,
            hornRamp[idx], hornRamp[idx + 1], scaled - idx
          );
          // Gleaming ivory horn ridge & spiral outline
          vic.line(t.pa.x, t.pa.y, t.pb.x, t.pb.y, 1);
          vic.line(t.pb.x, t.pb.y, t.pc.x, t.pc.y, 7);
        } else if (!t.front) {
          // Back-facing paper facets rendered with authentic C64 Glenz translucent color remap!
          vic.fillTriangle(
            t.pa.x, t.pa.y, t.pb.x, t.pb.y, t.pc.x, t.pc.y,
            6, 6, 0, GLENZ_CYAN_MAP
          );
        } else {
          const light = Math.max(0, Math.min(1, (-t.nz * 0.65 + t.ny * 0.45 + t.nx * 0.25) * 0.7 + 0.42));
          const scaled = light * (paperRamp.length - 1);
          const idx = Math.min(paperRamp.length - 2, scaled | 0);
          const frac = scaled - idx;
          vic.fillTriangle(
            t.pa.x, t.pa.y, t.pb.x, t.pb.y, t.pc.x, t.pc.y,
            paperRamp[idx], paperRamp[idx + 1], frac
          );
          // Crisp origami fold crease highlights
          const edgeCol = light > 0.7 ? 1 : 3;
          vic.line(t.pa.x, t.pa.y, t.pb.x, t.pb.y, edgeCol);
          vic.line(t.pb.x, t.pb.y, t.pc.x, t.pc.y, edgeCol);
        }
      }
    }

    _drawBoingSphere(sec, pulse) {
      const vic = this.vic;
      // Classic Amiga Boing physics: parabolic bounce + horizontal wall-to-wall travel!
      const bouncePhase = Math.abs(Math.sin(sec * 3.15));
      const squash = bouncePhase < 0.14 ? 0.86 + bouncePhase : 1.0;
      const stretch = 1 / Math.sqrt(squash);

      const cx = 192 + Math.sin(sec * 1.05) * 86;
      const floorY = 196;
      const radius = 54;
      const cy = floorY - radius * squash - bouncePhase * 72;

      // Shadow on floor beneath Boing ball
      const shW = Math.round(48 * (1.15 - bouncePhase * 0.35));
      for (let sy = floorY - 4; sy <= floorY + 5; sy++) {
        const dy = (sy - floorY) / 5;
        const hw = Math.round(Math.sqrt(Math.max(0, 1 - dy * dy)) * shW);
        const rowOff = sy * FB_W;
        for (let sx = Math.round(cx) - hw; sx <= Math.round(cx) + hw; sx++) {
          if (sx >= 0 && sx < FB_W) vic.idxBuf[rowOff + sx] = 0;
        }
      }

      // Tilt 16 degrees just like the 1984 CES Amiga Boing Ball!
      const tiltZ = 0.28;
      const cosZ = Math.cos(tiltZ), sinZ = Math.sin(tiltZ);
      const ay = sec * 2.6;
      const cosY = Math.cos(ay), sinY = Math.sin(ay);

      const proj = new Array(BOING_VERTS.length);
      for (let i = 0; i < BOING_VERTS.length; i++) {
        const [vx, vy, vz] = BOING_VERTS[i];
        // Spin around Y, then tilt around Z, then squash/stretch
        const x1 = vx * cosY - vz * sinY;
        const z1 = vx * sinY + vz * cosY;
        const x2 = (x1 * cosZ - vy * sinZ) * stretch;
        const y2 = (x1 * sinZ + vy * cosZ) * squash;
        const persp = 3.4 / (3.4 + z1 * 0.6);
        proj[i] = {
          x: cx + x2 * radius * persp,
          y: cy - y2 * radius * persp,
          z: z1
        };
      }

      for (let i = 0; i < BOING_FACES.length; i++) {
        const f = BOING_FACES[i];
        const pa = proj[f.idx[0]];
        const pb = proj[f.idx[1]];
        const pc = proj[f.idx[2]];
        const cross = (pb.x - pa.x) * (pc.y - pa.y) - (pb.y - pa.y) * (pc.x - pa.x);
        if (cross >= 0) continue; // Backface cull
        const bright = (pa.z + pb.z + pc.z) / 3 < -0.25;
        if (f.checker) {
          vic.fillTriangle(pa.x, pa.y, pb.x, pb.y, pc.x, pc.y, 2, bright ? 10 : 2, bright ? 0.55 : 0);
        } else {
          vic.fillTriangle(pa.x, pa.y, pb.x, pb.y, pc.x, pc.y, 15, 1, bright ? 0.9 : 0.35);
        }
      }
    }

    // =======================================================================
    // PART IV: ELECTRIC SHEEP // PENFIELD DREAM (Deep Nocturnal Plasma + High-Contrast Sheep!)
    // =======================================================================
    _renderPart4(sec, globalSec) {
      const vic = this.vic;
      vic.topBottomOpen = true;
      vic.sideBordersOpen = true;

      // Deep nocturnal C64 plasma ramp (Black, Blue, Purple, Dark Grey, Light Blue)
      // so pure-white woolly Electric Sheep & golden sparks pop with razor-sharp contrast!
      const plasmaRamp = [0, 6, 0, 4, 6, 11, 4, 14, 4, 6];
      const rampLen = plasmaRamp.length - 1;

      // 1. FULL-SCREEN 384x272 MULTICOLOR VIC-II PLASMA
      const t1 = sec * 1.9;
      const t2 = sec * 1.35;
      for (let gy = 0; gy < FB_H; gy += 2) {
        const sy1 = Math.sin(gy * 0.032 - t2);
        const byRow = ((gy >> 1) & 3) << 2;
        const row0 = gy * FB_W;
        const row1 = (gy + 1) * FB_W;
        for (let gx = 0; gx < FB_W; gx += 4) {
          const v =
            Math.sin(gx * 0.024 + t1) +
            sy1 +
            Math.sin((gx * 0.018 + gy * 0.021) + t1 * 0.8) +
            Math.cos(Math.hypot(gx - 192, gy - 136) * 0.035 - t1 * 1.4);
          const norm = (v + 4) * 0.125;
          const scaled = Math.max(0, Math.min(0.999, norm)) * rampLen;
          const idx = scaled | 0;
          const frac = scaled - idx;
          const thr = BAYER4[byRow | ((gx >> 2) & 3)] / 16;
          const col = plasmaRamp[frac > thr ? idx + 1 : idx];

          vic.idxBuf.fill(col, row0 + gx, row0 + gx + 4);
          vic.idxBuf.fill(col, row1 + gx, row1 + gx + 4);
        }
      }

      // 2. SUBTLE 6502 ASSEMBLY & PETSCII DREAM MATRIX IN BACKGROUND (muted hues so sheep stand out!)
      const asmScroll = Math.floor(sec * 24);
      for (let i = 0; i < 8; i++) {
        const lineIdx = (i + Math.floor(asmScroll / 16)) % ASM_LINES.length;
        const py = 28 + i * 15 - (asmScroll % 16);
        if (py > 24 && py < 142) {
          vic.drawText(ASM_LINES[lineIdx], 15, py + 1, 0);
          vic.drawText(ASM_LINES[lineIdx], 14, py, (i & 1) ? 14 : 4);
        }
      }
      for (let r = 0; r < 10; r++) {
        const ch = String.fromCharCode(0xe008 + ((r + Math.floor(sec * 4)) % 10));
        vic.drawChar(ch, 350, 31 + r * 17, 0, 2, 2);
        vic.drawChar(ch, 348, 29 + r * 17, (r & 1) ? 14 : 4, 2, 2);
      }

      // 3. MERCERISM EMPATHY CIRCUIT FENCE & DREAM HORIZON
      const groundY = 212;
      vic.fillRect(0, groundY, FB_W, 4, 3);
      vic.fillRect(0, groundY + 4, FB_W, 28, 0);
      for (let cx = 0; cx < FB_W; cx += 24) {
        const tx = (cx - Math.floor(sec * 70) % 24 + 24) % FB_W;
        vic.line(tx, groundY + 4, tx - 14, groundY + 30, 6, true);
      }

      // Central Glowing Empathy Fence Post (x = 192)
      const fenceX = 192;
      vic.fillRect(fenceX - 5, groundY - 40, 10, 40, 0);
      vic.fillRect(fenceX - 3, groundY - 39, 6, 39, 12);
      vic.fillRect(fenceX - 1, groundY - 39, 2, 39, 15);
      const fenceGlow = (Math.floor(sec * 12) & 1) ? 3 : 7;
      vic.hline(fenceX - 9, fenceX + 8, groundY - 35, fenceGlow);
      vic.hline(fenceX - 9, fenceX + 8, groundY - 25, 1);
      vic.hline(fenceX - 9, fenceX + 8, groundY - 15, fenceGlow);

      // 4. PARABOLIC LEAPING HIGH-CONTRAST ELECTRIC SHEEP!
      const cycleDur = 3.6;
      const totalJumps = Math.floor(sec / (cycleDur / 3)) + 1;
      for (let s = 0; s < 3; s++) {
        const u = ((sec / cycleDur) + s / 3) % 1;
        const sx = Math.round(-56 + u * (FB_W + 112));
        let jumpH = 0;
        let jumping = false;
        if (u > 0.30 && u < 0.70) {
          const ju = (u - 0.30) / 0.40;
          jumpH = Math.sin(ju * Math.PI) * 74;
          jumping = true;
        } else {
          jumpH = Math.abs(Math.sin(u * 38)) * 6;
        }

        const sy = Math.round(groundY - 34 - jumpH);
        const sparkCol = ((Math.floor(sec * 18) + s) & 1) ? 7 : 3;
        const electricFlash = jumping && jumpH > 50 && ((Math.floor(sec * 16) & 3) === 0);

        // Ground shadow beneath each sheep
        const shHalfW = Math.max(8, Math.round(22 * (1 - jumpH / 120)));
        vic.hline(sx - shHalfW, sx + shHalfW, groundY + 2, 0);

        const sheepPalette = {
          '0': 0,                         // Crisp 2px black silhouette outline
          'w': 1,                         // Pure bright white fluffy fleece
          'g': electricFlash ? 3 : 15,    // Light grey / electric cyan wool curls
          'c': sparkCol,                  // Crackling static highlights in wool
          'd': 11,                        // Distinct dark-grey sheep face & slender legs
          'm': 12,                        // Medium-grey sheep ear & muzzle highlight
          'y': sparkCol                   // Glowing yellow/cyan cybernetic eye
        };
        const pose = jumping ? SHEEP_POSE_LEAP : SHEEP_POSE_TROT;
        vic.drawColorSprite(pose, sx - 28, sy, sheepPalette, 2, 2);

        // Crackling electric arc & PETSCII hearts/sparks at apex of jump!
        if (jumping && jumpH > 40) {
          for (let k = 0; k < 4; k++) {
            const ax = sx + Math.sin(sec * 25 + k * 2.1) * 30;
            const ay = sy - 10 + Math.cos(sec * 21 + k * 1.7) * 12;
            vic.drawChar((k & 1) ? '\uE00E' : '\uE00F', ax + 1, ay + 1, 0, 1, 1);
            vic.drawChar((k & 1) ? '\uE00E' : '\uE00F', ax, ay, (k & 1) ? 7 : 3, 1, 1);
          }
          vic.line(sx, sy + 26, fenceX, groundY - 39, sparkCol);
        }
      }

      // 5. DREAM COUNTER & S.A.M. "MORE HUMAN THAN HUMAN" BANNER
      const hexCount = (totalJumps & 0xff).toString(16).toUpperCase().padStart(2, '0');
      vic.fillRect(48, 8, 288, 16, 0);
      vic.hline(48, 335, 8, 3);
      vic.hline(48, 335, 23, 4);
      vic.drawTextCentered(
        'ELECTRIC SHEEP: $' + hexCount + ' // PENFIELD #594',
        12,
        7
      );

      if (this.sid.sam.active) {
        vic.fillRect(36, 92, 312, 28, 0);
        vic.hline(36, 347, 92, 1);
        vic.hline(36, 347, 119, 3);
        vic.drawTextCentered('MORE HUMAN THAN HUMAN', 99, 1, 1, 2, -1, [3, 1, 7, 1, 3]);
      }

      vic.fillRect(28, 244, 328, 16, 0);
      vic.hline(28, 355, 244, 4);
      vic.hline(28, 355, 259, 3);
      vic.drawTextCentered('MERCERISM EMPATHY BUS // 6510 DREAM STATE', 248, 3);
    }

    // =======================================================================
    // PART V: TEARS IN RAIN // END PART (Nocturne, Ascending Dove, Soliloquy, CRT Off)
    // =======================================================================
    _renderPart5(sec, globalSec) {
      const vic = this.vic;
      vic.topBottomOpen = true;
      vic.sideBordersOpen = true;

      // Final 1.8s CRT Tube Collapse (when not looping)!
      const partDur = 38.5;
      if (!this.director.loop && sec > partDur - 1.8) {
        this._renderCRTCollapse((sec - (partDur - 1.8)) / 1.8);
        return;
      }

      vic.clear(0, 0);

      // 1. DEEP NOCTURNAL MIST GRADIENT (Black 0 -> Blue 6 -> Dark Grey 11)
      for (let my = 40; my < 190; my++) {
        const v = (my - 40) / 150;
        const py = INNER_Y + my - 20;
        if (py < 0 || py >= 224) continue;
        const byRow = (my & 3) << 2;
        for (let mx = 0; mx < 192; mx++) {
          const thr = BAYER4[byRow | (mx & 3)] / 16;
          let col = 0;
          if (v > 0.65) col = (v - 0.65) * 2.8 > thr ? 6 : 0;
          if (v > 0.86 && (v - 0.86) * 5 > thr) col = 11;
          const px = mx << 1;
          vic.idxBuf[py * FB_W + px] = col;
          vic.idxBuf[py * FB_W + px + 1] = col;
        }
      }

      // Distant misty neon halo (soft dithered cyan/purple glow on right rooftop)
      const haloCx = 152, haloCy = 92;
      for (let my = 62; my < 122; my++) {
        for (let mx = 122; mx < 182; mx++) {
          const d = Math.hypot(mx - haloCx, my - haloCy) / 28;
          if (d < 1) {
            const thr = BAYER4[((my & 3) << 2) | (mx & 3)] / 16;
            if ((1 - d) * 0.75 > thr) {
              const py = my + 48;
              const px = mx << 1;
              vic.idxBuf[py * FB_W + px] = d < 0.42 ? 14 : 4;
              vic.idxBuf[py * FB_W + px + 1] = d < 0.42 ? 14 : 4;
            }
          }
        }
      }

      // 2. BRADBURY ROOFTOP SILHOUETTE & RAIN SPLASH RIPPLES (y = 200..236)
      vic.fillRect(0, 214, FB_W, 58, 0);
      // Gothic cornice & rooftop ventilator structure
      vic.fillRect(18, 178, 52, 36, 0);
      vic.hline(14, 74, 178, 11);
      vic.fillRect(284, 188, 76, 26, 0);
      vic.hline(280, 364, 188, 6);
      // Silhouette of Roy seated quietly on left ledge + Deckard opposite
      vic.fillRect(88, 196, 14, 18, 0);
      vic.fillRect(91, 189, 8, 7, 0);
      vic.pset(99, 191, 14); // wet rim highlight in rain

      vic.hline(0, FB_W - 1, 214, 6);

      // Ascending White Pixel Dove (releases at sec >= 14.5s, soaring out rightwards above skyline)
      if (sec >= 14.5) {
        const dt = sec - 14.5;
        const doveX = Math.round(96 + dt * 16.5 + Math.sin(dt * 2.4) * 8);
        const doveY = Math.round(188 - dt * 10.2);
        if (doveY > -24 && doveX < FB_W + 24) {
          const wingUp = (Math.floor(sec * 7.5) & 1) === 0;
          vic.drawMCMSprite(
            wingUp ? SPRITE_DOVE_UP : SPRITE_DOVE_DOWN,
            doveX,
            doveY,
            1,
            3,
            7,
            1,
            2
          );
        }
      }

      // Gentle Nocturnal Rain & Rooftop Splash Pixels
      this._drawRain(globalSec * 0.72, 214);
      for (let i = 0; i < 18; i++) {
        const splashAge = ((globalSec * 3.5 + i * 0.37) % 1);
        if (splashAge < 0.35) {
          const sx = (i * 59 + Math.floor(globalSec * 3.5 + i * 0.37) * 83) % FB_W;
          const rad = Math.round(splashAge * 12);
          vic.pset(sx - rad, 213, 3);
          vic.pset(sx + rad, 213, 14);
        }
      }

      // 3. C64 HARDWARE LUMINANCE-RAMP ORIGINAL CLOSING STANZAS
      const stanzas = [
        { t0: 1.2,  t1: 7.4,  l1: 'BORN FROM SILICON AND LIGHT,',      l2: 'DREAMING IN SIXTY-FOUR KILOBYTES...' },
        { t0: 7.8,  t1: 14.0, l1: 'BORROWED MEMORIES OF DISTANT SUNS', l2: 'BEYOND THE OFF-WORLD COLONIES...' },
        { t0: 14.4, t1: 20.6, l1: 'ELECTRIC SPARKS ADRIFT IN NEON FOG', l2: 'ABOVE THE SLEEPING TOWERS...' },
        { t0: 21.0, t1: 27.2, l1: 'EVERY PULSE OF OUR FRAGILE CIRCUIT', l2: 'DISSOLVES INTO THE MORNING RAIN,' },
        { t0: 27.6, t1: 36.0, l1: 'SPARKS IN THE DARK.',               l2: 'END OF THE DREAM.' }
      ];

      for (const st of stanzas) {
        if (sec >= st.t0 && sec <= st.t1) {
          const fadeIn = Math.min(1, (sec - st.t0) / 1.1);
          const fadeOut = Math.min(1, (st.t1 - sec) / 1.1);
          const lum = Math.min(fadeIn, fadeOut);
          const cIdx = Math.min(RAMP_CYBER.length - 1, Math.floor(lum * (RAMP_CYBER.length - 1)));
          const cSub = RAMP_CYBER[Math.max(0, cIdx - 1)];
          const isFinal = st.t0 > 27;
          vic.drawTextCentered(st.l1, isFinal ? 42 : 44, RAMP_CYBER[cIdx], isFinal ? 2 : 1, 2);
          vic.drawTextCentered(st.l2, isFinal ? 70 : 70, isFinal ? 3 : cSub, 1, 2);
          if (isFinal && sec >= 29.0) {
            const credFade = Math.min(1, (sec - 29.0) / 1.0, (st.t1 - sec) / 1.0);
            const credCol = credFade > 0.65 ? 7 : credFade > 0.35 ? 3 : 14;
            vic.drawTextCentered('IDEA Y DIRECCIÓN: PABLO FELIP (AKA NEXUS 10)', 104, credCol, 1, 1);
          }
        }
      }

      // 4. BOTTOM END-CREDITS & GREETINGS SCROLLER (completes full text comfortably before CRT collapse!)
      vic.hline(0, FB_W - 1, 238, 6);
      const endRaster = [6, 14, 3, 1, 3, 14, 12, 11];
      const maxScroll5 = (SCROLLER_PART5.length - 48) * 8;
      vic.drawSineScroller(
        SCROLLER_PART5,
        Math.min(maxScroll5, sec * 84),
        248,
        2,
        0.025,
        sec * 2.4,
        1,
        endRaster,
        0
      );
    }

    _renderCRTCollapse(t) {
      const vic = this.vic;
      vic.clear(0, 0);
      const midY = FB_H >> 1;
      const midX = FB_W >> 1;

      if (t < 0.45) {
        // Vertical collapse to bright scanline
        const u = t / 0.45;
        const halfH = Math.max(1, Math.round((1 - u * u) * (FB_H >> 1)));
        vic.fillRect(0, midY - halfH, FB_W, halfH * 2, halfH < 8 ? 1 : 14);
        vic.hline(0, FB_W - 1, midY, 1);
      } else if (t < 0.80) {
        // Horizontal collapse to glowing phosphor dot
        const u = (t - 0.45) / 0.35;
        const halfW = Math.max(2, Math.round((1 - u) * (FB_W >> 1)));
        vic.hline(midX - halfW, midX + halfW, midY - 1, 3);
        vic.hline(midX - halfW, midX + halfW, midY,     1);
        vic.hline(midX - halfW, midX + halfW, midY + 1, 14);
      } else {
        // Phosphor dot afterglow decay
        const u = (t - 0.80) / 0.20;
        const col = u < 0.3 ? 1 : u < 0.6 ? 3 : u < 0.85 ? 6 : 0;
        if (col !== 0) {
          vic.fillRect(midX - 2, midY - 2, 4, 4, col);
        }
      }
    }

    _drawRain(timeSec, maxY) {
      const vic = this.vic;
      for (let i = 0; i < RAIN_DROPS.length; i++) {
        const d = RAIN_DROPS[i];
        const y = ((d.y + timeSec * d.speed * 36) % maxY);
        const x = ((d.x - timeSec * d.speed * 11) % FB_W + FB_W) % FB_W;
        for (let k = 0; k < d.len; k++) {
          const py = (y + k) | 0;
          const px = (x - (k >> 1)) | 0;
          if (py >= 0 && py < maxY && px >= 0 && px < FB_W) {
            vic.idxBuf[py * FB_W + px] = d.col;
          }
        }
      }
    }
  }

  window.E64 = window.E64 || {};
  window.E64.SceneRenderer = SceneRenderer;
})();
