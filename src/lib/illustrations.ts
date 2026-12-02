/**
 * Original, locally generated, non-identifying "instant photo" illustrations
 * for the memories wall and floating polaroids. No real people, no stock
 * imagery, no licensed characters — just moods of the nights the booth is for.
 */
import { rng } from './anim';
import { SRC_W, SRC_H } from './photoCanvas';

export interface Moment {
  id: string;
  caption: string;
  theme: string;
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number, r: () => number) => void;
}

const TAU = Math.PI * 2;

function bokeh(ctx: CanvasRenderingContext2D, w: number, h: number, r: () => number, n: number, colors: string[], maxR = 60) {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < n; i++) {
    const x = r() * w;
    const y = r() * h;
    const rad = 8 + r() * maxR;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    const c = colors[i % colors.length];
    g.addColorStop(0, c);
    g.addColorStop(0.7, c.replace(/[\d.]+\)$/, '0.15)'));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function star4(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU - Math.PI / 2;
    const rr = i % 2 ? s * 0.24 : s;
    ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.fill();
  ctx.restore();
}

function heart(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.35);
  ctx.bezierCurveTo(x - s, y - s * 0.3, x - s * 0.5, y - s, x, y - s * 0.45);
  ctx.bezierCurveTo(x + s * 0.5, y - s, x + s, y - s * 0.3, x, y + s * 0.35);
  ctx.closePath();
}

function sky(ctx: CanvasRenderingContext2D, w: number, h: number, stops: [number, string][]) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  for (const [o, c] of stops) g.addColorStop(o, c);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

