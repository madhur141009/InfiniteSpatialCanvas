import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { CARDS, CARD_BY_ID } from '../data/canvasCards';
import { LENS_DEFAULT } from '../lib/lens';
import { SpatialEngine } from '../lib/spatialEngine';
import { coverUrls, paintCover } from '../lib/coverArt';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { CardPool } from './CardPool';
import { DetailPanel } from './DetailPanel';
import { IndexDrawer } from './IndexDrawer';
import { Hud } from './Hud';
import { StudioHeader } from './StudioHeader';

declare global {
  interface Window {
    /** Automation / debugging handle for the canvas engine. */
    __spatial?: SpatialEngine;
  }
}

export const SpatialCanvas: React.FC = () => {
  const reduced = useReducedMotion();
  const stageRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const bgRef = useRef<HTMLCanvasElement>(null);
  const miniRef = useRef<HTMLCanvasElement>(null);
  const zoomRef = useRef<HTMLSpanElement>(null);
  const coordsRef = useRef<HTMLSpanElement>(null);
  const tileRef = useRef<HTMLSpanElement>(null);
  const engineRef = useRef<SpatialEngine | null>(null);

  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [indexOpen, setIndexOpen] = useState(false);
  const [lens, setLens] = useState(LENS_DEFAULT);
  const [hint, setHint] = useState(true);

  const focusedRef = useRef(focusedId);
  focusedRef.current = focusedId;
  const indexOpenRef = useRef(indexOpen);
  indexOpenRef.current = indexOpen;

  /* ---------------- engine lifecycle ---------------- */
  useEffect(() => {
    const stage = stageRef.current;
    const layer = layerRef.current;
    const bg = bgRef.current;
    if (!stage || !layer || !bg) return;

    const engine = new SpatialEngine({
      stage,
      layer,
      bg,
      mini: miniRef.current,
      hud: { zoom: zoomRef.current, coords: coordsRef.current, tile: tileRef.current },
      reduced: false,
      lens: LENS_DEFAULT,
      callbacks: {
        onFlightStart: () => setFocusedId(null),
        onFocusArrive: (ci) => setFocusedId(CARDS[ci].id),
        onInteract: () => {
          setFocusedId(null);
          setHint(false);
        },
      },
    });
    engineRef.current = engine;
    window.__spatial = engine;
    engine.startIntro();

    return () => {
      engine.destroy();
      engineRef.current = null;
      if (window.__spatial === engine) delete window.__spatial;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.setReduced(reduced);
  }, [reduced]);

  useEffect(() => {
    engineRef.current?.setLens(lens);
  }, [lens]);

  useEffect(() => {
    if (!hint) return;
    const t = window.setTimeout(() => setHint(false), 9000);
    return () => window.clearTimeout(t);
  }, [hint]);

  /* ---------------- progressive cover art ---------------- */
  useEffect(() => {
    let cancelled = false;
    const created: string[] = [];
    // Paint plates nearest the origin first so the intro view fills in quickly.
    const queue = CARDS.filter((c) => c.type === 'art').sort(
      (a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y)
    );
    const idle = (cb: () => void) =>
      typeof window.requestIdleCallback === 'function'
        ? window.requestIdleCallback(cb, { timeout: 160 })
        : window.setTimeout(cb, 24);

    const apply = (id: string, url: string) => {
      document.querySelectorAll<HTMLImageElement>(`img[data-cover="${id}"]`).forEach((img) => {
        if (img.src !== url) img.src = url;
      });
    };

    const next = () => {
      if (cancelled) return;
      const c = queue.shift();
      if (!c || !c.pattern || !c.palette) return;
      const cached = coverUrls.get(c.id);
      if (cached) {
        apply(c.id, cached);
        idle(next);
        return;
      }
      const canvas = paintCover(c.id, c.pattern, c.palette, 600, Math.round((c.h - 74) * 2));
      canvas.toBlob(
        (blob) => {
          if (cancelled || !blob) return;
          const url = URL.createObjectURL(blob);
          created.push(url);
          coverUrls.set(c.id, url);
          apply(c.id, url);
          idle(next);
        },
        'image/jpeg',
        0.86
      );
    };
    idle(next);

    return () => {
      cancelled = true;
      created.forEach((url) => {
        URL.revokeObjectURL(url);
        for (const [id, u] of coverUrls) if (u === url) coverUrls.delete(id);
      });
    };
  }, []);

  /* ---------------- keyboard ---------------- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const eng = engineRef.current;
      if (!eng) return;
      if (e.key === 'Escape') {
        if (indexOpenRef.current) setIndexOpen(false);
        else if (focusedRef.current) {
          eng.unfocus(true);
          setFocusedId(null);
        }
        return;
      }
      const t = e.target as HTMLElement | null;
      const typing = !!t?.closest('input:not([type="range"]), textarea, select, [contenteditable="true"]');
      if (typing || e.metaKey || e.ctrlKey || e.altKey || indexOpenRef.current) return;
      const onRange = t instanceof HTMLInputElement && t.type === 'range';

      switch (e.key) {
        case 'ArrowLeft':
        case 'a':
        case 'A':
          if (onRange) return;
          eng.nudge(-1, 0);
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          if (onRange) return;
          eng.nudge(1, 0);
          break;
        case 'ArrowUp':
        case 'w':
        case 'W':
          if (onRange) return;
          eng.nudge(0, -1);
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          if (onRange) return;
          eng.nudge(0, 1);
          break;
        case '+':
        case '=':
          eng.zoomStep(1);
          break;
        case '-':
        case '_':
          eng.zoomStep(-1);
          break;
        case '0':
          eng.home();
          break;
        case 'e':
        case 'E':
          eng.explore();
          break;
        case 'i':
        case 'I':
          setIndexOpen(true);
          break;
        case 'l':
        case 'L':
          setLens((v) => (v > 0.05 ? 0 : LENS_DEFAULT));
          break;
        default:
          return;
      }
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  /* ---------------- actions ---------------- */
  const closeFocus = useCallback(() => {
    engineRef.current?.unfocus(true);
    setFocusedId(null);
  }, []);
  const navigate = useCallback((id: string) => engineRef.current?.focusById(id), []);
  const selectFromIndex = useCallback((id: string) => {
    setIndexOpen(false);
    engineRef.current?.focusById(id);
  }, []);
  const home = useCallback(() => {
    setIndexOpen(false);
    engineRef.current?.home();
  }, []);
  const explore = useCallback(() => {
    setIndexOpen(false);
    engineRef.current?.explore();
  }, []);
  const toggleIndex = useCallback(() => setIndexOpen((o) => !o), []);
  const zoomIn = useCallback(() => engineRef.current?.zoomStep(1), []);
  const zoomOut = useCallback(() => engineRef.current?.zoomStep(-1), []);
  const miniScrub = useCallback(
    (tx: number, ty: number, fly: boolean) => engineRef.current?.scrubTo(tx, ty, fly),
    []
  );

  const focusedCard = focusedId ? (CARD_BY_ID.get(focusedId) ?? null) : null;

  return (
    <>
      <StudioHeader onHome={home} onIndex={toggleIndex} onExplore={explore} />

      <div
        ref={stageRef}
        className="cv-stage"
        role="application"
        aria-roledescription="infinite canvas"
        aria-label="Infinite canvas. Drag or use arrow keys to pan, scroll or plus and minus to zoom, press I for the card index."
        tabIndex={0}
      >
        <canvas ref={bgRef} className="cv-bg" aria-hidden="true" />
        <div ref={layerRef} className="cv-layer">
          <CardPool />
        </div>
        <div className="cv-vignette" aria-hidden="true" />
      </div>

      <Hud
        focused={!!focusedCard}
        lens={lens}
        hint={hint}
        onLens={setLens}
        onZoomIn={zoomIn}
        onZoomOut={zoomOut}
        onHome={home}
        onExplore={explore}
        onIndex={toggleIndex}
        onMiniScrub={miniScrub}
        zoomRef={zoomRef}
        coordsRef={coordsRef}
        tileRef={tileRef}
        miniRef={miniRef}
      />

      <AnimatePresence>
        {focusedCard && (
          <DetailPanel
            key={focusedCard.id}
            card={focusedCard}
            onClose={closeFocus}
            onNavigate={navigate}
            onExplore={explore}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {indexOpen && <IndexDrawer focusedId={focusedId} onSelect={selectFromIndex} onClose={() => setIndexOpen(false)} />}
      </AnimatePresence>

      <p className="sr-only" aria-live="polite">
        {focusedCard ? `Focused card: ${focusedCard.title}` : ''}
      </p>
    </>
  );
};
