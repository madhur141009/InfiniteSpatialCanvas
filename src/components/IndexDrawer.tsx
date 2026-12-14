import React, { useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { LayoutGrid, X } from 'lucide-react';
import { CARDS, CARD_BY_ID, INDEX_GROUPS, type PlacedCard } from '../data/canvasCards';
import { useReducedMotion } from '../hooks/useReducedMotion';

interface IndexDrawerProps {
  focusedId: string | null;
  onSelect: (id: string) => void;
  onClose: () => void;
}

const dotColor = (c: PlacedCard) =>
  c.type === 'art'
    ? c.palette?.[1]
    : c.type === 'note'
      ? c.color
      : c.type === 'info'
        ? '#4FD1FF'
        : c.type === 'hero'
          ? '#F5F2EF'
          : '#FBBF24';

/**
 * Accessible table of contents for the board. The canvas copies are
 * aria-hidden, so this list is how keyboard and screen-reader users reach
 * every card — selecting one flies the camera to it.
 */
export const IndexDrawer: React.FC<IndexDrawerProps> = ({ focusedId, onSelect, onClose }) => {
  const reduced = useReducedMotion();
  const firstRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    firstRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <>
      <motion.div
        className="fixed inset-0 z-[55] bg-[#070506]/45"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: reduced ? 0.01 : 0.25 }}
        onClick={onClose}
        aria-hidden="true"
      />
      <motion.nav
        aria-label="Card index"
        initial={reduced ? false : { opacity: 0, x: -24 }}
        animate={{ opacity: 1, x: 0 }}
        exit={reduced ? undefined : { opacity: 0, x: -20 }}
        transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
        className="fixed bottom-3 left-3 top-[68px] z-[60] flex w-[min(360px,calc(100vw-24px))] flex-col overflow-hidden rounded-2xl border border-white/12 bg-[#0D0A0C]/95 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.95)] backdrop-blur-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/[0.07] px-4 py-3">
          <div className="flex items-center gap-2">
            <LayoutGrid className="h-4 w-4 text-[#FF6B8B]" />
            <span className="font-tech text-[10.5px] uppercase tracking-[0.2em] text-white/85">Card index</span>
            <span className="font-tech text-[10px] text-white/40">{CARDS.length}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close card index"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 text-white/75 transition-colors hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="cv-scroll min-h-0 flex-1 overflow-y-auto px-2 pb-3">
          {INDEX_GROUPS.map((group, gi) => (
            <section key={group.label} className="pt-3">
              <h3 className="font-tech px-2 pb-1.5 text-[9px] uppercase tracking-[0.2em] text-white/40">
                {group.label}
              </h3>
              <ul>
                {group.ids.map((id, i) => {
                  const c = CARD_BY_ID.get(id)!;
                  const active = focusedId === id;
                  return (
                    <li key={id}>
                      <button
                        ref={gi === 0 && i === 0 ? firstRef : undefined}
                        type="button"
                        onClick={() => onSelect(id)}
                        aria-current={active ? 'true' : undefined}
                        className={`flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-white/[0.05] ${
                          active ? 'bg-white/[0.07]' : ''
                        }`}
                      >
                        <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: dotColor(c) }} />
                        <span className="min-w-0 flex-1 truncate text-[13px] text-white/85">{c.title}</span>
                        <span className="font-tech shrink-0 text-[9px] uppercase tracking-[0.12em] text-white/35">
                          {c.type}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </motion.nav>
    </>
  );
};
