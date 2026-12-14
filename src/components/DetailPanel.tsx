import React from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Compass, Shuffle, X } from 'lucide-react';
import {
  CARDS,
  CARD_BY_ID,
  CONTROL_KEYS,
  PALETTE_SWATCHES,
  READING_ORDER,
  SERIES_MODULES,
  type PlacedCard,
} from '../data/canvasCards';
import { useReducedMotion } from '../hooks/useReducedMotion';

interface DetailPanelProps {
  card: PlacedCard;
  onClose: () => void;
  onNavigate: (id: string) => void;
  onExplore: () => void;
}

const neighbour = (id: string, dir: 1 | -1) => {
  const i = READING_ORDER.indexOf(id);
  const n = READING_ORDER.length;
  return CARD_BY_ID.get(READING_ORDER[(i + dir + n) % n])!;
};

export const DetailPanel: React.FC<DetailPanelProps> = ({ card, onClose, onNavigate, onExplore }) => {
  const reduced = useReducedMotion();
  const prev = neighbour(card.id, -1);
  const next = neighbour(card.id, 1);
  const position = READING_ORDER.indexOf(card.id) + 1;

  const kicker =
    card.type === 'art' ? `${card.kicker} · ${card.year}` : card.kicker;

  return (
    <motion.aside
      key={card.id}
      role="dialog"
      aria-modal="false"
      aria-labelledby="cv-detail-title"
      initial={reduced ? false : { opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduced ? undefined : { opacity: 0, y: 12 }}
      transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
      className="cv-panel fixed inset-x-2 bottom-2 z-40 flex max-h-[calc(50svh-12px)] flex-col overflow-hidden rounded-2xl border border-white/12 bg-[#0D0A0C]/95 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.95)] backdrop-blur-2xl backdrop-saturate-150 min-[900px]:inset-x-auto min-[900px]:bottom-4 min-[900px]:right-4 min-[900px]:top-[72px] min-[900px]:max-h-none min-[900px]:w-[min(440px,38vw)]"
    >
      <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-5 py-3.5">
        <span className="font-tech truncate text-[10px] uppercase tracking-[0.2em] text-[#FF6B8B]">{kicker}</span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close and zoom back out"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-white/80 transition-colors hover:border-[#FF6B8B]/60 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="cv-scroll min-h-0 flex-1 overflow-y-auto px-5 pb-5 pt-4">
        <h2 id="cv-detail-title" className="font-display text-[clamp(1.6rem,3.2vw,2.35rem)] leading-[1.02] text-[#F7F4F1]">
          {card.title}
        </h2>
        <div className="mt-4 h-px w-full bg-gradient-to-r from-[#FF6B8B] via-[#FBBF24] to-transparent" />

        <div className="mt-4 space-y-3">
          {card.detail.map((p, i) => (
            <p key={i} className="text-[14px] leading-relaxed text-white/72">
              {p}
            </p>
          ))}
        </div>

        {card.type === 'hero' && (
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-2 rounded-full bg-[#F5F2EF] px-4 py-2 font-tech text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#0D0A0B] transition-transform hover:scale-[1.03]"
            >
              <Compass className="h-3.5 w-3.5 text-[#FF6B8B]" /> Start exploring
            </button>
            <button
              type="button"
              onClick={onExplore}
              className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 font-tech text-[10.5px] uppercase tracking-[0.14em] text-white/80 transition-colors hover:border-[#FBBF24]/60 hover:text-white"
            >
              <Shuffle className="h-3.5 w-3.5 text-[#FBBF24]" /> Random card
            </button>
          </div>
        )}

        {card.type === 'art' && card.palette && (
          <div className="mt-5">
            <div className="font-tech text-[9.5px] uppercase tracking-[0.18em] text-white/40">Palette</div>
            <div className="mt-2 flex gap-2">
              {card.palette.map((hex) => (
                <div key={hex} className="flex-1">
                  <div className="h-8 rounded-md border border-white/10" style={{ background: hex }} />
                  <div className="font-tech mt-1 text-[9px] text-white/50">{hex}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {card.type === 'series' && (
          <ol className="mt-5 space-y-1.5">
            {SERIES_MODULES.map((m) => (
              <li
                key={m.num}
                className={`flex items-center gap-3 rounded-lg border px-3 py-2 text-[13px] ${
                  m.num === '06' ? 'border-[#FF6B8B]/45 bg-[#FF6B8B]/10 text-white' : 'border-white/[0.07] text-white/70'
                }`}
              >
                <span className="font-tech text-[10px] text-[#FBBF24]">{m.num}</span>
                {m.name}
              </li>
            ))}
          </ol>
        )}

        {card.type === 'palette' && (
          <div className="mt-5 grid grid-cols-3 gap-2">
            {PALETTE_SWATCHES.map((s) => (
              <div key={s.hex}>
                <div className="h-12 rounded-lg border border-white/10" style={{ background: s.hex }} />
                <div className="font-tech mt-1 text-[9.5px] uppercase text-white/55">
                  {s.name} · {s.hex}
                </div>
              </div>
            ))}
          </div>
        )}

        {card.type === 'controls' && (
          <ul className="mt-5 space-y-2">
            {CONTROL_KEYS.map(([k, v]) => (
              <li key={k} className="flex items-center justify-between gap-3 border-b border-white/[0.06] pb-2 text-[13px] text-white/70">
                <span className="font-tech rounded border border-white/12 bg-white/[0.04] px-2 py-0.5 text-[10.5px] text-white/85">
                  {k}
                </span>
                {v}
              </li>
            ))}
          </ul>
        )}

        <dl className="mt-6 grid grid-cols-3 gap-3 border-t border-white/[0.08] pt-4">
          {[
            ['Card', `${String(position).padStart(2, '0')} / ${CARDS.length}`],
            ['Kind', card.type],
            ['Origin', `${Math.round(card.x)}, ${Math.round(card.y)}`],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="font-tech text-[9px] uppercase tracking-[0.18em] text-white/40">{k}</dt>
              <dd className="font-tech mt-1 text-[11px] capitalize text-white/85">{v}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="grid grid-cols-2 border-t border-white/[0.07]">
        <button
          type="button"
          onClick={() => onNavigate(prev.id)}
          className="group flex min-w-0 items-center gap-2 px-4 py-3 text-left transition-colors hover:bg-white/[0.04]"
        >
          <ArrowLeft className="h-4 w-4 shrink-0 text-white/50 transition-transform group-hover:-translate-x-0.5" />
          <span className="min-w-0">
            <span className="font-tech block text-[9px] uppercase tracking-[0.18em] text-white/40">Previous</span>
            <span className="block truncate text-[12.5px] text-white/80">{prev.title}</span>
          </span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate(next.id)}
          className="group flex min-w-0 items-center justify-end gap-2 border-l border-white/[0.07] px-4 py-3 text-right transition-colors hover:bg-white/[0.04]"
        >
          <span className="min-w-0">
            <span className="font-tech block text-[9px] uppercase tracking-[0.18em] text-white/40">Next</span>
            <span className="block truncate text-[12.5px] text-white/80">{next.title}</span>
          </span>
          <ArrowRight className="h-4 w-4 shrink-0 text-white/50 transition-transform group-hover:translate-x-0.5" />
        </button>
      </div>
    </motion.aside>
  );
};
