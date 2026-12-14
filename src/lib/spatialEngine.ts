import { CARDS, CARD_BY_ID, HERO_INDEX, TILE_H, TILE_W, type PlacedCard } from '../data/canvasCards';
import { makeLens, unwarp, warp, zoomPath, type Lens, type WarpOut } from './lens';

export interface EngineCallbacks {
  /** A camera flight started (any open detail panel should hide). */
  onFlightStart: () => void;
  /** The camera arrived on a card and framed it. */
  onFocusArrive: (cardIndex: number) => void;
  /** The user started panning / zooming by hand. */
  onInteract: () => void;
}

export interface EngineOptions {
  stage: HTMLElement;
  layer: HTMLElement;
  bg: HTMLCanvasElement;
  mini: HTMLCanvasElement | null;
  hud: { zoom: HTMLElement | null; coords: HTMLElement | null; tile: HTMLElement | null };
  reduced: boolean;
  lens: number;
  callbacks: EngineCallbacks;
}

interface PoolEntry {
  el: HTMLElement;
  ci: number;
  sx: number;
  sy: number;
  shown: boolean;
}

interface Flight {
  interp: (t: number) => [number, number, number];
  start: number;
  dur: number;
  to: { x: number; y: number; z: number };
  onDone?: () => void;
}

interface DragState {
  id: number;
  sx: number;
  sy: number;
  lx: number;
  ly: number;
  lt: number;
  moved: boolean;
  touch: boolean;
  target: EventTarget | null;
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const easeInOut = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(t, 0, 1));
const mod = (a: number, n: number) => ((a % n) + n) % n;
/** The copy index within [base, base+2] whose residue mod 3 equals `s` (stable slot identity). */
const slotIndex = (base: number, s: number) => base + mod(s - base, 3);
const fmt = (v: number) => `${v < -0.5 ? '−' : '+'}${Math.abs(Math.round(v)).toLocaleString('en-US')}`;

const MAX_SPEED = 3.4; // px per ms
const WIDE = 900; // px — side panel layout above this width

function miniColor(c: PlacedCard): string {
  switch (c.type) {
    case 'hero':
      return '#F5F2EF';
    case 'art':
      return c.palette?.[1] ?? '#FF6B8B';
    case 'note':
      return c.color ?? '#FBBF24';
    case 'info':
      return '#4FD1FF';
    case 'quote':
      return '#8B7CFF';
    case 'marker':
      return 'rgba(245,242,239,0.4)';
    default:
      return '#FBBF24';
  }
}

export class SpatialEngine {
  readonly cam = { x: 0, y: 0, z: 1 };

  private o: EngineOptions;
  private ctx: CanvasRenderingContext2D | null;
  private miniCtx: CanvasRenderingContext2D | null = null;
  private miniBase: HTMLCanvasElement | null = null;
  private miniW = 0;
  private miniH = 0;
  private pool: PoolEntry[] = [];

  private zTarget = 1;
  private anchor: { fx: number; fy: number; wx: number; wy: number } | null = null;
  private vel = { x: 0, y: 0 };
  private flight: Flight | null = null;

  private userLens: number;
  private lensK: number;
  private lensTarget: number;
  private lens: Lens;

  private vw = 1;
  private vh = 1;
  private dpr = 1;
  private flatHalfW = 1;
  private flatHalfH = 1;
  private zMin = 0.3;
  private readonly zMax = 2.6;

  private raf = 0;
  private lastT = 0;
  private dirty = true;
  private lastChange = 0;
  private movingClass = false;

  private pointers = new Map<number, { x: number; y: number }>();
  private drag: DragState | null = null;
  private pinch: { dist: number; mx: number; my: number } | null = null;
  private trackpadUntil = 0;
  private lastTap = { t: 0, x: 0, y: 0 };
  private gestureScale = 1;

  private focusIndex = -1;
  private focusEls: HTMLElement[] = [];
  private hudCache = { zoom: '', coords: '', tile: '' };
  private readonly wv: WarpOut = { x: 0, y: 0, z: 0, phi: 0, ux: 1, uy: 0, k: 1 };
  private introTimer = 0;
  private destroyed = false;
  private reduced: boolean;

