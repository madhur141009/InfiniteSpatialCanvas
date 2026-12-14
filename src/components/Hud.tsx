import React, { useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Crosshair,
  Hand,
  Home,
  LayoutGrid,
  Minus,
  MousePointerClick,
  Orbit,
  Plus,
  Shuffle,
  ZoomIn,
} from 'lucide-react';
import { TILE_H, TILE_W } from '../data/canvasCards';

interface HudProps {
  focused: boolean;
  lens: number;
  hint: boolean;
  onLens: (v: number) => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onHome: () => void;
  onExplore: () => void;
  onIndex: () => void;
  onMiniScrub: (tx: number, ty: number, fly: boolean) => void;
  zoomRef: React.RefObject<HTMLSpanElement | null>;
  coordsRef: React.RefObject<HTMLSpanElement | null>;
  tileRef: React.RefObject<HTMLSpanElement | null>;
  miniRef: React.RefObject<HTMLCanvasElement | null>;
}

export const Hud: React.FC<HudProps> = ({
  focused,
  lens,
  hint,
  onLens,
  onZoomIn,
  onZoomOut,
  onHome,
  onExplore,
  onIndex,
  onMiniScrub,
  zoomRef,
  coordsRef,
  tileRef,
  miniRef,
}) => {
  const scrub = useRef<{ moved: boolean; x: number; y: number } | null>(null);

  const toTile = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return {
      tx: ((e.clientX - r.left) / Math.max(1, r.width)) * TILE_W - TILE_W / 2,
      ty: ((e.clientY - r.top) / Math.max(1, r.height)) * TILE_H - TILE_H / 2,
    };
  };

  const nextLens = lens < 0.5 ? 1 : lens < 1.5 ? 2 : 0;

  return (
    <>
      {/* First-visit hint */}
      <div className="pointer-events-none fixed inset-x-0 bottom-[70px] z-30 flex justify-center px-4">
        <AnimatePresence>
          {hint && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              transition={{ duration: 0.35, delay: 0.2 }}
              className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 rounded-full border border-white/10 bg-[#0D0A0C]/80 px-4 py-2 font-tech text-[10px] uppercase tracking-[0.16em] text-white/70 backdrop-blur-xl"
            >
              <span className="flex items-center gap-1.5">
                <Hand className="h-3.5 w-3.5 text-[#FBBF24]" /> Drag anywhere
              </span>
              <span className="flex items-center gap-1.5">
                <ZoomIn className="h-3.5 w-3.5 text-[#4FD1FF]" /> Scroll / pinch
              </span>
              <span className="flex items-center gap-1.5">
                <MousePointerClick className="h-3.5 w-3.5 text-[#FF6B8B]" /> Click a card
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Toolbar */}
      <div role="toolbar" aria-label="Canvas controls" className={`cv-toolbar ${focused ? 'is-shifted' : ''}`}>
        <button type="button" className="cv-tool" onClick={onZoomOut} aria-label="Zoom out" title="Zoom out (−)">
          <Minus className="h-4 w-4" />
        </button>
        <span ref={zoomRef} className="cv-zoom" aria-label="Zoom level">
          90%
        </span>
        <button type="button" className="cv-tool" onClick={onZoomIn} aria-label="Zoom in" title="Zoom in (+)">
          <Plus className="h-4 w-4" />
        </button>
        <span className="cv-sep" aria-hidden="true" />
        <button type="button" className="cv-tool" onClick={onHome} aria-label="Fly home to the origin" title="Home (0)">
          <Home className="h-4 w-4 text-[#FBBF24]" />
          <span className="hidden sm:inline">Home</span>
        </button>
        <button type="button" className="cv-tool" onClick={onExplore} aria-label="Fly to a random card" title="Explore (E)">
          <Shuffle className="h-4 w-4 text-[#FF6B8B]" />
          <span className="hidden sm:inline">Explore</span>
        </button>
        <span className="cv-sep" aria-hidden="true" />
        <label className="hidden items-center gap-2 px-2 md:flex" title="Lens curvature (L)">
          <Orbit className="h-4 w-4 text-[#4FD1FF]" />
          <span className="font-tech text-[10px] uppercase tracking-[0.12em] text-white/60">Lens</span>
          <input
            type="range"
            min={0}
            max={2}
            step={0.05}
            value={lens}
            onChange={(e) => onLens(Number(e.target.value))}
            className="cv-range w-[86px]"
            aria-label="Lens curvature"
          />
          <span className="font-tech w-7 text-[10px] tabular-nums text-white/75">{lens.toFixed(1)}</span>
        </label>
        <button
          type="button"
          className="cv-tool md:hidden"
          onClick={() => onLens(nextLens)}
          aria-label={`Lens curvature ${lens.toFixed(1)}. Activate for ${nextLens}.`}
        >
          <Orbit className="h-4 w-4 text-[#4FD1FF]" />
          <span className="tabular-nums">{lens.toFixed(0)}×</span>
        </button>
        <span className="cv-sep" aria-hidden="true" />
        <button type="button" className="cv-tool" onClick={onIndex} aria-label="Open card index" title="Index (I)">
          <LayoutGrid className="h-4 w-4" />
          <span className="hidden sm:inline">Index</span>
        </button>
      </div>

      {/* Live world coordinates */}
      <div className={`cv-coords hidden xl:flex ${focused ? 'is-hidden' : ''}`} aria-hidden="true">
        <Crosshair className="h-3.5 w-3.5 text-[#FF6B8B]" />
        <span ref={coordsRef} className="tabular-nums text-white/80">
          X +0 · Y +0
        </span>
        <span className="h-3 w-px bg-white/15" />
        <span ref={tileRef} className="tabular-nums text-white/50">
          TILE 0, 0
        </span>
      </div>

      {/* Minimap — one tile, wrapped viewport */}
      <div className={`cv-minimap hidden xl:block ${focused ? 'is-hidden' : ''}`}>
        <div className="flex items-center justify-between font-tech text-[9px] uppercase tracking-[0.18em] text-white/45">
          <span>Map · one tile</span>
          <span className="text-[#FBBF24]">∞ wrap</span>
        </div>
        <canvas
          ref={miniRef}
          className="mt-2 block w-[176px] cursor-crosshair rounded-md"
          style={{ touchAction: 'none' }}
          aria-label="Minimap. Click or drag to move the camera."
          role="img"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            scrub.current = { moved: false, x: e.clientX, y: e.clientY };
          }}
          onPointerMove={(e) => {
            const s = scrub.current;
            if (!s) return;
            if (!s.moved && Math.hypot(e.clientX - s.x, e.clientY - s.y) < 3) return;
            s.moved = true;
            const t = toTile(e);
            onMiniScrub(t.tx, t.ty, false);
          }}
          onPointerUp={(e) => {
            const s = scrub.current;
            scrub.current = null;
            if (s && !s.moved) {
              const t = toTile(e);
              onMiniScrub(t.tx, t.ty, true);
            }
          }}
          onPointerCancel={() => {
            scrub.current = null;
          }}
        />
      </div>
    </>
  );
};
