import React, { memo } from 'react';
import {
  ArrowUpRight,
  Maximize2,
  MoveRight,
  Orbit,
  Plane,
  Repeat2,
  type LucideIcon,
} from 'lucide-react';
import {
  CARDS,
  CONTROL_KEYS,
  PALETTE_SWATCHES,
  SERIES_MODULES,
  type InfoIcon,
  type PlacedCard,
} from '../data/canvasCards';

const INFO_ICONS: Record<InfoIcon, LucideIcon> = {
  momentum: MoveRight,
  lens: Orbit,
  flight: Plane,
  wrap: Repeat2,
};

const markLoaded = (e: React.SyntheticEvent<HTMLImageElement>) => e.currentTarget.classList.add('is-loaded');

/* ------------------------------------------------------------------ */
/* Mini diagrams for the "how it works" cards                          */
/* ------------------------------------------------------------------ */

const InfoDiagram: React.FC<{ icon: InfoIcon }> = ({ icon }) => {
  if (icon === 'momentum') {
    const dots = Array.from({ length: 13 }, (_, i) => 14 + 232 * (1 - Math.exp(-i / 3.6)));
    return (
      <svg viewBox="0 0 260 64" className="cv-diagram" aria-hidden="true">
        <path
          d="M14 12 C 60 12, 90 52, 246 54"
          fill="none"
          stroke="rgba(79,209,255,0.35)"
          strokeWidth="1.5"
          strokeDasharray="3 4"
        />
        <line x1="10" y1="40" x2="250" y2="40" stroke="rgba(255,255,255,0.08)" />
        {dots.map((x, i) => (
          <circle key={i} cx={x} cy={40} r={3.4 - i * 0.16} fill="#4FD1FF" opacity={1 - i * 0.065} />
        ))}
      </svg>
    );
  }
  if (icon === 'lens') {
    return (
      <svg viewBox="0 0 260 64" className="cv-diagram" aria-hidden="true">
        <g fill="none" stroke="rgba(255,107,139,0.55)" strokeWidth="1.2">
          <path d="M14 16 Q130 2 246 16" />
          <path d="M10 27 Q130 21 250 27" />
          <path d="M10 37 Q130 43 250 37" />
          <path d="M14 48 Q130 62 246 48" />
          <path d="M56 6 Q36 32 56 58" />
          <path d="M104 4 Q96 32 104 60" />
          <path d="M156 4 Q164 32 156 60" />
          <path d="M204 6 Q224 32 204 58" />
        </g>
        <circle cx="130" cy="32" r="3" fill="#FBBF24" />
      </svg>
    );
  }
  if (icon === 'flight') {
    return (
      <svg viewBox="0 0 260 64" className="cv-diagram" aria-hidden="true">
        <path
          d="M30 52 C 74 -4, 186 -4, 230 52"
          fill="none"
          stroke="rgba(251,191,36,0.6)"
          strokeWidth="1.5"
          strokeDasharray="4 4"
        />
        <rect x="18" y="46" width="24" height="14" rx="3" fill="none" stroke="rgba(255,255,255,0.45)" />
        <rect x="218" y="46" width="24" height="14" rx="3" fill="#FBBF24" opacity="0.9" />
        <circle cx="130" cy="10" r="4" fill="#FBBF24" />
        <circle cx="130" cy="10" r="9" fill="none" stroke="rgba(251,191,36,0.35)" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 260 64" className="cv-diagram" aria-hidden="true">
      {Array.from({ length: 21 }, (_, i) => {
        const col = i % 7;
        const row = Math.floor(i / 7);
        const centre = col === 3 && row === 1;
        return (
          <g key={i} transform={`translate(${8 + col * 35} ${4 + row * 20})`}>
            <rect
              width="31"
              height="16"
              rx="3"
              fill={centre ? 'rgba(52,211,153,0.22)' : 'rgba(255,255,255,0.04)'}
              stroke={centre ? '#34D399' : 'rgba(255,255,255,0.14)'}
            />
            <rect x="4" y="4" width="9" height="8" rx="1.5" fill={centre ? '#34D399' : 'rgba(255,255,255,0.22)'} />
            <rect x="16" y="4" width="11" height="3" rx="1" fill="rgba(255,255,255,0.18)" />
          </g>
        );
      })}
    </svg>
  );
};

/* ------------------------------------------------------------------ */
/* Card faces                                                          */
/* ------------------------------------------------------------------ */

const Kicker: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <span className={`font-tech text-[9.5px] uppercase tracking-[0.2em] ${className}`}>{children}</span>
);