  constructor(opts: EngineOptions) {
    this.o = opts;
    this.ctx = opts.bg.getContext('2d');
    this.miniCtx = opts.mini ? opts.mini.getContext('2d') : null;
    this.reduced = opts.reduced || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.userLens = opts.lens;
    this.lensK = opts.lens;
    this.lensTarget = opts.lens;
    this.lens = makeLens(opts.lens, 1, 1);

    opts.layer.querySelectorAll<HTMLElement>('.cv-card').forEach((el) => {
      this.pool.push({
        el,
        ci: Number(el.dataset.card),
        sx: Number(el.dataset.sx),
        sy: Number(el.dataset.sy),
        shown: false,
      });
    });

    const s = opts.stage;
    s.addEventListener('pointerdown', this.onPointerDown);
    s.addEventListener('pointermove', this.onPointerMove);
    s.addEventListener('pointerup', this.onPointerUp);
    s.addEventListener('pointercancel', this.onPointerUp);
    s.addEventListener('wheel', this.onWheel, { passive: false });
    s.addEventListener('gesturestart', this.onGestureStart);
    s.addEventListener('gesturechange', this.onGestureChange);
    s.addEventListener('dragstart', this.prevent);
    s.addEventListener('contextmenu', this.onContextMenu);
    window.addEventListener('resize', this.onResize);

    this.resize();
  }

  /* ================================================================ */
  /* Public API                                                       */
  /* ================================================================ */

  startIntro() {
    const hero = CARDS[HERO_INDEX];
    const zo = this.overviewZoom();
    if (this.reduced) {
      this.setCamera(hero.x, hero.y, zo);
      return;
    }
    this.setCamera(hero.x - 760, hero.y - 520, this.zMin);
    this.introTimer = window.setTimeout(() => this.flyTo(hero.x, hero.y, zo, { minDur: 1600 }), 380);
  }

  setLens(k: number) {
    this.userLens = k;
    this.lensTarget = this.focusIndex >= 0 ? k * 0.22 : k;
    if (this.reduced) {
      this.lensK = this.lensTarget;
      this.applyLens();
    }
    this.markDirty();
  }

  setReduced(r: boolean) {
    this.reduced = r;
    if (!r) return;
    this.vel.x = 0;
    this.vel.y = 0;
    if (this.flight) {
      const f = this.flight;
      this.flight = null;
      this.setCamera(f.to.x, f.to.y, f.to.z);
      f.onDone?.();
    }
    this.lensK = this.lensTarget;
    this.applyLens();
    this.markDirty();
  }

  flyTo(x: number, y: number, z: number, opts: { onDone?: () => void; minDur?: number } = {}) {
    window.clearTimeout(this.introTimer);
    const tz = clamp(z, this.zMin, this.zMax);
    this.vel.x = 0;
    this.vel.y = 0;
    this.anchor = null;
    this.o.callbacks.onFlightStart();
    if (this.reduced) {
      this.flight = null;
      this.setCamera(x, y, tz);
      if (opts.onDone) requestAnimationFrame(() => opts.onDone?.());
      return;
    }
    const span = Math.max(this.vw, this.vh);
    const path = zoomPath([this.cam.x, this.cam.y, span / this.cam.z], [x, y, span / tz]);
    const dur = clamp(path.duration * 0.85, opts.minDur ?? 520, 1900);
    this.flight = { interp: path.interp, start: performance.now(), dur, to: { x, y, z: tz }, onDone: opts.onDone };
    this.markDirty();
  }

  focusCard(ci: number, copy?: { x: number; y: number }) {
    const card = CARDS[ci];
    if (!card) return;
    const pos = copy ?? this.nearestCopy(card.x, card.y);
    const fr = this.frameFor(card);
    this.focusIndex = -1;
    this.setFocusVisual(-1);
    this.lensTarget = this.userLens;
    this.flyTo(pos.x - fr.ox / fr.z, pos.y - fr.oy / fr.z, fr.z, {
      onDone: () => {
        this.focusIndex = ci;
        this.setFocusVisual(ci);
        this.lensTarget = this.userLens * 0.22;
        this.markDirty();
        this.o.callbacks.onFocusArrive(ci);
      },
    });
  }

  focusById(id: string) {
    const card = CARD_BY_ID.get(id);
    if (card) this.focusCard(card.index);
  }

  unfocus(zoomOut = true) {
    if (this.focusIndex < 0) return;
    const card = CARDS[this.focusIndex];
    this.focusIndex = -1;
    this.setFocusVisual(-1);
    this.lensTarget = this.userLens;
    if (zoomOut) {
      const pos = this.nearestCopy(card.x, card.y);
      const z = Math.max(this.zMin, Math.min(this.overviewZoom(), this.cam.z * 0.6));
      this.flyTo(pos.x, pos.y, z, { minDur: 680 });
    }
    this.markDirty();
  }

  home() {
    this.releaseFocus();
    const hero = CARDS[HERO_INDEX];
    const pos = this.nearestCopy(hero.x, hero.y);
    this.flyTo(pos.x, pos.y, this.overviewZoom(), { minDur: 760 });
  }

  explore() {
    const pool = CARDS.filter((c) => c.index !== this.focusIndex && c.type !== 'marker');
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (pick) this.focusCard(pick.index);
  }

  zoomStep(dir: 1 | -1) {
    this.interact();
    this.zoomAt(0, 0, dir > 0 ? 1.45 : 1 / 1.45);
  }

