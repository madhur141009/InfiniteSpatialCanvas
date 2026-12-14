export type CardType =
  | 'hero'
  | 'art'
  | 'note'
  | 'info'
  | 'quote'
  | 'series'
  | 'palette'
  | 'type'
  | 'controls'
  | 'marker';

export type ArtPattern =
  | 'silk'
  | 'mesh'
  | 'rings'
  | 'orb'
  | 'flow'
  | 'lattice'
  | 'aurora'
  | 'topo'
  | 'stripes'
  | 'bloom'
  | 'shards'
  | 'moons';

export type InfoIcon = 'momentum' | 'lens' | 'flight' | 'wrap';

export interface CardDef {
  id: string;
  type: CardType;
  title: string;
  kicker: string;
  body?: string;
  detail: string[];
  /** Base height in world units (art cards may grow during layout). */
  h: number;
  pattern?: ArtPattern;
  palette?: string[];
  discipline?: string;
  year?: string;
  color?: string;
  ink?: string;
  tilt?: number;
  icon?: InfoIcon;
}

export interface PlacedCard extends CardDef {
  index: number;
  /** Card centre in world units, tile-local, hero at the origin. */
  x: number;
  y: number;
  w: number;
  h: number;
}

/* ------------------------------------------------------------------ */
/* Palettes                                                            */
/* ------------------------------------------------------------------ */

const P = {
  ember: ['#0D0A0B', '#FF6B8B', '#FBBF24', '#F5EFE9'],
  iris: ['#140F11', '#8B7CFF', '#4FD1FF', '#F5F2EF'],
  moss: ['#0D0A0B', '#34D399', '#FBBF24', '#F5F2EF'],
  core: ['#070608', '#FF6B8B', '#FBBF24', '#2E2027'],
  glacier: ['#140F11', '#4FD1FF', '#F5F2EF', '#8B7CFF'],
  bone: ['#0D0A0B', '#F5F2EF', '#FF6B8B', '#34D399'],
  aurora: ['#070608', '#8B7CFF', '#34D399', '#4FD1FF'],
  dune: ['#0D0A0B', '#FBBF24', '#F5EFE9', '#2E2027'],
  plum: ['#22181D', '#FF6B8B', '#8B7CFF', '#F5F2EF'],
  smoke: ['#140F11', '#2E2027', '#F5F2EF', '#FF6B8B'],
};

const PATTERN_COPY: Record<ArtPattern, string> = {
  silk: 'Layered sine ribbons pooled like fabric caught mid-fall.',
  mesh: 'Blurred radial fields composited into one soft surface.',
  rings: 'Concentric interference rings, stacked until the edges start to hum.',
  orb: 'A single luminous body on near-black, lit from the upper left.',
  flow: 'Bezier ribbons frozen mid-motion, each travelling at its own speed.',
  lattice: 'A dot lattice pushed through a slow sine warp.',
  aurora: 'Vertical light curtains drifting under a soft noise mask.',
  topo: 'Contour lines of an imagined heightfield, drawn one ring at a time.',
  stripes: 'Diagonal bands of colour composed on a strict fifteen-degree rhythm.',
  bloom: 'Radial petals grown outward from a single seed value.',
  shards: 'Low-poly fractures of one gradient, reassembled slightly off-grid.',
  moons: 'Overlapping translucent discs, like paper moons on a lightbox.',
};

const ART_NOTE =
  'Plate generated procedurally at runtime — no stock photography. Each cover is deterministic per card, so the archive looks identical on every visit.';

let artCount = 0;
function art(
  title: string,
  pattern: ArtPattern,
  palette: string[],
  discipline: string,
  year: string,
  imgH: number
): CardDef {
  artCount += 1;
  const num = `No. ${String(artCount).padStart(2, '0')}`;
  return {
    id: `art-${String(artCount).padStart(2, '0')}`,
    type: 'art',
    title,
    kicker: `${num} · ${discipline}`,
    body: PATTERN_COPY[pattern],
    detail: [PATTERN_COPY[pattern], ART_NOTE],
    h: imgH + 74,
    pattern,
    palette,
    discipline,
    year,
  };
}

