import type { ArtPattern } from '../data/canvasCards';

type Rnd = () => number;
type Painter = (ctx: CanvasRenderingContext2D, w: number, h: number, pal: string[], rnd: Rnd) => void;

function mulberry32(seed: number): Rnd {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seedOf(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const pick = (pal: string[], rnd: Rnd) => pal[1 + Math.floor(rnd() * (pal.length - 1))];

function grain(ctx: CanvasRenderingContext2D, w: number, h: number, rnd: Rnd, amount: number) {
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rnd() - 0.5) * 255 * amount;
    d[i] += n;
    d[i + 1] += n;
    d[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
}

function vignette(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.32, w / 2, h / 2, Math.max(w, h) * 0.78);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(0,0,0,0.45)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

const silk: Painter = (ctx, w, h, pal, rnd) => {
  ctx.fillStyle = pal[0];
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) {
    const y0 = (i / 26) * h + rnd() * 40;
    const amp = 30 + rnd() * 90;
    const freq = 1.5 + rnd() * 3;
    const phase = rnd() * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(-50, y0);
    for (let x = -50; x <= w + 50; x += 20) {
      ctx.lineTo(x, y0 + Math.sin((x / w) * Math.PI * freq + phase) * amp);
    }
    ctx.lineTo(w + 50, h + 50);
    ctx.lineTo(-50, h + 50);
    ctx.closePath();
    ctx.globalAlpha = 0.16 + rnd() * 0.2;
    ctx.fillStyle = pick(pal, rnd);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
};

const mesh: Painter = (ctx, w, h, pal, rnd) => {
  ctx.fillStyle = pal[0];
  ctx.fillRect(0, 0, w, h);
  for (let i = 1; i < pal.length; i++) {
    for (let k = 0; k < 6; k++) {
      const x = rnd() * w;
      const y = rnd() * h;
      const r = (0.2 + rnd() * 0.35) * Math.max(w, h);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, pal[i] + 'C8');
      g.addColorStop(1, pal[i] + '00');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
  }
  const base = ctx.createLinearGradient(0, 0, 0, h);
  base.addColorStop(0, pal[0] + '00');
  base.addColorStop(1, pal[0] + 'AA');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);
};

const rings: Painter = (ctx, w, h, pal, rnd) => {
  ctx.fillStyle = pal[0];
  ctx.fillRect(0, 0, w, h);
  const cx = w * (0.3 + rnd() * 0.4);
  const cy = h * (0.3 + rnd() * 0.4);
  for (let r = Math.hypot(w, h) * 0.7; r > 0; r -= 14 + rnd() * 18) {
    ctx.beginPath();
    ctx.arc(cx + (rnd() - 0.5) * 8, cy + (rnd() - 0.5) * 8, r, 0, Math.PI * 2);
    ctx.strokeStyle = pick(pal, rnd);
    ctx.globalAlpha = 0.25 + rnd() * 0.5;
    ctx.lineWidth = 2 + rnd() * 8;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
};

const orb: Painter = (ctx, w, h, pal, rnd) => {
  ctx.fillStyle = pal[0];
  ctx.fillRect(0, 0, w, h);
  const cx = w / 2 + (rnd() - 0.5) * w * 0.2;
  const cy = h / 2 + (rnd() - 0.5) * h * 0.2;
  const r = Math.min(w, h) * (0.28 + rnd() * 0.12);
  const halo = ctx.createRadialGradient(cx, cy, r * 0.8, cx, cy, r * 2.5);
  halo.addColorStop(0, pal[1] + '66');
  halo.addColorStop(1, pal[1] + '00');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, w, h);
  const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.35, r * 0.05, cx, cy, r);
  g.addColorStop(0, '#FFFFFF');
  g.addColorStop(0.25, pal[2]);
  g.addColorStop(0.65, pal[1]);
  g.addColorStop(1, pal[0]);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
};