  nudge(dx: number, dy: number) {
    this.interact();
    this.flight = null;
    const z = this.cam.z;
    const vx = this.vel.x + (dx * 1.2) / z;
    const vy = this.vel.y + (dy * 1.2) / z;
    const sp = Math.hypot(vx, vy) * z;
    const f = sp > MAX_SPEED ? MAX_SPEED / sp : 1;
    this.vel.x = this.reduced ? 0 : vx * f;
    this.vel.y = this.reduced ? 0 : vy * f;
    if (this.reduced) {
      this.cam.x += (dx * 220) / z;
      this.cam.y += (dy * 220) / z;
    }
    this.markDirty();
  }

  /** Minimap navigation — tile-local coordinates, resolved to the nearest copy. */
  scrubTo(tx: number, ty: number, fly: boolean) {
    this.interact();
    const pos = this.nearestCopy(tx, ty);
    if (fly) {
      this.flyTo(pos.x, pos.y, this.cam.z, { minDur: 480 });
      return;
    }
    this.flight = null;
    this.vel.x = 0;
    this.vel.y = 0;
    this.anchor = null;
    this.cam.x = pos.x;
    this.cam.y = pos.y;
    this.markDirty();
  }

  debugState() {
    return {
      x: this.cam.x,
      y: this.cam.y,
      z: this.cam.z,
      zMin: this.zMin,
      focus: this.focusIndex,
      lens: this.lensK,
      flying: !!this.flight,
      speed: Math.hypot(this.vel.x, this.vel.y) * this.cam.z,
      visible: this.pool.filter((p) => p.shown).length,
    };
  }

  destroy() {
    this.destroyed = true;
    cancelAnimationFrame(this.raf);
    window.clearTimeout(this.introTimer);
    const s = this.o.stage;
    s.removeEventListener('pointerdown', this.onPointerDown);
    s.removeEventListener('pointermove', this.onPointerMove);
    s.removeEventListener('pointerup', this.onPointerUp);
    s.removeEventListener('pointercancel', this.onPointerUp);
    s.removeEventListener('wheel', this.onWheel);
    s.removeEventListener('gesturestart', this.onGestureStart);
    s.removeEventListener('gesturechange', this.onGestureChange);
    s.removeEventListener('dragstart', this.prevent);
    s.removeEventListener('contextmenu', this.onContextMenu);
    window.removeEventListener('resize', this.onResize);
    s.classList.remove('is-moving', 'is-grabbing');
  }

  /* ================================================================ */
  /* Camera helpers                                                   */
  /* ================================================================ */

  private setCamera(x: number, y: number, z: number) {
    this.flight = null;
    this.anchor = null;
    this.cam.x = x;
    this.cam.y = y;
    this.cam.z = clamp(z, this.zMin, this.zMax);
    this.zTarget = this.cam.z;
    this.markDirty();
  }

  private overviewZoom() {
    const base = this.vw < 640 ? 0.55 : this.vw < 1100 ? 0.74 : 0.9;
    return Math.max(this.zMin + 0.04, base);
  }

  private nearestCopy(bx: number, by: number) {
    return {
      x: bx + Math.round((this.cam.x - bx) / TILE_W) * TILE_W,
      y: by + Math.round((this.cam.y - by) / TILE_H) * TILE_H,
    };
  }

  private copyPos(ci: number, sx: number, sy: number) {
    const c = CARDS[ci];
    const ix = slotIndex(Math.round((this.cam.x - c.x) / TILE_W) - 1, sx);
    const iy = slotIndex(Math.round((this.cam.y - c.y) / TILE_H) - 1, sy);
    return { x: c.x + ix * TILE_W, y: c.y + iy * TILE_H };
  }

  /** Where a focused card should sit so the detail panel never covers it. */
  private frameFor(c: PlacedCard) {
    const W = this.vw;
    const H = this.vh;
    if (W >= WIDE) {
      const panel = Math.min(440, W * 0.38) + 28;
      const regionW = W - panel;
      const top = 72;
      const regionH = H - top - 28;
      const z = clamp(Math.min((regionW - 110) / c.w, (regionH - 70) / c.h), 0.45, this.zMax);
      return { z, ox: regionW / 2 - W / 2, oy: top + regionH / 2 - H / 2 };
    }
    const top = 64;
    const regionH = H * 0.5 - top;
    const z = clamp(Math.min((W - 44) / c.w, (regionH - 28) / c.h), 0.3, this.zMax);
    return { z, ox: 0, oy: top + regionH / 2 - H / 2 };
  }

  private releaseFocus() {
    if (this.focusIndex < 0) return;
    this.focusIndex = -1;
    this.setFocusVisual(-1);
    this.lensTarget = this.userLens;
  }