/* ------------------------------------------------------------------ */
/* Card catalogue — order here drives the masonry placement            */
/* ------------------------------------------------------------------ */

const HERO: CardDef = {
  id: 'hero',
  type: 'hero',
  kicker: 'Module 06 — Infinite spatial canvas',
  title: 'This website has no edges.',
  body: 'Drag in any direction, zoom with scroll or pinch, and click any card to fly straight into it. The board repeats forever and bends like a lens near the rim of your screen.',
  detail: [
    'Instead of scrolling top to bottom, the whole site lives on one boundless board. Every card you see is a real DOM element projected through a shallow lens, so text stays crisp and selectable while the field curves in true 3D perspective.',
    'Pan with momentum, zoom around the cursor, and click anything to plan a cinematic zoom-out-and-in flight. Use Next and Previous to tour the board card by card.',
  ],
  h: 420,
};

const DEFS: CardDef[] = [
  art('Form Studies', 'rings', P.ember, 'Form study', '2026', 220),
  {
    id: 'note-01',
    type: 'note',
    kicker: 'Note 01 — Pan',
    title: 'Drag anywhere. There is no top, bottom or edge.',
    detail: [
      'Grab the board from any point — even on top of a card — and throw it. A drag only becomes a click if the pointer barely moves.',
    ],
    h: 220,
    color: '#FBBF24',
    ink: '#2B1A03',
    tilt: -2.5,
  },
  {
    id: 'info-01',
    type: 'info',
    icon: 'momentum',
    kicker: 'How it works · 01',
    title: 'Momentum',
    body: 'Fling the board and it glides, decaying on a 320 ms time constant.',
    detail: [
      'Every drag is sampled for velocity. Let go mid-swing and the camera keeps travelling, decaying exponentially on a 320 ms time constant — the same curve that makes native scrolling feel physical.',
      'Wheel and pinch gestures zoom around the exact point under your cursor, even near the curved rim, because the pointer is un-projected through the lens before anchoring.',
    ],
    h: 250,
  },
  {
    id: 'info-02',
    type: 'info',
    icon: 'lens',
    kicker: 'How it works · 02',
    title: 'Lens curvature',
    body: 'Cards sit on a shallow sphere — flat at the centre, tilted at the rim.',
    detail: [
      'Cards are not flat sprites: each one is projected onto a shallow sphere and rendered with real CSS 3D perspective. Near the centre the board is perfectly flat; towards the rim cards compress, recede and tilt to face outward.',
      'The background dot grid uses the same projection on a 2D canvas, so the whole field bends coherently. Drag the Lens slider to flatten it completely or push it into a crystal-ball dome.',
    ],
    h: 250,
  },
  {
    id: 'note-02',
    type: 'note',
    kicker: 'Note 02 — Zoom',
    title: 'Scroll or pinch to zoom. Your cursor is the anchor.',
    detail: [
      'Mouse wheels and pinch gestures zoom; two-finger trackpad scrolling pans. Hold Ctrl or ⌘ while scrolling to force a zoom.',
    ],
    h: 220,
    color: '#FF6B8B',
    ink: '#2B0D14',
    tilt: 2,
  },
  art('The Object Archive', 'shards', P.iris, 'Composition', '2026', 300),
  {
    id: 'quote-01',
    type: 'quote',
    kicker: 'Editorial fragment · 01',
    title: 'Somewhere between imagination and structure.',
    detail: [
      'Set large so it reads from far away — zoom out and the type becomes texture, zoom in and it becomes a sentence again.',
    ],
    h: 220,
  },
  art('Material Stories', 'silk', P.dune, 'Material story', '2026', 250),
  {
    id: 'note-03',
    type: 'note',
    kicker: 'Note 03 — Focus',
    title: 'Click any card and the camera flies straight in.',
    detail: [
      'The flight is planned, not tweened: the camera rises just enough to keep both places in view, then descends onto the card you picked.',
    ],
    h: 220,
    color: '#4FD1FF',
    ink: '#06222E',
    tilt: -1.5,
  },
  art('Fragment No. 01', 'orb', P.core, 'Light experiment', '2025', 340),
  {
    id: 'marker-01',
    type: 'marker',
    kicker: 'Section',
    title: 'The Object Archive',
    detail: [
      'Section markers are written directly onto the board, like headings on a studio wall. They have no chrome — only type.',
    ],
    h: 130,
  },
  art('Visual Experiments', 'flow', P.glacier, 'Motion study', '2025', 270),
  {
    id: 'info-03',
    type: 'info',
    icon: 'flight',
    kicker: 'How it works · 03',
    title: 'Fly-to camera',
    body: 'Clicks plan a zoom-out-and-in path, so long jumps never teleport.',
    detail: [
      'Clicking a card computes an optimal zoom-out-and-in path (van Wijk & Nuij, 2003): the camera rises just enough to keep both places in view, then descends onto the target.',
      'Durations scale with the distance travelled, so hopping to a neighbour takes half a second while crossing the board still feels unhurried.',
    ],
    h: 250,
  },
  art('Beyond Dimensions', 'lattice', P.bone, 'Structure study', '2025', 380),
  {
    id: 'palette',
    type: 'palette',
    kicker: 'System · Colour',
    title: 'Palette',
    detail: [
      'Sixty percent deep charcoal and obsidian, thirty percent plum and mauve surfaces, ten percent rose-coral and amber accents. The board stays dark so the cards carry the colour.',
    ],
    h: 230,
  },
  art('Digital Keepsakes', 'moons', P.plum, 'Colour study', '2025', 230),
  {
    id: 'note-04',
    type: 'note',
    kicker: 'Note 04 — Lens',
    title: 'Watch the edges — the board bends like a lens.',
    detail: [
      'Pan slowly and follow a card towards the rim: it shrinks, recedes and turns to face outward, then flattens again as it returns to the centre.',
    ],
    h: 220,
    color: '#34D399',
    ink: '#04251A',
    tilt: 2.5,
  },
  art('The Art of Composition', 'stripes', P.ember, 'Composition', '2025', 320),
  {
    id: 'quote-02',
    type: 'quote',
    kicker: 'Editorial fragment · 02',
    title: 'Objects of curiosity. Fragments of expression.',
    detail: [
      'A second fragment, placed so it drifts past as you explore rather than demanding to be read first.',
    ],
    h: 220,
  },
  art('Spatial Explorations', 'topo', P.dune, 'Spatial study', '2024', 290),
  {
    id: 'series',
    type: 'series',
    kicker: 'The effect series',
    title: 'Six techniques, six pages',
    detail: [
      'Each module in this series isolates a single interaction technique and builds a complete page around it, so the effect can be judged on its own terms.',
      'This one replaces scrolling entirely: the page is a camera moving over an endless board.',
    ],
    h: 390,
  },
  art('Final Impressions', 'aurora', P.aurora, 'Atmosphere study', '2024', 360),
  {
    id: 'info-04',
    type: 'info',
    icon: 'wrap',
    kicker: 'How it works · 04',
    title: 'Infinite wrapping',
    body: 'One tile repeats forever; nine pooled copies per card leapfrog the camera.',
    detail: [
      'The board is one hand-composed tile of forty cards. Nine pooled copies of every card leapfrog around the camera, so you can pan forever while the DOM stays at a fixed 360 elements.',
      'Only cards inside the curved viewport are transformed each frame; everything else is culled, and the loop sleeps entirely when the camera is still.',
    ],
    h: 250,
  },
  art('Quiet Geometry', 'shards', P.smoke, 'Form study', '2024', 240),
  {
    id: 'type',
    type: 'type',
    kicker: 'System · Type',
    title: 'Type specimen',
    detail: [
      'Archivo at an expanded width carries the display lines, DM Sans handles reading text, and IBM Plex Mono labels every technical detail.',
    ],
    h: 260,
  },
  art('Soft Machines', 'mesh', P.iris, 'Material story', '2024', 310),
  {
    id: 'marker-02',
    type: 'marker',
    kicker: 'Section',
    title: 'Spatial Explorations',
    detail: [
      'A second marker anchors the lower half of the tile. Zoom out far enough and you will see it repeat — the board is one tile, wrapped forever.',
    ],
    h: 130,
  },
  art('Signal Rings', 'rings', P.moss, 'Light experiment', '2024', 270),
  {
    id: 'controls',
    type: 'controls',
    kicker: 'System · Controls',
    title: 'Keyboard',
    detail: [
      'Arrow keys or WASD pan with momentum, + and − zoom around the centre, 0 flies home, E explores a random card, L toggles the lens and I opens the card index. Esc backs out of a focused card.',
    ],
    h: 300,
  },
  art('Glowing Core', 'orb', P.ember, 'Light experiment', '2024', 350),
  {
    id: 'quote-03',
    type: 'quote',
    kicker: 'Editorial fragment · 03',
    title: 'Beyond the boundaries of ordinary perception.',
    detail: ['The last fragment — or the first, depending on which way you drifted in.'],
    h: 220,
  },
  art('Flow Fields', 'flow', P.plum, 'Motion study', '2024', 230),
  art('Warped Lattice', 'lattice', P.glacier, 'Structure study', '2024', 330),
  art('Aurora Veil', 'aurora', P.iris, 'Atmosphere study', '2023', 260),
  art('Topographic', 'topo', P.moss, 'Spatial study', '2023', 300),
  art('Night Bloom', 'bloom', P.core, 'Colour study', '2023', 340),
  art('Glass Shards', 'shards', P.glacier, 'Texture study', '2023', 250),
  art('Folded Light', 'silk', P.plum, 'Material story', '2023', 280),
  art('Paper Moons', 'moons', P.dune, 'Composition', '2023', 320),
];