const flow: Painter = (ctx, w, h, pal, rnd) => {
  ctx.fillStyle = pal[0];
  ctx.fillRect(0, 0, w, h);
  ctx.lineCap = 'round';
  for (let i = 0; i < 14; i++) {
    ctx.strokeStyle = pick(pal, rnd);
    ctx.globalAlpha = 0.35 + rnd() * 0.4;
    ctx.lineWidth = 10 + rnd() * 46;
    const y0 = rnd() * h;
    ctx.beginPath();
    ctx.moveTo(-w * 0.2, y0);
    ctx.bezierCurveTo(
      w * 0.3,
      y0 + (rnd() - 0.5) * h * 0.9,
      w * 0.6,
      y0 + (rnd() - 0.5) * h * 0.9,
      w * 1.2,
      y0 + (rnd() - 0.5) * h * 0.6
    );
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
};

const lattice: Painter = (ctx, w, h, pal, rnd) => {
  ctx.fillStyle = pal[0];
  ctx.fillRect(0, 0, w, h);
  const step = Math.max(26, w / 20);
  for (let y = step / 2; y < h; y += step) {
    for (let x = step / 2; x < w; x += step) {
      const warpAmt = Math.sin(x * 0.012 + y * 0.017) * step * 0.35;
      const r = 2.5 + (Math.sin(x * 0.02 + y * 0.013) * 0.5 + 0.5) * 4.5;
      ctx.beginPath();
      ctx.arc(x + warpAmt, y + warpAmt * 0.6, r, 0, Math.PI * 2);
      ctx.fillStyle = rnd() > 0.82 ? pal[2] : pal[1];
      ctx.globalAlpha = 0.5 + rnd() * 0.5;
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
};

const aurora: Painter = (ctx, w, h, pal, rnd) => {
  ctx.fillStyle = pal[0];
  ctx.fillRect(0, 0, w, h);
  for (let i = 1; i < pal.length; i++) {
    const x = (i / (pal.length - 1)) * w * 0.8 + (rnd() - 0.3) * w * 0.2;
    const bw = w * (0.16 + rnd() * 0.22);
    const g = ctx.createLinearGradient(x - bw, 0, x + bw, 0);
    g.addColorStop(0, pal[i] + '00');
    g.addColorStop(0.5, pal[i] + 'B8');
    g.addColorStop(1, pal[i] + '00');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - bw, -10);
    for (let y = -10; y <= h + 10; y += 30) ctx.lineTo(x - bw + Math.sin(y * 0.008 + i) * bw * 0.5, y);
    for (let y = h + 10; y >= -10; y -= 30) ctx.lineTo(x + bw + Math.sin(y * 0.008 + i * 2) * bw * 0.5, y);
    ctx.closePath();
    ctx.fill();
  }
};

const topo: Painter = (ctx, w, h, pal, rnd) => {
  ctx.fillStyle = pal[0];
  ctx.fillRect(0, 0, w, h);
  const cx = w * (0.35 + rnd() * 0.3);
  const cy = h * (0.4 + rnd() * 0.2);
  for (let r = 12; r < Math.hypot(w, h) * 0.62; r += 16 + rnd() * 10) {
    ctx.beginPath();
    for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.08) {
      const rr = r + Math.sin(a * 3 + r * 0.05) * r * 0.06 + Math.sin(a * 7 - r * 0.02) * r * 0.03;
      const x = cx + Math.cos(a) * rr * 1.25;
      const y = cy + Math.sin(a) * rr * 0.85;
      if (a === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.strokeStyle = r % 64 < 30 ? pal[2] : pal[1];
    ctx.globalAlpha = 0.35 + rnd() * 0.4;
    ctx.lineWidth = 1.5 + rnd() * 2.5;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
};

const stripes: Painter = (ctx, w, h, pal, rnd) => {
  ctx.fillStyle = pal[0];
  ctx.fillRect(0, 0, w, h);
  const span = Math.hypot(w, h);
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate(-0.26);
  let x = -span;
  while (x < span) {
    const bw = 18 + rnd() * 90;
    ctx.fillStyle = pick(pal, rnd);
    ctx.globalAlpha = 0.22 + rnd() * 0.6;
    ctx.fillRect(x, -span, bw, span * 2);
    x += bw + rnd() * 34;
  }
  ctx.restore();
  ctx.globalAlpha = 1;
};

const bloom: Painter = (ctx, w, h, pal, rnd) => {
  ctx.fillStyle = pal[0];
  ctx.fillRect(0, 0, w, h);
  const cx = w / 2;
  const cy = h / 2;
  const n = 9 + Math.floor(rnd() * 6);
  const len = Math.min(w, h) * 0.42;
  ctx.globalCompositeOperation = 'lighter';
  for (let ring = 0; ring < 2; ring++) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + ring * (Math.PI / n);
      const L = len * (ring ? 0.62 : 1);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      const g = ctx.createLinearGradient(0, 0, L, 0);
      const col = ring ? pal[2] : pal[1];
      g.addColorStop(0, col + '00');
      g.addColorStop(0.55, col + '88');
      g.addColorStop(1, col + '00');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(L / 2, 0, L / 2, L * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.globalCompositeOperation = 'source-over';
  const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, len * 0.18);
  core.addColorStop(0, '#FFFFFF');
  core.addColorStop(1, pal[2] + '00');
  ctx.fillStyle = core;
  ctx.fillRect(0, 0, w, h);
};

const shards: Painter = (ctx, w, h, pal, rnd) => {
  ctx.fillStyle = pal[0];
  ctx.fillRect(0, 0, w, h);
  const cols = 6;
  const rows = Math.max(6, Math.round((h / w) * cols));
  const pts: [number, number][][] = [];
  for (let r = 0; r <= rows; r++) {
    const row: [number, number][] = [];
    for (let c = 0; c <= cols; c++) {
      const jx = c > 0 && c < cols ? (rnd() - 0.5) * (w / cols) * 0.7 : 0;
      const jy = r > 0 && r < rows ? (rnd() - 0.5) * (h / rows) * 0.7 : 0;
      row.push([(c / cols) * w + jx, (r / rows) * h + jy]);
    }
    pts.push(row);
  }
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, pal[1]);
  grad.addColorStop(0.55, pal[2]);
  grad.addColorStop(1, pal[3] ?? pal[1]);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const a = pts[r][c];
      const b = pts[r][c + 1];
      const d = pts[r + 1][c];
      const e = pts[r + 1][c + 1];
      for (const tri of [
        [a, b, e],
        [a, e, d],
      ]) {
        ctx.beginPath();
        ctx.moveTo(tri[0][0], tri[0][1]);
        ctx.lineTo(tri[1][0], tri[1][1]);
        ctx.lineTo(tri[2][0], tri[2][1]);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.globalAlpha = 0.18 + rnd() * 0.7;
        ctx.fill();
        ctx.globalAlpha = 0.25;
        ctx.strokeStyle = pal[0];
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
  }
  ctx.globalAlpha = 1;
};

const moons: Painter = (ctx, w, h, pal, rnd) => {
  ctx.fillStyle = pal[0];
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 9; i++) {
    const r = Math.min(w, h) * (0.12 + rnd() * 0.24);
    const x = w * (0.15 + rnd() * 0.7);
    const y = h * (0.15 + rnd() * 0.7);
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
    const col = pick(pal, rnd);
    g.addColorStop(0, col + 'EE');
    g.addColorStop(1, col + '33');
    ctx.fillStyle = g;
    ctx.globalAlpha = 0.55 + rnd() * 0.4;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
};

const PAINTERS: Record<ArtPattern, Painter> = {
  silk,
  mesh,
  rings,
  orb,
  flow,
  lattice,
  aurora,
  topo,
  stripes,
  bloom,
  shards,
  moons,
};

/** Paints a deterministic abstract cover into a new canvas. */
export function paintCover(
  id: string,
  pattern: ArtPattern,
  palette: string[],
  w: number,
  h: number
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const rnd = mulberry32(seedOf(id));
  PAINTERS[pattern](ctx, w, h, palette, rnd);
  vignette(ctx, w, h);
  grain(ctx, w, h, rnd, 0.09);
  return canvas;
}

/** Shared blob-URL registry so every pooled copy reuses one decoded image. */
export const coverUrls = new Map<string, string>();
