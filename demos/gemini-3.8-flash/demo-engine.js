class C64DemoEngine {
    constructor(canvas, sidEngine) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d', { alpha: false });
        this.sid = sidEngine;
        
        const C = window.C64.C;

        // VIC-II Physical Screen Dimensions
        this.BORDER_X = 32;
        this.BORDER_Y = 36;
        this.SCREEN_W = 320;
        this.SCREEN_H = 200;
        this.TOTAL_W = 384;
        this.TOTAL_H = 272;

        this.canvas.width = this.TOTAL_W;
        this.canvas.height = this.TOTAL_H;

        // Current demo state
        this.currentPart = 0; // 0: Boot, 1: Neopolis/Skyline, 2: 3D Sheep, 3: Voight-Kampff, 4: Greetings
        this.partTime = 0;
        this.globalTime = 0;
        
        // VIC-II Border color ($D020) and Background color ($D021)
        this.borderColor = C.LIGHT_BLUE;
        this.bgColor = C.BLUE;
        this.openBorders = false;

        // Fastloader state
        this.bootProgress = 0;
        this.fastloadTimer = 0;

        // Scroller states
        this.scrollerX = this.TOTAL_W;
        this.scrollerText1 = "+++ NEOPOLIS 2019 +++ DO ANDROIDS DREAM OF ELECTRIC SHEEP? +++ A TRIBUTE TO PHILIP K. DICK, VANGELIS & THE C64 DEMOSCENE +++ DUAL MOS 8580 ACTIVE +++ OPEN BORDERS CRACKED +++ TEARS IN RAIN +++ ";
        this.scrollerGreetings = "+++ GREETINGS FLY OUT TO: CREST * BOOZE DESIGN * FAIRLIGHT * CENSOR DESIGN * SMASH DESIGNS * TRIAD * CAMELOT * OXYRON * PLUSH * NOICE * OFFENCE * GENESIS PROJECT * HORIZON * THE DREAMS * PADUA * HOKUTO FORCE * 6502/6510 FOREVER! +++ ";
        
        // Rain particles
        this.rainDrops = [];
        for (let i = 0; i < 90; i++) {
            this.rainDrops.push({
                x: Math.random() * this.TOTAL_W,
                y: Math.random() * this.TOTAL_H,
                speed: 4 + Math.random() * 8,
                len: 6 + Math.random() * 12,
                color: Math.random() > 0.4 ? C.CYAN : C.LIGHT_BLUE
            });
        }

        // 3D Starfield particles for Part 4
        this.stars = [];
        for (let i = 0; i < 120; i++) {
            this.stars.push({
                x: (Math.random() - 0.5) * 400,
                y: (Math.random() - 0.5) * 400,
                z: Math.random() * 300 + 1
            });
        }

        // 3D Origami Unicorn / Cybernetic Sheep Model
        this.init3DModel();

        // Subtitle display for SAM
        this.subtitleText = "";
        this.subtitleTimer = 0;

        // Auto part transitions
        this.autoAdvance = true;
    }

    init3DModel() {
        this.modelVertices = [
            [-0.7, -0.3, -0.4], [0.7, -0.3, -0.4], [0.7, 0.4, -0.4], [-0.7, 0.4, -0.4],
            [-0.7, -0.3,  0.4], [0.7, -0.3,  0.4], [0.7, 0.4,  0.4], [-0.7, 0.4,  0.4],
            [0.7, -0.2, 0.0], [1.1, -0.7, -0.2], [1.1, -0.7, 0.2], [1.3, -0.5, 0.0],
            [1.8, -1.2, 0.0],
            [-0.5, 1.1, -0.3], [-0.5, 1.1, 0.3], [0.5, 1.1, -0.3], [0.5, 1.1, 0.3],
            [-1.1, -0.1, 0.0]
        ];

        this.modelEdges = [
            [0, 1], [1, 2], [2, 3], [3, 0],
            [4, 5], [5, 6], [6, 7], [7, 4],
            [0, 4], [1, 5], [2, 6], [3, 7],
            [1, 9], [5, 10], [9, 10], [9, 11], [10, 11], [8, 11],
            [11, 12], [9, 12], [10, 12],
            [3, 13], [7, 14], [2, 15], [6, 16],
            [0, 17], [4, 17]
        ];

        this.rotX = 0;
        this.rotY = 0;
        this.rotZ = 0;
    }

    setPart(partIndex) {
        const C = window.C64.C;
        this.currentPart = partIndex;
        this.partTime = 0;
        this.scrollerX = this.TOTAL_W;

        if (partIndex === 0) {
            this.borderColor = C.LIGHT_BLUE;
            this.bgColor = C.BLUE;
            this.openBorders = false;
        } else if (partIndex === 1) {
            this.borderColor = C.BLACK;
            this.bgColor = C.BLACK;
            this.openBorders = true;
            this.triggerSpeech(0, "DO ANDROIDS DREAM OF ELECTRIC SHEEP?");
        } else if (partIndex === 2) {
            this.borderColor = C.DARK_GREY;
            this.bgColor = C.BLACK;
            this.openBorders = true;
        } else if (partIndex === 3) {
            this.borderColor = C.PURPLE;
            this.bgColor = C.BLACK;
            this.openBorders = true;
            this.triggerSpeech(1, "ALL THOSE MOMENTS WILL BE LOST IN TIME...");
        } else if (partIndex === 4) {
            this.borderColor = C.BLACK;
            this.bgColor = C.BLACK;
            this.openBorders = true;
            this.triggerSpeech(2, "LIKE TEARS IN RAIN.");
        }
    }

    triggerSpeech(phraseIdx, subtitle) {
        if (this.sid) {
            this.sid.speakSAM(phraseIdx);
        }
        this.subtitleText = subtitle;
        this.subtitleTimer = 220;
    }

    update(deltaTime) {
        this.globalTime += deltaTime;
        this.partTime += deltaTime;

        if (this.autoAdvance) {
            if (this.currentPart === 0 && this.partTime > 4.5) {
                this.setPart(1);
            } else if (this.currentPart === 1 && this.partTime > 24) {
                this.setPart(2);
            } else if (this.currentPart === 2 && this.partTime > 26) {
                this.setPart(3);
            } else if (this.currentPart === 3 && this.partTime > 26) {
                this.setPart(4);
            } else if (this.currentPart === 4 && this.partTime > 32) {
                this.setPart(1);
            }
        }

        if (this.subtitleTimer > 0) {
            this.subtitleTimer--;
            if (this.subtitleTimer <= 0) {
                this.subtitleText = "";
            }
        }
    }

    render() {
        const C = window.C64.C;
        const PALETTE = window.C64.PALETTE;
        const borderHex = PALETTE[this.borderColor].hex;
        const bgHex = PALETTE[this.bgColor].hex;

        // Base C64 border fill
        this.ctx.fillStyle = borderHex;
        this.ctx.fillRect(0, 0, this.TOTAL_W, this.TOTAL_H);

        // Active 320x200 inner screen canvas
        this.ctx.fillStyle = bgHex;
        this.ctx.fillRect(this.BORDER_X, this.BORDER_Y, this.SCREEN_W, this.SCREEN_H);

        switch (this.currentPart) {
            case 0:
                this.renderPart0_Boot();
                break;
            case 1:
                this.renderPart1_Neopolis();
                break;
            case 2:
                this.renderPart2_3DSheep();
                break;
            case 3:
                this.renderPart3_VoightKampff();
                break;
            case 4:
                this.renderPart4_TearsAndGreetings();
                break;
        }

        if (this.subtitleText) {
            const subWidth = this.subtitleText.length * 8;
            const subX = Math.floor((this.TOTAL_W - subWidth) / 2);
            const subY = 22;
            this.ctx.fillStyle = PALETTE[C.BLACK].hex;
            this.ctx.fillRect(subX - 8, subY - 4, subWidth + 16, 16);
            this.ctx.strokeStyle = PALETTE[C.YELLOW].hex;
            this.ctx.lineWidth = 1;
            this.ctx.strokeRect(subX - 8, subY - 4, subWidth + 16, 16);
            window.C64.drawText(this.ctx, this.subtitleText, subX, subY, C.WHITE);
        }
    }

    renderPart0_Boot() {
        const C = window.C64.C;
        const PALETTE = window.C64.PALETTE;
        const x = this.BORDER_X + 16;
        let y = this.BORDER_Y + 16;

        if (this.partTime < 1.8) {
            window.C64.drawText(this.ctx, "   **** COMMODORE 64 BASIC V2 ****", x, y, C.LIGHT_BLUE);
            y += 16;
            window.C64.drawText(this.ctx, " 64K RAM SYSTEM  38911 BASIC BYTES FREE", x, y, C.LIGHT_BLUE);
            y += 24;
            window.C64.drawText(this.ctx, "READY.", x, y, C.LIGHT_BLUE);
            y += 16;

            if (this.partTime > 0.6) {
                window.C64.drawText(this.ctx, 'LOAD "*",8,1', x, y, C.LIGHT_BLUE);
                y += 20;
            }
            if (this.partTime > 1.2) {
                window.C64.drawText(this.ctx, "SEARCHING FOR *", x, y, C.LIGHT_BLUE);
                y += 16;
                window.C64.drawText(this.ctx, "LOADING", x, y, C.LIGHT_BLUE);
            }

            if (Math.floor(this.partTime * 4) % 2 === 0 && this.partTime < 0.6) {
                this.ctx.fillStyle = PALETTE[C.LIGHT_BLUE].hex;
                this.ctx.fillRect(x, y + 2, 8, 8);
            }
        } else {
            const stripeColors = [C.BLUE, C.LIGHT_BLUE, C.CYAN, C.PURPLE, C.YELLOW, C.RED, C.WHITE];
            for (let scanline = 0; scanline < this.TOTAL_H; scanline += 3) {
                const colorIdx = stripeColors[(scanline + Math.floor(this.partTime * 150)) % stripeColors.length];
                this.ctx.fillStyle = PALETTE[colorIdx].hex;
                this.ctx.fillRect(0, scanline, this.TOTAL_W, 3);
            }

            this.ctx.fillStyle = PALETTE[C.BLACK].hex;
            this.ctx.fillRect(40, 100, this.TOTAL_W - 80, 70);
            this.ctx.strokeStyle = PALETTE[C.WHITE].hex;
            this.ctx.strokeRect(40, 100, this.TOTAL_W - 80, 70);

            window.C64.drawText(this.ctx, "DECOMPRESSING 6510 BINARIES...", 54, 114, C.YELLOW);
            window.C64.drawText(this.ctx, "INITIALIZING 2x MOS 8580 SID...", 54, 130, C.CYAN);
            window.C64.drawText(this.ctx, "BLADE RUNNER // TEARS IN RAIN", 54, 146, C.WHITE);
        }
    }

    renderPart1_Neopolis() {
        const C = window.C64.C;
        const PALETTE = window.C64.PALETTE;
        const skyGradients = [C.BLACK, C.BLACK, C.DARK_GREY, C.BLUE, C.BLACK];
        for (let y = 0; y < this.TOTAL_H; y += 4) {
            const idx = Math.floor((y / this.TOTAL_H) * skyGradients.length);
            this.ctx.fillStyle = PALETTE[skyGradients[idx]].hex;
            this.ctx.fillRect(0, y, this.TOTAL_W, 4);
        }

        const pyrX = 192;
        const pyrY = 175;
        this.ctx.fillStyle = PALETTE[C.DARK_GREY].hex;
        this.ctx.beginPath();
        this.ctx.moveTo(pyrX - 110, pyrY);
        this.ctx.lineTo(pyrX - 35, pyrY - 70);
        this.ctx.lineTo(pyrX + 35, pyrY - 70);
        this.ctx.lineTo(pyrX + 110, pyrY);
        this.ctx.fill();

        this.ctx.strokeStyle = (Math.floor(this.globalTime * 8) % 2 === 0) ? PALETTE[C.YELLOW].hex : PALETTE[C.ORANGE].hex;
        this.ctx.beginPath();
        this.ctx.moveTo(pyrX, pyrY - 70);
        this.ctx.lineTo(pyrX - 25, 0);
        this.ctx.moveTo(pyrX, pyrY - 70);
        this.ctx.lineTo(pyrX + 25, 0);
        this.ctx.stroke();

        const neonColor = (Math.sin(this.globalTime * 5) > 0) ? C.CYAN : C.PURPLE;
        this.ctx.fillStyle = PALETTE[neonColor].hex;
        this.ctx.fillRect(290, 80, 60, 40);
        this.ctx.fillStyle = PALETTE[C.BLACK].hex;
        this.ctx.fillRect(294, 84, 52, 32);
        window.C64.drawText(this.ctx, "T Y R E L L", 298, 92, C.WHITE);
        window.C64.drawText(this.ctx, "CORP 2019", 302, 104, neonColor);

        const buildings = [
            { x: 10,  w: 45, h: 95,  color: C.DARK_GREY, winCol: C.YELLOW },
            { x: 50,  w: 65, h: 125, color: C.BLACK,     winCol: C.CYAN },
            { x: 110, w: 55, h: 80,  color: C.DARK_GREY, winCol: C.LIGHT_RED },
            { x: 160, w: 70, h: 110, color: C.BLACK,     winCol: C.YELLOW },
            { x: 230, w: 50, h: 90,  color: C.DARK_GREY, winCol: C.CYAN },
            { x: 280, w: 90, h: 140, color: C.BLACK,     winCol: C.LIGHT_GREEN }
        ];

        buildings.forEach(b => {
            const topY = pyrY - b.h;
            this.ctx.fillStyle = PALETTE[b.color].hex;
            this.ctx.fillRect(b.x, topY, b.w, b.h + 50);

            for (let wy = topY + 8; wy < pyrY + 20; wy += 12) {
                for (let wx = b.x + 6; wx < b.x + b.w - 8; wx += 10) {
                    if ((wx + wy + Math.floor(this.globalTime * 3)) % 7 > 2) {
                        this.ctx.fillStyle = PALETTE[b.winCol].hex;
                        this.ctx.fillRect(wx, wy, 4, 6);
                    }
                }
            }
        });

        const spinnerX = (this.globalTime * 45) % (this.TOTAL_W + 80) - 40;
        const spinnerY = 55 + Math.sin(this.globalTime * 2) * 12;
        this.ctx.fillStyle = PALETTE[C.GREY].hex;
        this.ctx.fillRect(spinnerX, spinnerY, 20, 6);
        this.ctx.fillStyle = PALETTE[C.LIGHT_BLUE].hex;
        this.ctx.fillRect(spinnerX + 12, spinnerY + 1, 6, 3);
        this.ctx.fillStyle = (Math.floor(this.globalTime * 12) % 2 === 0) ? PALETTE[C.LIGHT_RED].hex : PALETTE[C.ORANGE].hex;
        this.ctx.fillRect(spinnerX - 4, spinnerY + 2, 4, 2);

        this.renderRain();
        this.renderRasterBar(0, 24, this.globalTime * 2, [C.BLUE, C.LIGHT_BLUE, C.CYAN, C.WHITE, C.CYAN, C.LIGHT_BLUE, C.BLUE]);
        this.renderSineScroller(this.scrollerText1, 230, C.YELLOW);
    }

    renderPart2_3DSheep() {
        const C = window.C64.C;
        const PALETTE = window.C64.PALETTE;
        const barYBase = 80;
        for (let i = 0; i < 20; i++) {
            const y = Math.floor(barYBase + Math.sin(this.globalTime * 2.5 + i * 0.15) * 50 + i * 4);
            const cols = [C.BLACK, C.BLUE, C.LIGHT_BLUE, C.CYAN, C.WHITE, C.CYAN, C.LIGHT_BLUE, C.BLUE, C.BLACK];
            const col = cols[Math.min(i, cols.length - 1)];
            this.ctx.fillStyle = PALETTE[col].hex;
            this.ctx.fillRect(0, y, this.TOTAL_W, 2);
        }

        window.C64.drawText(this.ctx, "3D VECTOR SYNTHESIS // REALTIME 6510", 48, 14, C.WHITE);
        window.C64.drawText(this.ctx, "MODEL: UNIT-ORIGAMI-01", 104, 26, C.CYAN);

        this.rotX = this.globalTime * 0.9;
        this.rotY = this.globalTime * 1.4;
        this.rotZ = Math.sin(this.globalTime * 0.5) * 0.4;

        const cx = this.TOTAL_W / 2;
        const cy = 135;
        const scale = 92;
        const distance = 3.2;

        const cosX = Math.cos(this.rotX), sinX = Math.sin(this.rotX);
        const cosY = Math.cos(this.rotY), sinY = Math.sin(this.rotY);
        const cosZ = Math.cos(this.rotZ), sinZ = Math.sin(this.rotZ);

        const projected = this.modelVertices.map(v => {
            let x1 = v[0] * cosY + v[2] * sinY;
            let y1 = v[1];
            let z1 = -v[0] * sinY + v[2] * cosY;

            let x2 = x1;
            let y2 = y1 * cosX - z1 * sinX;
            let z2 = y1 * sinX + z1 * cosX;

            let x3 = x2 * cosZ - y2 * sinZ;
            let y3 = x2 * sinZ + y2 * cosZ;
            let z3 = z2 + distance;

            const fov = scale / z3;
            return {
                x: Math.floor(cx + x3 * fov),
                y: Math.floor(cy + y3 * fov),
                z: z3
            };
        });

        this.ctx.lineWidth = 2;
        this.modelEdges.forEach((edge, idx) => {
            const p1 = projected[edge[0]];
            const p2 = projected[edge[1]];
            
            const edgeCol = (edge[0] === 12 || edge[1] === 12) ? C.YELLOW : ((idx % 2 === 0) ? C.LIGHT_GREEN : C.CYAN);
            this.ctx.strokeStyle = PALETTE[edgeCol].hex;
            this.ctx.beginPath();
            this.ctx.moveTo(p1.x, p1.y);
            this.ctx.lineTo(p2.x, p2.y);
            this.ctx.stroke();

            this.ctx.fillStyle = PALETTE[C.WHITE].hex;
            this.ctx.fillRect(p1.x - 1, p1.y - 1, 3, 3);
        });

        this.renderRasterBar(248, 20, this.globalTime * 3, [C.PURPLE, C.LIGHT_RED, C.ORANGE, C.YELLOW, C.WHITE, C.YELLOW, C.ORANGE, C.LIGHT_RED]);
    }

    renderPart3_VoightKampff() {
        const C = window.C64.C;
        const PALETTE = window.C64.PALETTE;
        const cx = this.TOTAL_W / 2;
        const cy = 130;

        this.renderTwister(45, 18, this.globalTime * 2);
        this.renderTwister(this.TOTAL_W - 45, 18, -this.globalTime * 2);

        window.C64.drawText(this.ctx, "VOIGHT-KAMPFF PROTOCOL // UNIT #6581", 44, 42, C.LIGHT_RED);
        window.C64.drawText(this.ctx, "RETINAL RESPONSE: EMULATION CONFIRMED", 44, 54, C.YELLOW);

        const vis = this.sid ? this.sid.getVisualizerData() : null;
        let bassEnergy = 0.5;
        if (vis && vis.length > 8) {
            bassEnergy = (vis[1] + vis[2] + vis[3]) / (3 * 255);
        }

        const outerRadius = 55 + Math.sin(this.globalTime * 2) * 2;
        const pupilRadius = 14 + bassEnergy * 18;

        this.ctx.strokeStyle = PALETTE[C.DARK_GREY].hex;
        this.ctx.lineWidth = 1;
        this.ctx.beginPath();
        this.ctx.arc(cx, cy, outerRadius + 8, 0, Math.PI * 2);
        this.ctx.stroke();

        const numRays = 24;
        for (let i = 0; i < numRays; i++) {
            const angle = (i / numRays) * Math.PI * 2 + this.globalTime * 0.6;
            const x1 = cx + Math.cos(angle) * pupilRadius;
            const y1 = cy + Math.sin(angle) * pupilRadius;
            const x2 = cx + Math.cos(angle) * outerRadius;
            const y2 = cy + Math.sin(angle) * outerRadius;

            const rayColor = (i % 3 === 0) ? C.LIGHT_RED : ((i % 2 === 0) ? C.ORANGE : C.PURPLE);
            this.ctx.strokeStyle = PALETTE[rayColor].hex;
            this.ctx.beginPath();
            this.ctx.moveTo(x1, y1);
            this.ctx.lineTo(x2, y2);
            this.ctx.stroke();
        }

        this.ctx.fillStyle = PALETTE[C.BLACK].hex;
        this.ctx.beginPath();
        this.ctx.arc(cx, cy, pupilRadius, 0, Math.PI * 2);
        this.ctx.fill();

        this.ctx.fillStyle = PALETTE[C.WHITE].hex;
        this.ctx.fillRect(cx - Math.floor(pupilRadius * 0.4), cy - Math.floor(pupilRadius * 0.4), 4, 4);

        this.ctx.strokeStyle = PALETTE[C.GREEN].hex;
        this.ctx.strokeRect(cx - 75, cy - 75, 150, 150);
        this.ctx.strokeRect(cx - 4, cy - 4, 8, 8);

        window.C64.drawText(this.ctx, `PUPIL DILATION: ${(pupilRadius * 1.5).toFixed(1)}MM`, 108, 218, C.GREEN);
        window.C64.drawText(this.ctx, `HEART RATE: ${Math.floor(72 + bassEnergy * 25)} BPM`, 128, 230, C.LIGHT_GREEN);
    }

    renderTwister(xCenter, radius, timeOffset) {
        const C = window.C64.C;
        const PALETTE = window.C64.PALETTE;
        const step = 4;
        const twisterPalette = [C.RED, C.LIGHT_RED, C.ORANGE, C.YELLOW, C.WHITE, C.YELLOW, C.ORANGE, C.LIGHT_RED];
        
        for (let y = 40; y < 220; y += step) {
            const angle = timeOffset + (y * 0.05);
            const x1 = Math.floor(xCenter + Math.sin(angle) * radius);
            const x2 = Math.floor(xCenter + Math.sin(angle + Math.PI * 0.5) * radius);
            const x3 = Math.floor(xCenter + Math.sin(angle + Math.PI) * radius);
            const x4 = Math.floor(xCenter + Math.sin(angle + Math.PI * 1.5) * radius);

            const points = [x1, x2, x3, x4].sort((a, b) => a - b);
            const colIdx = Math.floor((Math.sin(angle) * 0.5 + 0.5) * (twisterPalette.length - 1));
            this.ctx.fillStyle = PALETTE[twisterPalette[colIdx]].hex;
            this.ctx.fillRect(points[0], y, points[3] - points[0], step - 1);
        }
    }

    renderPart4_TearsAndGreetings() {
        const C = window.C64.C;
        const PALETTE = window.C64.PALETTE;
        const cx = this.TOTAL_W / 2;
        const cy = 110;

        this.ctx.fillStyle = PALETTE[C.BLACK].hex;
        this.ctx.fillRect(0, 0, this.TOTAL_W, this.TOTAL_H);

        this.stars.forEach(star => {
            star.z -= 2.5;
            if (star.z <= 0) {
                star.z = 300;
                star.x = (Math.random() - 0.5) * 400;
                star.y = (Math.random() - 0.5) * 400;
            }

            const k = 140 / star.z;
            const px = Math.floor(cx + star.x * k);
            const py = Math.floor(cy + star.y * k);

            if (px >= 0 && px < this.TOTAL_W && py >= 0 && py < this.TOTAL_H) {
                const brightness = star.z < 80 ? C.WHITE : (star.z < 180 ? C.LIGHT_BLUE : C.BLUE);
                const size = star.z < 60 ? 2 : 1;
                this.ctx.fillStyle = PALETTE[brightness].hex;
                this.ctx.fillRect(px, py, size, size);
            }
        });

        const bannerY = 40;
        this.ctx.fillStyle = PALETTE[C.DARK_GREY].hex;
        this.ctx.fillRect(16, bannerY - 8, this.TOTAL_W - 32, 52);
        this.ctx.strokeStyle = PALETTE[C.CYAN].hex;
        this.ctx.strokeRect(16, bannerY - 8, this.TOTAL_W - 32, 52);

        window.C64.drawText(this.ctx, "================================================", 20, bannerY, C.CYAN);
        window.C64.drawText(this.ctx, "   B L A D E   R U N N E R   / /   C 6 4        ", 20, bannerY + 12, C.WHITE);
        window.C64.drawText(this.ctx, "   ALL THOSE MOMENTS LOST LIKE TEARS IN RAIN    ", 20, bannerY + 24, C.LIGHT_RED);
        window.C64.drawText(this.ctx, "================================================", 20, bannerY + 36, C.CYAN);

        this.renderSidVoiceEqualizer(28, 120);
        this.renderSineScroller(this.scrollerGreetings, 224, C.LIGHT_GREEN);
    }

    renderSidVoiceEqualizer(x, y) {
        const C = window.C64.C;
        const PALETTE = window.C64.PALETTE;
        const voiceNames = [
            "SID1 V1 [CS80 LEAD]",
            "SID1 V2 [SUB-BASS]",
            "SID1 V3 [RAIN NOISE]",
            "SID2 V4 [ARP 16TH]",
            "SID2 V5 [PAD CHORD]",
            "SID2 V6 [BELLS/SAM]"
        ];

        window.C64.drawText(this.ctx, "2x MOS 8580 ACTIVE CHIPS ($D400 / $D420):", x + 10, y - 12, C.YELLOW);

        const vis = this.sid ? this.sid.getVisualizerData() : null;

        for (let i = 0; i < 6; i++) {
            const vy = y + i * 13;
            const isMuted = this.sid ? this.sid.voiceMutes[i] : false;
            const col = isMuted ? C.DARK_GREY : ((i < 3) ? C.CYAN : C.LIGHT_BLUE);
            
            window.C64.drawText(this.ctx, voiceNames[i], x, vy, col);

            let barLen = 12;
            if (vis && !isMuted) {
                const sample = vis[(i * 18 + 5) % vis.length] || 0;
                barLen = Math.floor((sample / 255) * 60) + 4;
            }

            this.ctx.fillStyle = PALETTE[col].hex;
            this.ctx.fillRect(x + 180, vy + 2, barLen, 6);
        }
    }

    renderRain() {
        const PALETTE = window.C64.PALETTE;
        this.rainDrops.forEach(drop => {
            drop.y += drop.speed;
            drop.x -= 0.8;
            if (drop.y > this.TOTAL_H) {
                drop.y = -10;
                drop.x = Math.random() * (this.TOTAL_W + 40);
            }
            this.ctx.fillStyle = PALETTE[drop.color].hex;
            this.ctx.fillRect(Math.floor(drop.x), Math.floor(drop.y), 1, drop.len);
        });
    }

    renderRasterBar(startY, height, time, colors) {
        const PALETTE = window.C64.PALETTE;
        for (let i = 0; i < height; i++) {
            const idx = Math.floor((Math.sin(time + i * 0.2) * 0.5 + 0.5) * (colors.length - 1));
            this.ctx.fillStyle = PALETTE[colors[idx]].hex;
            this.ctx.fillRect(0, startY + i, this.TOTAL_W, 1);
        }
    }

    renderSineScroller(text, baseY, colorIdx) {
        this.scrollerX -= 2.2;
        const charWidth = 8;
        const totalTextWidth = text.length * charWidth;
        if (this.scrollerX < -totalTextWidth) {
            this.scrollerX = this.TOTAL_W;
        }

        for (let i = 0; i < text.length; i++) {
            const charX = Math.floor(this.scrollerX + i * charWidth);
            if (charX > -8 && charX < this.TOTAL_W) {
                const charY = Math.floor(baseY + Math.sin((charX + this.globalTime * 80) * 0.035) * 8);
                window.C64.drawChar(this.ctx, text[i], charX, charY, colorIdx, 1);
            }
        }
    }
}

window.C64DemoEngine = C64DemoEngine;
