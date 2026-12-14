/**
 * Lens projection for the spatial canvas.
 *
 * The flat board is wrapped onto a shallow sphere (radius R, convex toward
 * the viewer) and viewed through a CSS perspective of distance D. Near the
 * centre the mapping is the identity; towards the rim points compress,
 * recede in Z and tilt outward — a subtle fish-eye with real 3D depth.
 *
 * All coordinates are screen pixels relative to the viewport centre.
 */

export interface Lens {
  /** Sphere radius in px (Infinity = perfectly flat). */
  R: number;
  /** CSS perspective distance in px. */
  D: number;
  /** Angle where the projected radius peaks (beyond it the sphere turns away). */
  phiPeak: number;
  /** Cull threshold — anything past this angle is not drawn. */
  phiCull: number;
}

export interface WarpOut {
  /** Position on the sphere before perspective (feed to translate3d). */
  x: number;
  y: number;
  z: number;
  /** Tilt angle (rad) and radial unit direction (feed to rotate3d). */
  phi: number;
  ux: number;
  uy: number;
  /** Perspective scale D / (D - z): visual = (x, y) * k. */
  k: number;
}

export const LENS_DEFAULT = 1;

export function makeLens(strength: number, vw: number, vh: number): Lens {
  const halfDiag = Math.hypot(vw, vh) / 2;
  const D = Math.max(760, halfDiag * 1.35);
  if (strength <= 0.002) {
    return { R: Infinity, D, phiPeak: Math.PI / 2, phiCull: Math.PI / 2 };
  }
  const R = (halfDiag * 2.8) / strength;
  const phiPeak = Math.acos(R / (D + R));
  return { R, D, phiPeak, phiCull: Math.min(phiPeak * 0.98, 1.3) };
}

/** Flat screen offset → point on the lens (allocation-free, writes into `out`). */
export function warp(sx: number, sy: number, lens: Lens, out: WarpOut): WarpOut {
  const d = Math.hypot(sx, sy);
  if (lens.R === Infinity || d < 1e-4) {
    out.x = sx;
    out.y = sy;
    out.z = 0;
    out.phi = 0;
    out.ux = 1;
    out.uy = 0;
    out.k = 1;
    return out;
  }
  const phi = d / lens.R;
  const ux = sx / d;
  const uy = sy / d;
  const r = lens.R * Math.sin(phi);
  const z = lens.R * (Math.cos(phi) - 1);
  out.x = ux * r;
  out.y = uy * r;
  out.z = z;
  out.phi = phi;
  out.ux = ux;
  out.uy = uy;
  out.k = lens.D / (lens.D - z);
  return out;
}

/** Projected (visual) radius for a flat radius. */
function visualRadius(phi: number, lens: Lens): number {
  return (lens.R * Math.sin(phi) * lens.D) / (lens.D + lens.R * (1 - Math.cos(phi)));
}

/**
 * Visual screen offset → flat screen offset (inverse lens). Used so drags
 * and zoom anchors track exactly what is under the cursor, even at the rim.
 */
export function unwarp(vx: number, vy: number, lens: Lens): { x: number; y: number } {
  const rho = Math.hypot(vx, vy);
  if (lens.R === Infinity || rho < 1e-6) return { x: vx, y: vy };
  let lo = 0;
  let hi = lens.phiPeak;
  if (visualRadius(hi, lens) <= rho) {
    const d = hi * lens.R;
    return { x: (vx / rho) * d, y: (vy / rho) * d };
  }
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    if (visualRadius(mid, lens) < rho) lo = mid;
    else hi = mid;
  }
  const d = ((lo + hi) / 2) * lens.R;
  return { x: (vx / rho) * d, y: (vy / rho) * d };
}

/**
 * Smooth & efficient zoom-and-pan path (van Wijk & Nuij, 2003), the same
 * algorithm behind d3.interpolateZoom. Points are [centerX, centerY, width]
 * where width is the visible span in world units. The camera rises just
 * enough to keep both locations in view, then descends onto the target.
 */
export function zoomPath(
  p0: [number, number, number],
  p1: [number, number, number]
): { interp: (t: number) => [number, number, number]; duration: number } {
  const rho = Math.SQRT2;
  const rho2 = 2;
  const rho4 = 4;
  const [ux0, uy0, w0] = p0;
  const [ux1, uy1, w1] = p1;
  const dx = ux1 - ux0;
  const dy = uy1 - uy0;
  const d2 = dx * dx + dy * dy;

  if (d2 < 1e-9) {
    const S = Math.log(w1 / w0) / rho;
    return {
      interp: (t) => [ux0 + t * dx, uy0 + t * dy, w0 * Math.exp(rho * t * S)],
      duration: Math.abs(S) * 1000,
    };
  }

  const d1 = Math.sqrt(d2);
  const b0 = (w1 * w1 - w0 * w0 + rho4 * d2) / (2 * w0 * rho2 * d1);
  const b1 = (w1 * w1 - w0 * w0 - rho4 * d2) / (2 * w1 * rho2 * d1);
  const r0 = Math.log(Math.sqrt(b0 * b0 + 1) - b0);
  const r1 = Math.log(Math.sqrt(b1 * b1 + 1) - b1);
  const S = (r1 - r0) / rho;
  const coshr0 = Math.cosh(r0);
  const sinhr0 = Math.sinh(r0);

  return {
    interp: (t) => {
      const s = t * S;
      const u = (w0 / (rho2 * d1)) * (coshr0 * Math.tanh(rho * s + r0) - sinhr0);
      return [ux0 + u * dx, uy0 + u * dy, (w0 * coshr0) / Math.cosh(rho * s + r0)];
    },
    duration: Math.abs(S) * 1000,
  };
}
