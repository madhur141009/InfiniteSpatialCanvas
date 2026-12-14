import React from 'react';
import { Home, LayoutGrid, Shuffle } from 'lucide-react';
import { CARDS } from '../data/canvasCards';

interface StudioHeaderProps {
  onHome: () => void;
  onIndex: () => void;
  onExplore: () => void;
}

/** Frosted bar — the board blurs beneath it, so cards never collide with the nav. */
export const StudioHeader: React.FC<StudioHeaderProps> = ({ onHome, onIndex, onExplore }) => (
  <header className="fixed inset-x-0 top-0 z-50">
    <div className="h-[2px] w-full bg-gradient-to-r from-[#4FD1FF] via-[#FF6B8B] to-[#FBBF24] opacity-80" />
    <div className="w-full border-b border-white/[0.08] bg-[#0B080A]/72 shadow-[0_16px_40px_-24px_rgba(0,0,0,0.95)] backdrop-blur-2xl backdrop-saturate-150">
      <div className="mx-auto flex h-14 max-w-[1600px] items-center justify-between gap-3 px-3 sm:px-6">
        <button
          type="button"
          onClick={onHome}
          className="flex shrink-0 items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 transition-colors hover:border-white/25"
        >
          <span className="relative flex h-2 w-2">
            <span className="cv-ping absolute inline-flex h-full w-full rounded-full bg-[#FF6B8B]" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-[#FF6B8B]" />
          </span>
          <span className="font-tech whitespace-nowrap text-[10px] uppercase tracking-[0.18em] text-[#F5F2EF] sm:text-[11px]">
            STUDY 06
            <span className="hidden text-white/40 sm:inline"> // </span>
            <span className="hidden text-white/60 sm:inline">SPATIAL CANVAS</span>
          </span>
        </button>

        <p className="font-tech hidden text-[10.5px] uppercase tracking-[0.18em] text-white/50 lg:block">
          Drag · Scroll to zoom · Click a card to fly in
        </p>

        <nav aria-label="Canvas navigation" className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onExplore}
            className="hidden items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 font-tech text-[10px] uppercase tracking-[0.14em] text-white/75 transition-colors hover:border-white/25 hover:text-white sm:flex"
          >
            <Shuffle className="h-3.5 w-3.5 text-[#FF6B8B]" /> Explore
          </button>
          <button
            type="button"
            onClick={onHome}
            aria-label="Fly home"
            className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1.5 font-tech text-[10px] uppercase tracking-[0.14em] text-white/75 transition-colors hover:border-white/25 hover:text-white sm:px-3"
          >
            <Home className="h-3.5 w-3.5 text-[#FBBF24]" />
            <span className="hidden sm:inline">Home</span>
          </button>
          <button
            type="button"
            onClick={onIndex}
            className="flex items-center gap-1.5 rounded-full bg-[#FF6B8B] px-3 py-1.5 font-tech text-[10px] font-semibold uppercase tracking-[0.14em] text-[#0D0A0B] transition-transform hover:scale-[1.03] active:scale-95"
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Index
            <span className="rounded-full bg-[#0D0A0B]/15 px-1.5 text-[9px]">{CARDS.length}</span>
          </button>
        </nav>
      </div>
    </div>
  </header>
);