  private interact() {
    window.clearTimeout(this.introTimer);
    this.releaseFocus();
    this.o.callbacks.onInteract();
  }

  private setFocusVisual(ci: number) {
    this.focusEls.forEach((el) => el.classList.remove('is-focused'));
    this.focusEls = ci < 0 ? [] : this.pool.filter((p) => p.ci === ci).map((p) => p.el);
    this.focusEls.forEach((el) => el.classList.add('is-focused'));
  }

  private zoomAt(vx: number, vy: number, factor: number) {
    const f = unwarp(vx, vy, this.lens);
    const wx = this.cam.x + f.x / this.cam.z;
    const wy = this.cam.y + f.y / this.cam.z;
    this.flight = null;
    this.vel.x = 0;
    this.vel.y = 0;
    this.zTarget = clamp(this.zTarget * factor, this.zMin, this.zMax);
    this.anchor = { fx: f.x, fy: f.y, wx, wy };
    if (this.reduced) {
      this.cam.z = this.zTarget;
      this.cam.x = wx - f.x / this.cam.z;
      this.cam.y = wy - f.y / this.cam.z;
      this.anchor = null;
    }
    this.markDirty();
  }

  private toFlat(clientX: number, clientY: number) {
    return unwarp(clientX - this.vw / 2, clientY - this.vh / 2, this.lens);
  }

  /* ================================================================ */
  /* Layout                                                           */
  /* ================================================================ */

  private onResize = () => this.resize();

  resize() {
    const s = this.o.stage;
    this.vw = Math.max(1, s.clientWidth);
    this.vh = Math.max(1, s.clientHeight);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.o.bg.width = Math.round(this.vw * this.dpr);
    this.o.bg.height = Math.round(this.vh * this.dpr);
    this.applyLens();
    this.buildMiniBase();
    this.markDirty();
  }

  private applyLens() {
    this.lens = makeLens(this.lensK, this.vw, this.vh);
    const L = this.lens;
    const hx = this.vw / 2;
    const hy = this.vh / 2;
    const corner = unwarp(hx, hy, L);
    this.flatHalfW = Math.max(unwarp(hx, 0, L).x, corner.x) + 40;
    this.flatHalfH = Math.max(unwarp(0, hy, L).y, corner.y) + 40;
    // The 3×3 pool represents every copy within one tile of the camera, so
    // never let the visible flat region outgrow that.
    this.zMin = clamp(
      Math.max(this.flatHalfW / (TILE_W - 340), this.flatHalfH / (TILE_H - 325), 0.2),
      0.2,
      0.95
    );
    if (this.cam.z < this.zMin) this.cam.z = this.zMin;
    if (this.zTarget < this.zMin) this.zTarget = this.zMin;
    this.o.layer.style.perspective = `${L.D.toFixed(0)}px`;
    this.o.stage.style.setProperty('--lens', this.lensK.toFixed(3));
  }

  private buildMiniBase() {
    const mini = this.o.mini;
    if (!mini || !this.miniCtx) return;
    const cssW = mini.clientWidth;
    if (cssW < 10) {
      this.miniBase = null;
      return;
    }
    const cssH = Math.round((cssW * TILE_H) / TILE_W);
    this.miniW = cssW;
    this.miniH = cssH;
    mini.width = Math.round(cssW * this.dpr);
    mini.height = Math.round(cssH * this.dpr);
    mini.style.height = `${cssH}px`;

    const base = document.createElement('canvas');
    base.width = mini.width;
    base.height = mini.height;
    const b = base.getContext('2d');
    if (!b) return;
    b.scale(this.dpr, this.dpr);
    const sx = cssW / TILE_W;
    const sy = cssH / TILE_H;
    for (const c of CARDS) {
      b.fillStyle = miniColor(c);
      b.globalAlpha = c.type === 'marker' ? 0.5 : 0.7;
      for (const ox of [-1, 0, 1]) {
        for (const oy of [-1, 0, 1]) {
          const x = (c.x - c.w / 2 + TILE_W / 2 + ox * TILE_W) * sx;
          const y = (c.y - c.h / 2 + TILE_H / 2 + oy * TILE_H) * sy;
          const w = c.w * sx;
          const h = c.h * sy;
          if (x + w < 0 || y + h < 0 || x > cssW || y > cssH) continue;
          b.fillRect(x + 0.5, y + 0.5, Math.max(1, w - 1), Math.max(1, h - 1));
        }
      }
    }
    this.miniBase = base;
  }

  /* ================================================================ */
  /* Frame loop                                                       */
  /* ================================================================ */

  private markDirty() {
    this.dirty = true;
    this.schedule();
  }