/* ------------------------------------------------------------------ */
/* Masonry layout that tiles seamlessly in both axes                   */
/* ------------------------------------------------------------------ */

const COLS = 8;
const COL_W = 300;
const GAP = 40;
const PITCH = COL_W + GAP;
const COLUMN_PHASE = [150, 330, 40, 0, 0, 250, 90, 400];

export const TILE_W = COLS * PITCH;

const wrapTo = (v: number, size: number) => ((((v + size / 2) % size) + size) % size) - size / 2;

function buildLayout(): { cards: PlacedCard[]; tileH: number } {
  type Item = { def: CardDef | null; h: number };
  const cols: Item[][] = Array.from({ length: COLS }, () => []);
  const heights = new Array<number>(COLS).fill(0);

  // Hero spans the two centre columns; column 4 holds an invisible twin.
  cols[3].push({ def: HERO, h: HERO.h });
  cols[4].push({ def: null, h: HERO.h });
  heights[3] += HERO.h + GAP;
  heights[4] += HERO.h + GAP;

  for (const def of DEFS) {
    let best = 0;
    for (let i = 1; i < COLS; i++) if (heights[i] < heights[best] - 0.5) best = i;
    cols[best].push({ def, h: def.h });
    heights[best] += def.h + GAP;
  }

  const tileH = Math.ceil(Math.max(...heights) / 10) * 10;
  const placed: PlacedCard[] = [];

  for (let c = 0; c < COLS; c++) {
    const items = cols[c];
    let deficit = tileH - heights[c];

    // Let art plates grow to fill short columns, then spread the remainder.
    const arts = items.filter((it) => it.def?.type === 'art');
    if (arts.length && deficit > 0) {
      const per = Math.min(Math.floor(deficit / arts.length), 170);
      arts.forEach((a) => (a.h += per));
      deficit -= per * arts.length;
    }
    const gap = GAP + deficit / items.length;

    let cursor = COLUMN_PHASE[c];
    const left = GAP / 2 + c * PITCH;
    for (const it of items) {
      if (it.def) {
        const isHero = it.def.type === 'hero';
        const w = isHero ? COL_W * 2 + GAP : COL_W;
        placed.push({ ...it.def, index: -1, w, h: it.h, x: left + w / 2, y: cursor + it.h / 2 });
      }
      cursor += it.h + gap;
    }
  }

  // Re-centre so the hero sits at the world origin, then wrap into the tile.
  const hero = placed.find((p) => p.type === 'hero')!;
  const ox = hero.x;
  const oy = hero.y;
  const order = [HERO, ...DEFS].map((d) => d.id);
  placed.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  placed.forEach((p, i) => {
    p.index = i;
    const jitter = p.type === 'hero' ? 0 : ((i * 37) % 17) - 8;
    p.x = wrapTo(p.x - ox + jitter, TILE_W);
    p.y = wrapTo(p.y - oy, tileH);
  });

  return { cards: placed, tileH };
}