export const MOMENTS: Moment[] = [
  {
    id: 'lights',
    caption: 'friday night lights',
    theme: 'Football games',
    draw(ctx, w, h, r) {
      sky(ctx, w, h, [[0, '#231B3A'], [0.55, '#9C4A78'], [0.78, '#F08C8C'], [1, '#FFC796']]);
      bokeh(ctx, w, h * 0.6, r, 18, ['rgba(255,236,190,0.55)', 'rgba(255,170,190,0.45)'], 50);
      // Light towers.
      for (const tx of [w * 0.18, w * 0.82]) {
        ctx.fillStyle = '#1C1626';
        ctx.fillRect(tx - 6, h * 0.22, 12, h * 0.6);
        ctx.fillRect(tx - 70, h * 0.17, 140, 64);
        for (let i = 0; i < 4; i++)
          for (let j = 0; j < 2; j++) {
            const lx = tx - 52 + i * 35;
            const ly = h * 0.17 + 16 + j * 30;
            const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, 70);
            g.addColorStop(0, 'rgba(255,250,225,1)');
            g.addColorStop(0.15, 'rgba(255,240,200,0.8)');
            g.addColorStop(1, 'rgba(255,220,170,0)');
            ctx.fillStyle = g;
            ctx.fillRect(lx - 70, ly - 70, 140, 140);
          }
      }
      // Field.
      ctx.fillStyle = '#2F5A3E';
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(w * 0.12, h * 0.72);
      ctx.lineTo(w * 0.88, h * 0.72);
      ctx.lineTo(w, h);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 3;
      for (let i = 0; i <= 8; i++) {
        const t = i / 8;
        ctx.beginPath();
        ctx.moveTo(w * 0.12 + t * w * 0.76, h * 0.72);
        ctx.lineTo(t * w, h);
        ctx.stroke();
      }
      // Crowd (abstract shapes).
      ctx.fillStyle = '#17121F';
      for (let i = 0; i < 26; i++) {
        const x = (i / 25) * w;
        const y = h * 0.74 + (r() - 0.5) * 8;
        ctx.beginPath();
        ctx.arc(x, y - 10, 18 + r() * 8, Math.PI, 0);
        ctx.fill();
      }
      ctx.fillRect(0, h * 0.73, w, 14);
      // Raised foam finger / pennant.
      ctx.fillStyle = '#EF728F';
      ctx.beginPath();
      ctx.moveTo(w * 0.6, h * 0.62);
      ctx.lineTo(w * 0.76, h * 0.56);
      ctx.lineTo(w * 0.6, h * 0.5);
      ctx.fill();
      ctx.fillStyle = '#FFF3D4';
      ctx.fillRect(w * 0.595, h * 0.5, 7, h * 0.24);
    },
  },
  {
    id: 'dance',
    caption: 'homecoming ✶',
    theme: 'School dances',
    draw(ctx, w, h, r) {
      sky(ctx, w, h, [[0, '#2A1430'], [0.6, '#5A2150'], [1, '#B4477A']]);
      // Light beams.
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const beams = ['rgba(239,114,143,0.32)', 'rgba(255,243,212,0.26)', 'rgba(170,140,255,0.22)'];
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = beams[i % 3];
        ctx.beginPath();
        ctx.moveTo(w / 2, h * 0.28);
        const a = -0.9 + i * 0.36;
        ctx.lineTo(w / 2 + Math.sin(a) * h * 1.2 - 90, h * 1.1);
        ctx.lineTo(w / 2 + Math.sin(a) * h * 1.2 + 90, h * 1.1);
        ctx.fill();
      }
      ctx.restore();
      // String.
      ctx.strokeStyle = '#C9C0B6';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(w / 2, 0);
      ctx.lineTo(w / 2, h * 0.16);
      ctx.stroke();
      // Disco ball.
      const R = w * 0.17;
      const cx = w / 2;
      const cy = h * 0.16 + R;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, TAU);
      ctx.clip();
      for (let y = -R; y < R; y += 22)
        for (let x = -R; x < R; x += 22) {
          const l = 90 + r() * 140 - (x + y) * 0.25;
          ctx.fillStyle = `rgb(${l},${l * 0.95},${l})`;
          ctx.fillRect(cx + x, cy + y, 20, 20);
        }
      const sh = ctx.createRadialGradient(cx - R * 0.4, cy - R * 0.4, 0, cx, cy, R);
      sh.addColorStop(0, 'rgba(255,255,255,0.35)');
      sh.addColorStop(1, 'rgba(20,0,30,0.55)');
      ctx.fillStyle = sh;
      ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
      ctx.restore();
      for (let i = 0; i < 16; i++) star4(ctx, r() * w, r() * h, 6 + r() * 18, 'rgba(255,243,212,0.9)');
      bokeh(ctx, w, h, r, 14, ['rgba(239,114,143,0.5)', 'rgba(255,220,160,0.4)'], 40);
      // Dance floor.
      for (let i = 0; i < 6; i++)
        for (let j = 0; j < 3; j++) {
          ctx.fillStyle = (i + j) % 2 ? 'rgba(239,114,143,0.55)' : 'rgba(255,243,212,0.35)';
          ctx.fillRect((i / 6) * w, h * 0.82 + j * (h * 0.06), w / 6 + 1, h * 0.06 + 1);
        }
    },
  },
  {
    id: 'props',
    caption: 'best friends, obviously',
    theme: 'Best friends',
    draw(ctx, w, h, r) {
      sky(ctx, w, h, [[0, '#FFE7B8'], [1, '#FFD08A']]);
      // Scalloped backdrop.
      ctx.fillStyle = '#F6A5B5';
      for (let i = 0; i < 9; i++) {
        ctx.beginPath();
        ctx.arc((i + 0.5) * (w / 9), 0, w / 18, 0, Math.PI);
        ctx.fill();
      }
      // Heart sunglasses.
      ctx.save();
      ctx.translate(w * 0.5, h * 0.36);
      ctx.rotate(-0.12);
      ctx.fillStyle = '#E04F72';
      heart(ctx, -110, 0, 110);
      ctx.fill();
      heart(ctx, 110, 0, 110);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.ellipse(-140, -40, 22, 10, -0.5, 0, TAU);
      ctx.ellipse(80, -40, 22, 10, -0.5, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#E04F72';
      ctx.fillRect(-20, -26, 40, 14);
      ctx.restore();
      // Mustache on a stick.
      ctx.save();
      ctx.translate(w * 0.3, h * 0.68);
      ctx.rotate(0.3);
      ctx.fillStyle = '#C9A06B';
      ctx.fillRect(-6, 0, 12, h * 0.35);
      ctx.fillStyle = '#1E1A17';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-40, -50, -110, -10, -130, -40);
      ctx.bezierCurveTo(-110, 20, -40, 20, 0, 6);
      ctx.bezierCurveTo(40, 20, 110, 20, 130, -40);
      ctx.bezierCurveTo(110, -10, 40, -50, 0, 0);
      ctx.fill();
      ctx.restore();
      // Star wand.
      ctx.save();
      ctx.translate(w * 0.74, h * 0.66);
      ctx.rotate(-0.25);
      ctx.fillStyle = '#FFF3D4';
      ctx.fillRect(-5, 0, 10, h * 0.4);
      ctx.restore();
      star4(ctx, w * 0.74, h * 0.64, 70, '#F5C443');
      // Speech bubble.
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(w * 0.08, h * 0.08, w * 0.3, h * 0.12, 30);
      ctx.fill();
      ctx.fillStyle = '#1E1A17';
      ctx.font = '700 58px "Fredoka Variable", "Fredoka", system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('BFF', w * 0.23, h * 0.14);
      for (let i = 0; i < 30; i++) {
        ctx.fillStyle = ['#EF728F', '#FFFFFF', '#1E1A17'][i % 3];
        ctx.fillRect(r() * w, r() * h, 8, 14);
      }
    },
  },
  {
    id: 'senior',
    caption: 'senior night',
    theme: 'Senior nights',
    draw(ctx, w, h, r) {
      sky(ctx, w, h, [[0, '#FBE3E8'], [1, '#F3B9C6']]);
      // Bunting.
      const cols = ['#EF728F', '#FFF3D4', '#E7C36A', '#1E1A17'];
      ctx.strokeStyle = '#8C6E60';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.06);
      ctx.quadraticCurveTo(w / 2, h * 0.2, w, h * 0.06);
      ctx.stroke();
      for (let i = 0; i < 9; i++) {
        const t = (i + 0.5) / 9;
        const x = t * w;
        const y = h * 0.06 + Math.sin(t * Math.PI) * h * 0.07;
        ctx.fillStyle = cols[i % 4];
        ctx.beginPath();
        ctx.moveTo(x - 38, y);
        ctx.lineTo(x + 38, y);
        ctx.lineTo(x, y + 80);
        ctx.fill();
      }
      // Balloons.
      const balloons: [number, number, number, string][] = [
        [0.3, 0.42, 120, '#EF728F'],
        [0.52, 0.34, 135, '#E7C36A'],
        [0.72, 0.45, 115, '#FFF3D4'],
        [0.44, 0.55, 105, '#F6A5B5'],
        [0.62, 0.58, 100, '#EF728F'],
      ];
      for (const [bx, by, br, c] of balloons) {
        const x = bx * w;
        const y = by * h;
        ctx.strokeStyle = 'rgba(80,60,50,0.6)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, y + br * 1.15);
        ctx.quadraticCurveTo(x + 30, y + br * 2, w * 0.5, h * 0.98);
        ctx.stroke();
        const g = ctx.createRadialGradient(x - br * 0.35, y - br * 0.45, br * 0.1, x, y, br * 1.2);
        g.addColorStop(0, 'rgba(255,255,255,0.75)');
        g.addColorStop(0.25, c);
        g.addColorStop(1, c);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(x, y, br, br * 1.15, 0, 0, TAU);
        ctx.fill();
      }
      for (let i = 0; i < 12; i++) star4(ctx, r() * w, h * 0.15 + r() * h * 0.7, 8 + r() * 14, '#FFFFFF');
    },
  },
  {
    id: 'games',
    caption: 'game night chaos',
    theme: 'Game nights',
    draw(ctx, w, h, r) {
      // Table from above.
      ctx.fillStyle = '#8A5A3C';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 9; i++) {
        ctx.fillStyle = i % 2 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.04)';
        ctx.fillRect(0, (i / 9) * h, w, h / 9);
      }
      // Board.
      ctx.save();
      ctx.translate(w * 0.42, h * 0.45);
      ctx.rotate(-0.12);
      ctx.fillStyle = '#FFF3D4';
      ctx.fillRect(-260, -260, 520, 520);
      const tiles = ['#EF728F', '#E7C36A', '#8FB9A8', '#F6A5B5'];
      for (let i = 0; i < 10; i++) {
        for (const [x, y] of [[-260 + i * 52, -260], [-260 + i * 52, 208], [-260, -260 + i * 52], [208, -260 + i * 52]]) {
          ctx.fillStyle = tiles[(i + (x > 0 ? 1 : 0)) % 4];
          ctx.fillRect(x + 3, y + 3, 46, 46);
        }
      }
      ctx.fillStyle = '#1E1A17';
      ctx.font = '700 56px "Fredoka Variable", system-ui';
      ctx.textAlign = 'center';
      ctx.fillText('GO!', 0, 18);
      ctx.restore();
      // Dice.
      const die = (x: number, y: number, a: number, n: number) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(a);
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.fillRect(-40, -34, 86, 86);
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.roundRect(-44, -44, 88, 88, 16);
        ctx.fill();
        ctx.fillStyle = '#1E1A17';
        const pips: Record<number, [number, number][]> = {
          5: [[-22, -22], [22, -22], [0, 0], [-22, 22], [22, 22]],
          3: [[-22, -22], [0, 0], [22, 22]],
        };
        for (const [px, py] of pips[n]) {
          ctx.beginPath();
          ctx.arc(px, py, 8, 0, TAU);
          ctx.fill();
        }
        ctx.restore();
      };
      die(w * 0.82, h * 0.2, 0.4, 5);
      die(w * 0.88, h * 0.36, -0.3, 3);
      // Popcorn bowl.
      ctx.fillStyle = '#EF728F';
      ctx.beginPath();
      ctx.arc(w * 0.82, h * 0.82, 150, 0, TAU);
      ctx.fill();
      for (let i = 0; i < 60; i++) {
        const a = r() * TAU;
        const d = r() * 120;
        ctx.fillStyle = i % 4 ? '#FFF6DF' : '#F2D27A';
        ctx.beginPath();
        ctx.arc(w * 0.82 + Math.cos(a) * d, h * 0.82 + Math.sin(a) * d, 14 + r() * 10, 0, TAU);
        ctx.fill();
      }
      // Cards.
      for (let i = 0; i < 4; i++) {
        ctx.save();
        ctx.translate(w * 0.14 + i * 30, h * 0.84 - i * 6);
        ctx.rotate(-0.5 + i * 0.22);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(-55, -80, 110, 160);
        ctx.fillStyle = i % 2 ? '#EF728F' : '#1E1A17';
        heart(ctx, 0, 6, 34);
        ctx.fill();
        ctx.restore();
      }
    },
  },
  {
    id: 'fair',
    caption: 'market day magic',
    theme: 'Market Day',
    draw(ctx, w, h, r) {
      sky(ctx, w, h, [[0, '#1B1838'], [0.7, '#4A2E5C'], [1, '#C25C7C']]);
      bokeh(ctx, w, h, r, 16, ['rgba(255,220,150,0.45)', 'rgba(239,114,143,0.4)'], 45);
      const cx = w * 0.58;
      const cy = h * 0.46;
      const R = w * 0.36;
      ctx.strokeStyle = 'rgba(255,243,212,0.5)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, TAU);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, R * 0.55, 0, TAU);
      ctx.stroke();
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU;
        ctx.strokeStyle = 'rgba(255,243,212,0.35)';
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
        ctx.stroke();
        for (let k = 1; k <= 6; k++) {
          const lx = cx + Math.cos(a) * R * (k / 6);
          const ly = cy + Math.sin(a) * R * (k / 6);
          const c = k % 2 ? 'rgba(255,214,140,1)' : 'rgba(239,114,143,1)';
          const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, 16);
          g.addColorStop(0, c);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.fillRect(lx - 16, ly - 16, 32, 32);
        }
        // Gondola.
        const gx = cx + Math.cos(a) * R;
        const gy = cy + Math.sin(a) * R;
        ctx.fillStyle = ['#EF728F', '#E7C36A', '#FFF3D4'][i % 3];
        ctx.beginPath();
        ctx.roundRect(gx - 16, gy + 4, 32, 26, 8);
        ctx.fill();
      }
      ctx.strokeStyle = '#0F0D1E';
      ctx.lineWidth = 16;
      ctx.beginPath();
      ctx.moveTo(cx - R * 0.5, h);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + R * 0.5, h);
      ctx.stroke();
      // Booth tent silhouette.
      ctx.fillStyle = '#120F22';
      ctx.fillRect(0, h * 0.8, w, h * 0.2);
      ctx.fillStyle = '#EF728F';
      ctx.beginPath();
      ctx.moveTo(w * 0.02, h * 0.82);
      ctx.lineTo(w * 0.17, h * 0.68);
      ctx.lineTo(w * 0.32, h * 0.82);
      ctx.fill();
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = i % 2 ? '#FFF3D4' : '#EF728F';
        ctx.fillRect(w * 0.02 + i * (w * 0.06), h * 0.82, w * 0.06, 26);
      }
    },
  },
  {
    id: 'sunset',
    caption: 'just a tuesday',
    theme: 'Everyday moments',
    draw(ctx, w, h, r) {
      sky(ctx, w, h, [[0, '#F6A5B5'], [0.5, '#FFC796'], [1, '#FFE7B8']]);
      const g = ctx.createRadialGradient(w * 0.5, h * 0.62, 0, w * 0.5, h * 0.62, w * 0.6);
      g.addColorStop(0, 'rgba(255,250,230,1)');
      g.addColorStop(0.18, 'rgba(255,238,200,0.9)');
      g.addColorStop(1, 'rgba(255,200,160,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#FFF6E4';
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.62, w * 0.14, 0, TAU);
      ctx.fill();
      // Clouds.
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      for (let i = 0; i < 4; i++) {
        const x = r() * w;
        const y = h * 0.12 + r() * h * 0.3;
        for (let k = 0; k < 4; k++) {
          ctx.beginPath();
          ctx.ellipse(x + k * 40, y + (k % 2) * 8, 60, 26, 0, 0, TAU);
          ctx.fill();
        }
      }
      // Hills.
      ctx.fillStyle = '#C46A86';
      ctx.beginPath();
      ctx.moveTo(0, h * 0.75);
      ctx.quadraticCurveTo(w * 0.3, h * 0.62, w * 0.6, h * 0.76);
      ctx.quadraticCurveTo(w * 0.85, h * 0.68, w, h * 0.72);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.fill();
      ctx.fillStyle = '#7E3A58';
      ctx.beginPath();
      ctx.moveTo(0, h * 0.86);
      ctx.quadraticCurveTo(w * 0.5, h * 0.76, w, h * 0.88);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.fill();
      // Paper plane.
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(w * 0.72, h * 0.3);
      ctx.lineTo(w * 0.86, h * 0.24);
      ctx.lineTo(w * 0.77, h * 0.35);
      ctx.fill();
      ctx.setLineDash([10, 12]);
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(w * 0.2, h * 0.42);
      ctx.bezierCurveTo(w * 0.4, h * 0.2, w * 0.55, h * 0.45, w * 0.72, h * 0.31);
      ctx.stroke();
      ctx.setLineDash([]);
    },
  },
  {
    id: 'confetti',
    caption: 'we did it!!',
    theme: 'Big wins',
    draw(ctx, w, h, r) {
      sky(ctx, w, h, [[0, '#EF728F'], [1, '#D9546F']]);
      const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * 0.7);
      g.addColorStop(0, 'rgba(255,243,212,0.55)');
      g.addColorStop(1, 'rgba(255,243,212,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      // Crown.
      ctx.save();
      ctx.translate(w / 2, h * 0.48);
      ctx.fillStyle = '#F2C75C';
      ctx.beginPath();
      ctx.moveTo(-170, 80);
      ctx.lineTo(-190, -70);
      ctx.lineTo(-90, 0);
      ctx.lineTo(0, -110);
      ctx.lineTo(90, 0);
      ctx.lineTo(190, -70);
      ctx.lineTo(170, 80);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(-170, 50, 340, 14);
      for (const [x, y, c] of [[-190, -70, '#FFF3D4'], [0, -110, '#FFF3D4'], [190, -70, '#FFF3D4'], [-80, 50, '#EF728F'], [80, 50, '#8FB9A8']] as [number, number, string][]) {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(x, y, 16, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
      for (let i = 0; i < 120; i++) {
        ctx.save();
        ctx.translate(r() * w, r() * h);
        ctx.rotate(r() * TAU);
        ctx.fillStyle = ['#FFF3D4', '#1E1A17', '#F2C75C', '#FFFFFF'][i % 4];
        ctx.fillRect(-6, -12, 12, 24);
        ctx.restore();
      }
      for (let i = 0; i < 8; i++) star4(ctx, r() * w, r() * h, 12 + r() * 20, '#FFFFFF');
    },
  },
];

/** Render a moment into a source canvas (photo-window sized), with film finish. */
export function renderMoment(m: Moment, scale = 0.5): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.round(SRC_W * scale);
  c.height = Math.round(SRC_H * scale);
  const ctx = c.getContext('2d')!;
  ctx.save();
  ctx.scale(scale, scale);
  m.draw(ctx, SRC_W, SRC_H, rng(m.id.length * 97 + m.id.charCodeAt(0)));
  ctx.restore();
  // Light leak for that instant-film feel.
  const leak = ctx.createRadialGradient(c.width, 0, 0, c.width, 0, c.width * 0.7);
  leak.addColorStop(0, 'rgba(255,170,90,0.28)');
  leak.addColorStop(1, 'rgba(255,170,90,0)');
  ctx.fillStyle = leak;
  ctx.fillRect(0, 0, c.width, c.height);
  return c;
}