  private schedule() {
    if (this.raf || this.destroyed) return;
    this.lastT = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  private frame = (now: number) => {
    this.raf = 0;
    if (this.destroyed) return;
    const dt = clamp(now - this.lastT, 0, 50);
    this.lastT = now;
    let animating = false;

    if (Math.abs(this.lensK - this.lensTarget) > 0.0005) {
      const a = this.reduced ? 1 : 1 - Math.exp(-dt / 170);
      this.lensK += (this.lensTarget - this.lensK) * a;
      if (Math.abs(this.lensK - this.lensTarget) <= 0.0005) this.lensK = this.lensTarget;
      this.applyLens();
      animating = true;
    }

    if (this.flight) {
      const f = this.flight;
      const t = f.dur <= 0 ? 1 : (now - f.start) / f.dur;
      if (t >= 1) {
        this.flight = null;
        this.cam.x = f.to.x;
        this.cam.y = f.to.y;
        this.cam.z = f.to.z;
        this.zTarget = f.to.z;
        f.onDone?.();
      } else {
        const [x, y, w] = f.interp(easeInOut(t));
        this.cam.x = x;
        this.cam.y = y;
        this.cam.z = clamp(Math.max(this.vw, this.vh) / w, this.zMin, this.zMax);
        this.zTarget = this.cam.z;
      }
      animating = true;
    } else {
      const lz = Math.log(this.cam.z / this.zTarget);
      if (Math.abs(lz) > 0.0004) {
        const a = this.reduced ? 1 : 1 - Math.exp(-dt / 85);
        this.cam.z = Math.exp(Math.log(this.cam.z) - lz * a);
        if (Math.abs(Math.log(this.cam.z / this.zTarget)) <= 0.0004) this.cam.z = this.zTarget;
        if (this.anchor) {
          this.cam.x = this.anchor.wx - this.anchor.fx / this.cam.z;
          this.cam.y = this.anchor.wy - this.anchor.fy / this.cam.z;
        }
        animating = true;
      } else if (this.anchor) {
        this.anchor = null;
      }

      const handHeld = !!this.drag?.moved || !!this.pinch;
      if (!handHeld && (this.vel.x !== 0 || this.vel.y !== 0)) {
        this.cam.x += this.vel.x * dt;
        this.cam.y += this.vel.y * dt;
        const decay = Math.exp(-dt / 320);
        this.vel.x *= decay;
        this.vel.y *= decay;
        if (Math.hypot(this.vel.x, this.vel.y) * this.cam.z < 0.004) {
          this.vel.x = 0;
          this.vel.y = 0;
        }
        animating = true;
      }
    }

    if (this.dirty || animating) {
      this.render();
      this.dirty = false;
      this.lastChange = now;
    }

    const active = animating || !!this.drag?.moved || !!this.pinch || now - this.lastChange < 180;
    if (active !== this.movingClass) {
      this.movingClass = active;
      // will-change only while moving; dropping it on settle re-rasterises text crisply
      this.o.stage.classList.toggle('is-moving', active);
    }
    if (active) this.raf = requestAnimationFrame(this.frame);
  };

  private render() {
    this.updateCards();
    this.drawBackground();
    this.drawMini();
    this.updateHud();
  }

  private updateCards() {
    const { x: cx, y: cy, z } = this.cam;
    const lens = this.lens;
    const wv = this.wv;
    const flat = lens.R === Infinity;
    const limX = this.vw / 2 + 24;
    const limY = this.vh / 2 + 24;
    const zs = z.toFixed(4);

    for (const e of this.pool) {
      const c = CARDS[e.ci];
      const ix = slotIndex(Math.round((cx - c.x) / TILE_W) - 1, e.sx);
      const iy = slotIndex(Math.round((cy - c.y) / TILE_H) - 1, e.sy);
      const sx = (c.x + ix * TILE_W - cx) * z;
      const sy = (c.y + iy * TILE_H - cy) * z;
      const hw = c.w * 0.5 * z;
      const hh = c.h * 0.5 * z;

      let visible = Math.abs(sx) - hw < this.flatHalfW && Math.abs(sy) - hh < this.flatHalfH;
      if (visible) {
        warp(sx, sy, lens, wv);
        visible =
          wv.phi < lens.phiCull &&
          Math.abs(wv.x * wv.k) - hw * wv.k < limX &&
          Math.abs(wv.y * wv.k) - hh * wv.k < limY;
      }

      if (!visible) {
        if (e.shown) {
          e.el.style.visibility = 'hidden';
          e.shown = false;
        }
        continue;
      }
      if (!e.shown) {
        e.el.style.visibility = 'visible';
        e.shown = true;
      }
      e.el.style.transform = flat
        ? `translate3d(${sx.toFixed(2)}px,${sy.toFixed(2)}px,0) scale(${zs})`
        : `translate3d(${wv.x.toFixed(2)}px,${wv.y.toFixed(2)}px,${wv.z.toFixed(2)}px) rotate3d(${(-wv.uy).toFixed(4)},${wv.ux.toFixed(4)},0,${wv.phi.toFixed(4)}rad) scale(${zs})`;
    }
  }

  private drawBackground() {
    const ctx = this.ctx;
    if (!ctx) return;
    const W = this.vw;
    const H = this.vh;
    const W2 = W / 2;
    const H2 = H / 2;
    const { x: cx, y: cy, z } = this.cam;
    const lens = this.lens;
    const wv = this.wv;

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    // Adaptive dot grid — spacing doubles/halves to stay 30–64 px on screen.
    let s = 40;
    while (s * z < 30) s *= 2;
    while (s * z > 64 && s > 10) s /= 2;
    const fx = this.flatHalfW / z;
    const fy = this.flatHalfH / z;
    const gx0 = Math.floor((cx - fx) / s);
    const gx1 = Math.ceil((cx + fx) / s);
    const gy0 = Math.floor((cy - fy) / s);
    const gy1 = Math.ceil((cy + fy) / s);
    const minor = new Path2D();
    const major = new Path2D();

    for (let gy = gy0; gy <= gy1; gy++) {
      const sy = (gy * s - cy) * z;
      for (let gx = gx0; gx <= gx1; gx++) {
        warp((gx * s - cx) * z, sy, lens, wv);
        if (wv.phi > lens.phiCull) continue;
        const px = W2 + wv.x * wv.k;
        const py = H2 + wv.y * wv.k;
        if (px < -3 || px > W + 3 || py < -3 || py > H + 3) continue;
        const isMajor = gx % 4 === 0 && gy % 4 === 0;
        const r = (isMajor ? 1.4 : 0.85) * (0.45 + 0.55 * wv.k);
        (isMajor ? major : minor).rect(px - r, py - r, r * 2, r * 2);
      }
    }
    ctx.fillStyle = 'rgba(245,242,239,0.14)';
    ctx.fill(minor);
    ctx.fillStyle = 'rgba(245,242,239,0.3)';
    ctx.fill(major);

    // Tile seams fade in when zoomed out, revealing the infinite repetition.
    if (z < 0.66) {
      const alpha = clamp((0.66 - z) / 0.22, 0, 1);
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 7]);
      ctx.strokeStyle = `rgba(255,107,139,${(alpha * 0.32).toFixed(3)})`;
      const steps = 56;
      const i0 = Math.ceil((cx - fx + TILE_W / 2) / TILE_W);
      const i1 = Math.floor((cx + fx + TILE_W / 2) / TILE_W);
      const j0 = Math.ceil((cy - fy + TILE_H / 2) / TILE_H);
      const j1 = Math.floor((cy + fy + TILE_H / 2) / TILE_H);

      const line = (x0: number, y0: number, x1: number, y1: number) => {
        ctx.beginPath();
        let pen = false;
        for (let t = 0; t <= steps; t++) {
          const wx = x0 + ((x1 - x0) * t) / steps;
          const wy = y0 + ((y1 - y0) * t) / steps;
          warp((wx - cx) * z, (wy - cy) * z, lens, wv);
          if (wv.phi > lens.phiCull) {
            pen = false;
            continue;
          }
          const px = W2 + wv.x * wv.k;
          const py = H2 + wv.y * wv.k;
          if (pen) ctx.lineTo(px, py);
          else ctx.moveTo(px, py);
          pen = true;
        }
        ctx.stroke();
      };
      for (let i = i0; i <= i1; i++) {
        const wx = -TILE_W / 2 + i * TILE_W;
        line(wx, cy - fy, wx, cy + fy);
      }
      for (let j = j0; j <= j1; j++) {
        const wy = -TILE_H / 2 + j * TILE_H;
        line(cx - fx, wy, cx + fx, wy);
      }
      ctx.setLineDash([]);

      ctx.font = '500 10px "IBM Plex Mono", ui-monospace, monospace';
      ctx.fillStyle = `rgba(245,242,239,${(alpha * 0.55).toFixed(3)})`;
      for (let i = i0; i <= i1; i++) {
        for (let j = j0; j <= j1; j++) {
          warp((-TILE_W / 2 + i * TILE_W - cx) * z, (-TILE_H / 2 + j * TILE_H - cy) * z, lens, wv);
          if (wv.phi > lens.phiCull) continue;
          const px = W2 + wv.x * wv.k;
          const py = H2 + wv.y * wv.k;
          ctx.fillRect(px - 4, py - 0.5, 8, 1);
          ctx.fillRect(px - 0.5, py - 4, 1, 8);
          ctx.fillText(`TILE ${i},${j}`, px + 7, py + 14);
        }
      }
    }
  }

  private drawMini() {
    const ctx = this.miniCtx;
    const base = this.miniBase;
    if (!ctx || !base) return;
    const W = this.miniW;
    const H = this.miniH;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, base.width, base.height);
    ctx.drawImage(base, 0, 0);
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    const sx = W / TILE_W;
    const sy = H / TILE_H;
    const rw = Math.min(TILE_W, this.vw / this.cam.z) * sx;
    const rh = Math.min(TILE_H, this.vh / this.cam.z) * sy;
    const cxT = mod(this.cam.x + TILE_W / 2, TILE_W) * sx;
    const cyT = mod(this.cam.y + TILE_H / 2, TILE_H) * sy;
    ctx.fillStyle = 'rgba(255,107,139,0.16)';
    ctx.strokeStyle = 'rgba(255,107,139,0.95)';
    ctx.lineWidth = 1;
    for (const ox of [-W, 0, W]) {
      for (const oy of [-H, 0, H]) {
        const x = cxT - rw / 2 + ox;
        const y = cyT - rh / 2 + oy;
        if (x + rw < 0 || y + rh < 0 || x > W || y > H) continue;
        ctx.fillRect(x, y, rw, rh);
        ctx.strokeRect(x + 0.5, y + 0.5, Math.max(0, rw - 1), Math.max(0, rh - 1));
      }
    }
    ctx.fillStyle = '#FBBF24';
    ctx.beginPath();
    ctx.arc(cxT, cyT, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  private updateHud() {
    const { zoom, coords, tile } = this.o.hud;
    const z = `${Math.round(this.cam.z * 100)}%`;
    const c = `X ${fmt(this.cam.x)}  ·  Y ${fmt(this.cam.y)}`;
    const t = `TILE ${Math.round(this.cam.x / TILE_W)}, ${Math.round(this.cam.y / TILE_H)}`;
    if (zoom && z !== this.hudCache.zoom) {
      zoom.textContent = z;
      this.hudCache.zoom = z;
    }
    if (coords && c !== this.hudCache.coords) {
      coords.textContent = c;
      this.hudCache.coords = c;
    }
    if (tile && t !== this.hudCache.tile) {
      tile.textContent = t;
      this.hudCache.tile = t;
    }
  }

  /* ================================================================ */
  /* Input                                                            */
  /* ================================================================ */

  private prevent = (e: Event) => e.preventDefault();

  private onContextMenu = (e: Event) => {
    if ((e as PointerEvent).pointerType === 'touch' || this.drag?.touch) e.preventDefault();
  };

  private onPointerDown = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    window.clearTimeout(this.introTimer);
    this.flight = null;
    this.vel.x = 0;
    this.vel.y = 0;
    this.zTarget = this.cam.z;
    this.anchor = null;

    if (this.pointers.size === 1) {
      this.drag = {
        id: e.pointerId,
        sx: e.clientX,
        sy: e.clientY,
        lx: e.clientX,
        ly: e.clientY,
        lt: performance.now(),
        moved: false,
        touch: e.pointerType !== 'mouse',
        target: e.target,
      };
    } else if (this.pointers.size === 2) {
      const [a, b] = [...this.pointers.values()];
      this.pinch = { dist: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
      if (this.drag) this.drag.moved = true;
      try {
        this.o.stage.setPointerCapture(e.pointerId);
      } catch {
        /* pointer already released */
      }
      this.interact();
    }
    this.markDirty();
  };

  private onPointerMove = (e: PointerEvent) => {
    const p = this.pointers.get(e.pointerId);
    if (!p) return;
    p.x = e.clientX;
    p.y = e.clientY;

    if (this.pinch && this.pointers.size >= 2) {
      const [a, b] = [...this.pointers.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const prev = this.pinch;
      const fa = this.toFlat(prev.mx, prev.my);
      const wx = this.cam.x + fa.x / this.cam.z;
      const wy = this.cam.y + fa.y / this.cam.z;
      const nz = clamp(this.cam.z * (dist / Math.max(1, prev.dist)), this.zMin, this.zMax);
      const fb = this.toFlat(mx, my);
      this.cam.z = nz;
      this.zTarget = nz;
      this.cam.x = wx - fb.x / nz;
      this.cam.y = wy - fb.y / nz;
      this.pinch = { dist, mx, my };
      this.markDirty();
      return;
    }

    const d = this.drag;
    if (!d || d.id !== e.pointerId) return;
    const now = performance.now();
    if (!d.moved) {
      if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < (d.touch ? 9 : 4)) return;
      d.moved = true;
      try {
        this.o.stage.setPointerCapture(e.pointerId);
      } catch {
        /* pointer already released */
      }
      this.o.stage.classList.add('is-grabbing');
      this.interact();
    }

    const a = this.toFlat(d.lx, d.ly);
    const b = this.toFlat(e.clientX, e.clientY);
    const dwx = -(b.x - a.x) / this.cam.z;
    const dwy = -(b.y - a.y) / this.cam.z;
    this.cam.x += dwx;
    this.cam.y += dwy;
    const dt = Math.max(1, now - d.lt);
    this.vel.x = this.vel.x * 0.2 + (dwx / dt) * 0.8;
    this.vel.y = this.vel.y * 0.2 + (dwy / dt) * 0.8;
    d.lx = e.clientX;
    d.ly = e.clientY;
    d.lt = now;
    this.markDirty();
  };

  private onPointerUp = (e: PointerEvent) => {
    if (!this.pointers.delete(e.pointerId)) return;

    if (this.pinch) {
      if (this.pointers.size < 2) {
        this.pinch = null;
        this.vel.x = 0;
        this.vel.y = 0;
        const rest = [...this.pointers.entries()][0];
        this.drag = rest
          ? {
              id: rest[0],
              sx: rest[1].x,
              sy: rest[1].y,
              lx: rest[1].x,
              ly: rest[1].y,
              lt: performance.now(),
              moved: true,
              touch: true,
              target: null,
            }
          : null;
        if (!rest) this.o.stage.classList.remove('is-grabbing');
      }
      this.markDirty();
      return;
    }

    const d = this.drag;
    if (!d || d.id !== e.pointerId) return;
    this.drag = null;
    this.o.stage.classList.remove('is-grabbing');

    if (!d.moved) {
      this.vel.x = 0;
      this.vel.y = 0;
      this.handleTap(d.target, e.clientX, e.clientY);
    } else if (this.reduced || performance.now() - d.lt > 90) {
      this.vel.x = 0;
      this.vel.y = 0;
    } else {
      const sp = Math.hypot(this.vel.x, this.vel.y) * this.cam.z;
      if (sp > MAX_SPEED) {
        this.vel.x *= MAX_SPEED / sp;
        this.vel.y *= MAX_SPEED / sp;
      }
    }
    this.markDirty();
  };

  private handleTap(target: EventTarget | null, x: number, y: number) {
    const el = target instanceof Element ? (target.closest('.cv-card') as HTMLElement | null) : null;
    if (el && this.o.layer.contains(el)) {
      const ci = Number(el.dataset.card);
      if (ci === this.focusIndex) return;
      this.focusCard(ci, this.copyPos(ci, Number(el.dataset.sx), Number(el.dataset.sy)));
      return;
    }
    const now = performance.now();
    if (now - this.lastTap.t < 320 && Math.hypot(x - this.lastTap.x, y - this.lastTap.y) < 24) {
      this.lastTap.t = 0;
      this.interact();
      this.zoomAt(x - this.vw / 2, y - this.vh / 2, 1.8);
      return;
    }
    this.lastTap = { t: now, x, y };
    if (this.focusIndex >= 0) this.unfocus(true);
  }

  private onWheel = (e: WheelEvent) => {
    e.preventDefault();
    let dx = e.deltaX;
    let dy = e.deltaY;
    if (e.deltaMode === 1) {
      dx *= 16;
      dy *= 16;
    } else if (e.deltaMode === 2) {
      dx *= this.vh;
      dy *= this.vh;
    }
    const now = performance.now();
    const pinchGesture = e.ctrlKey || e.metaKey;
    let zoom = pinchGesture || e.deltaMode !== 0;
    if (!zoom) {
      // Trackpads send fractional / two-axis / small deltas: treat the whole stream as a pan.
      const trackpadLike =
        Math.abs(e.deltaX) > 0.01 || !Number.isInteger(e.deltaY) || Math.abs(e.deltaY) < 40;
      if (trackpadLike) this.trackpadUntil = now + 280;
      zoom = now >= this.trackpadUntil;
    }
    this.interact();
    if (zoom) {
      this.zoomAt(e.clientX - this.vw / 2, e.clientY - this.vh / 2, Math.exp(-dy * (pinchGesture ? 0.011 : 0.0016)));
      return;
    }
    this.flight = null;
    this.vel.x = 0;
    this.vel.y = 0;
    this.anchor = null;
    this.zTarget = this.cam.z;
    this.cam.x += dx / this.cam.z;
    this.cam.y += dy / this.cam.z;
    this.markDirty();
  };

  // Safari trackpad pinch (non-standard GestureEvent).
  private onGestureStart = (e: Event) => {
    e.preventDefault();
    this.gestureScale = 1;
  };

  private onGestureChange = (e: Event) => {
    e.preventDefault();
    const g = e as Event & { scale: number; clientX: number; clientY: number };
    const factor = g.scale / (this.gestureScale || 1);
    this.gestureScale = g.scale;
    this.interact();
    this.zoomAt(g.clientX - this.vw / 2, g.clientY - this.vh / 2, factor);
  };
}