const LAYOUT = buildLayout();

export const CARDS: PlacedCard[] = LAYOUT.cards;
export const TILE_H = LAYOUT.tileH;
export const HERO_INDEX = CARDS.findIndex((c) => c.type === 'hero');
export const CARD_BY_ID = new Map(CARDS.map((c) => [c.id, c]));

/** Curated reading order for Previous / Next. */
export const READING_ORDER: string[] = [
  'hero',
  'info-01',
  'info-02',
  'info-03',
  'info-04',
  'note-01',
  'note-02',
  'note-03',
  'note-04',
  'series',
  'controls',
  'palette',
  'type',
  'quote-01',
  'quote-02',
  'quote-03',
  ...CARDS.filter((c) => c.type === 'art').map((c) => c.id),
  'marker-01',
  'marker-02',
];

export const INDEX_GROUPS: { label: string; ids: string[] }[] = [
  { label: 'Start here', ids: ['hero'] },
  { label: 'How it works', ids: ['info-01', 'info-02', 'info-03', 'info-04'] },
  { label: 'Notes', ids: ['note-01', 'note-02', 'note-03', 'note-04'] },
  { label: 'System', ids: ['series', 'controls', 'palette', 'type'] },
  { label: 'Editorial', ids: ['quote-01', 'quote-02', 'quote-03', 'marker-01', 'marker-02'] },
  { label: 'The archive', ids: CARDS.filter((c) => c.type === 'art').map((c) => c.id) },
];

export const SERIES_MODULES = [
  { num: '01', name: 'Exploded 3D view' },
  { num: '02', name: 'Cursor-glow bento' },
  { num: '03', name: 'Gravity playground' },
  { num: '04', name: 'Liquid silk gallery' },
  { num: '05', name: 'GPU particle morph' },
  { num: '06', name: 'Infinite spatial canvas' },
];

export const PALETTE_SWATCHES = [
  { name: 'Charcoal', hex: '#0D0A0B' },
  { name: 'Obsidian', hex: '#140F11' },
  { name: 'Plum', hex: '#22181D' },
  { name: 'Mauve', hex: '#2E2027' },
  { name: 'Rose', hex: '#FF6B8B' },
  { name: 'Amber', hex: '#FBBF24' },
];

export const CONTROL_KEYS: [string, string][] = [
  ['Drag · ← ↑ → ↓', 'Pan'],
  ['Scroll · Pinch · + −', 'Zoom'],
  ['Click', 'Fly into card'],
  ['Esc', 'Back out'],
  ['0 · E · I · L', 'Home · Explore · Index · Lens'],
];