const CardFace: React.FC<{ card: PlacedCard }> = ({ card: c }) => {
  switch (c.type) {
    case 'hero':
      return (
        <div className="cv-card__inner cv-hero">
          <div className="flex items-center justify-between">
            <Kicker className="text-[#FF6B8B]">{c.kicker}</Kicker>
            <span className="flex items-center gap-1.5 font-tech text-[9.5px] uppercase tracking-[0.18em] text-white/45">
              <span className="h-1.5 w-1.5 rounded-full bg-[#34D399]" /> Origin 0, 0
            </span>
          </div>
          <h1 className="font-display mt-4 text-[46px] leading-[0.98] text-[#F7F4F1]">{c.title}</h1>
          <p className="mt-4 max-w-[520px] text-[15px] leading-[1.55] text-white/68">{c.body}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            {['Drag to pan', 'Scroll / pinch to zoom', 'Click to fly in'].map((t) => (
              <span
                key={t}
                className="rounded-full border border-white/12 bg-white/[0.04] px-3 py-1.5 font-tech text-[10px] uppercase tracking-[0.14em] text-white/75"
              >
                {t}
              </span>
            ))}
          </div>
          <div className="mt-auto flex items-center justify-between border-t border-white/[0.08] pt-4 font-tech text-[10px] uppercase tracking-[0.18em] text-white/45">
            <span>40 cards · 1 tile · ∞ copies</span>
            <span className="flex items-center gap-1 text-[#FBBF24]">
              Click to read <ArrowUpRight className="h-3.5 w-3.5" />
            </span>
          </div>
        </div>
      );

    case 'art': {
      const pal = c.palette ?? ['#0D0A0B', '#FF6B8B', '#FBBF24'];
      return (
        <div className="cv-card__inner">
          <div
            className="cv-art__img"
            style={{ background: `linear-gradient(150deg, ${pal[0]} 0%, ${pal[1]}55 58%, ${pal[2]}40 100%)` }}
          >
            <img data-cover={c.id} alt="" draggable={false} onLoad={markLoaded} />
            <span className="cv-art__expand">
              <Maximize2 className="h-3.5 w-3.5" />
            </span>
          </div>
          <div className="cv-art__cap">
            <Kicker className="text-[#FF6B8B]">{c.kicker}</Kicker>
            <div className="mt-1.5 flex items-center justify-between gap-2">
              <h3 className="font-editorial truncate text-[17px] leading-tight text-[#F7F4F1]">{c.title}</h3>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-white/40" />
            </div>
          </div>
        </div>
      );
    }

    case 'note':
      return (
        <div className="cv-card__inner cv-note" style={{ background: c.color, color: c.ink, rotate: `${c.tilt ?? 0}deg` }}>
          <span className="cv-note__tape" aria-hidden="true" />
          <p className="font-editorial text-[23px] leading-[1.14]">{c.title}</p>
          <div className="flex items-center justify-between font-tech text-[10px] uppercase tracking-[0.18em] opacity-75">
            <span>{c.kicker}</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </div>
        </div>
      );

    case 'info': {
      const Icon = INFO_ICONS[c.icon ?? 'momentum'];
      return (
        <div className="cv-card__inner p-5">
          <div className="flex items-center justify-between">
            <span className="cv-chip">
              <Icon className="h-4 w-4" />
            </span>
            <Kicker className="text-white/45">{c.kicker}</Kicker>
          </div>
          <InfoDiagram icon={c.icon ?? 'momentum'} />
          <h3 className="font-editorial text-[19px] leading-tight text-[#F7F4F1]">{c.title}</h3>
          <p className="mt-1.5 text-[12.5px] leading-[1.5] text-white/62">{c.body}</p>
        </div>
      );
    }

    case 'quote':
      return (
        <div className="cv-card__inner cv-quote justify-between p-6">
          <span className="font-display text-[46px] leading-[0.6] text-[#FF6B8B]">“</span>
          <p className="font-display text-[23px] leading-[1.08] text-[#F7F4F1]">{c.title}</p>
          <Kicker className="text-white/45">{c.kicker}</Kicker>
        </div>
      );

    case 'series':
      return (
        <div className="cv-card__inner p-5">
          <Kicker className="text-[#FBBF24]">{c.kicker}</Kicker>
          <h3 className="font-editorial mt-1.5 text-[19px] leading-tight text-[#F7F4F1]">{c.title}</h3>
          <ol className="mt-3.5 space-y-1">
            {SERIES_MODULES.map((m) => {
              const current = m.num === '06';
              return (
                <li
                  key={m.num}
                  className={`flex items-center gap-3 rounded-lg border px-2.5 py-2 ${
                    current ? 'border-[#FF6B8B]/45 bg-[#FF6B8B]/10' : 'border-transparent'
                  }`}
                >
                  <span className="font-tech text-[10px] text-[#FBBF24]">{m.num}</span>
                  <span className={`text-[13px] ${current ? 'text-white' : 'text-white/70'}`}>{m.name}</span>
                  {current && <span className="ml-auto font-tech text-[8.5px] tracking-[0.16em] text-[#FF6B8B]">YOU ARE HERE</span>}
                </li>
              );
            })}
          </ol>
        </div>
      );

    case 'palette':
      return (
        <div className="cv-card__inner p-5">
          <Kicker className="text-white/45">{c.kicker}</Kicker>
          <h3 className="font-editorial mt-1.5 text-[19px] leading-tight text-[#F7F4F1]">{c.title}</h3>
          <div className="mt-3.5 grid grid-cols-3 gap-2">
            {PALETTE_SWATCHES.map((s) => (
              <div key={s.hex}>
                <div className="h-[34px] rounded-md border border-white/10" style={{ background: s.hex }} />
                <div className="mt-1 font-tech text-[8.5px] uppercase tracking-[0.1em] text-white/55">{s.name}</div>
              </div>
            ))}
          </div>
        </div>
      );

    case 'type':
      return (
        <div className="cv-card__inner p-5">
          <Kicker className="text-white/45">{c.kicker}</Kicker>
          <div className="mt-1 flex items-end justify-between">
            <span className="font-display text-[72px] leading-none text-[#F7F4F1]">Aa</span>
            <span className="font-tech pb-2 text-[9px] uppercase tracking-[0.16em] text-[#FF6B8B]">3 families</span>
          </div>
          <div className="mt-3 space-y-1.5 border-t border-white/[0.08] pt-3">
            <div className="font-display text-[15px] text-white/85">Archivo Expanded</div>
            <div className="text-[14px] text-white/70">DM Sans — reading text</div>
            <div className="font-tech text-[11px] text-white/55">IBM Plex Mono — labels</div>
          </div>
        </div>
      );

    case 'controls':
      return (
        <div className="cv-card__inner p-5">
          <Kicker className="text-white/45">{c.kicker}</Kicker>
          <h3 className="font-editorial mt-1.5 text-[19px] leading-tight text-[#F7F4F1]">{c.title}</h3>
          <ul className="mt-3 space-y-2">
            {CONTROL_KEYS.map(([k, v]) => (
              <li key={k} className="flex items-center justify-between gap-2 border-b border-white/[0.06] pb-2 last:border-0">
                <span className="font-tech rounded border border-white/12 bg-white/[0.04] px-1.5 py-0.5 text-[9.5px] text-white/80">
                  {k}
                </span>
                <span className="text-right text-[11.5px] text-white/60">{v}</span>
              </li>
            ))}
          </ul>
        </div>
      );

    case 'marker':
      return (
        <div className="cv-card__inner cv-marker">
          <Kicker className="text-[#FBBF24]">{c.kicker} ↘</Kicker>
          <p className="font-display mt-2 text-[30px] leading-[1] text-[#F7F4F1]">{c.title}</p>
          <span className="mt-3 block h-px w-24 bg-gradient-to-r from-[#FF6B8B] to-transparent" />
        </div>
      );

    default:
      return null;
  }
};

/* ------------------------------------------------------------------ */
/* Pool: 9 stable slots per card (3 × 3 copies around the camera)      */
/* ------------------------------------------------------------------ */

const POOL = CARDS.flatMap((card) =>
  [0, 1, 2].flatMap((sy) => [0, 1, 2].map((sx) => ({ key: `${card.id}-${sx}${sy}`, card, sx, sy })))
);

const introDelay = (c: PlacedCard) => 0.08 + Math.min(1, Math.hypot(c.x, c.y) / 1800) * 0.75;

export const CardPool = memo(function CardPool() {
  return (
    <>
      {POOL.map(({ key, card, sx, sy }) => (
        <div
          key={key}
          className={`cv-card cv-type-${card.type}`}
          data-card={card.index}
          data-sx={sx}
          data-sy={sy}
          aria-hidden="true"
          style={
            {
              width: card.w,
              height: card.h,
              marginLeft: -card.w / 2,
              marginTop: -card.h / 2,
              '--d': `${introDelay(card).toFixed(2)}s`,
            } as React.CSSProperties
          }
        >
          <CardFace card={card} />
        </div>
      ))}
    </>
  );
});
