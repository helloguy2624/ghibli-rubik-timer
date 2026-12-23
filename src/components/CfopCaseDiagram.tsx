import React, { useMemo } from 'react';
import type { CfopCategory } from '../data/cfopAlgorithms';
import type { TimerTheme } from '../types/rubik';
import { simulateNxNScramble, type FaceName } from '../utils/cubeSimulator';

interface Props {
  type: CfopCategory;
  setup: string;
  theme: TimerTheme;
  size?: 'sm' | 'lg';
}

// CFOP orientation: White cross on D (bottom), Yellow on U (top), Green on F, Red on R, Blue on B, Orange on L
const CFOP_COLORS: Record<FaceName, string> = {
  U: '#F2CC59', // Yellow top
  D: '#FAF7F0', // White bottom
  F: '#5FA777', // Green front
  R: '#D95F59', // Red right
  B: '#4F86C6', // Blue back
  L: '#EE8959', // Orange left
};

export const CfopCaseDiagram: React.FC<Props> = ({ type, setup, theme, size = 'sm' }) => {
  const isNight = theme === 'night';
  const stroke = isNight ? '#1A222D' : '#4A3F35';
  const mutedSticker = isNight ? '#4A5666' : '#C9C0B1';

  const state = useMemo(() => simulateNxNScramble(3, setup), [setup]);

  const dimClass = size === 'lg' ? 'w-28 h-28' : 'w-14 h-14';

  // F2L: Isometric 3D projection of U, F, R faces (with D-layer cross & FR slot visible)
  if (type === 'f2l') {
    // Isometric projection helpers (origin at U-F-R corner center (54, 48))
    // Right-up axis (+x along R), Left-up axis (-x along F), Down axis (+y)
    const cx = 54;
    const cy = 46;
    const s = 12.5; // sticker unit
    const dx = s * 0.866;
    const dy = s * 0.5;

    const pt = (x: number, y: number, z: number) => {
      // x: 0..3 along F-right->R, y: 0..3 along F-left, z: 0..3 down
      const px = cx + (x - y) * dx;
      const py = cy - (x + y) * dy + z * s;
      return `${px.toFixed(1)},${py.toFixed(1)}`;
    };

    const getF2LColor = (face: FaceName, stickerFace: FaceName, idx: number) => {
      // Dim irrelevant U-layer non-pair stickers slightly? Keeping full crisp CFOP colors on F/R & D-colors makes pair easy to spot;
      // U-stickers stay yellow/muted or full color so edge/corner colors on top are clearly visible!
      if (face === 'U' && stickerFace === 'U' && (idx === 4)) return mutedSticker;
      return CFOP_COLORS[stickerFace];
    };

    const polys: { points: string; fill: string; key: string }[] = [];

    // Top face U: rows r=0..2 (back to front -> y=2..0), cols c=0..2 (left to right -> x=0..2)
    // Wait: at corner (cx, cy) = U[8] (front-right, U-F-R):
    // Going back-left (along F's top edge toward L): y increases 0..3 (cols 2..0)
    // Going back-right (along R's top edge toward B): x increases 0..3 (rows 2..0)
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        // r=2, c=2 is front-right (x=0..1, y=0..1)
        const y0 = 2 - c;
        const x0 = 2 - r;
        const idx = r * 3 + c;
        const f = state.U[idx];
        polys.push({
          key: `U-${idx}`,
          points: `${pt(x0, y0, 0)} ${pt(x0 + 1, y0, 0)} ${pt(x0 + 1, y0 + 1, 0)} ${pt(x0, y0 + 1, 0)}`,
          fill: getF2LColor('U', f, idx),
        });
      }
    }

    // Front face F (left side of isometric cube): r=0..2 (top to bottom z=0..3), c=0..2 (left to right -> y=3..0)
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const y0 = 2 - c;
        const z0 = r;
        const idx = r * 3 + c;
        const f = state.F[idx];
        polys.push({
          key: `F-${idx}`,
          points: `${pt(0, y0 + 1, z0)} ${pt(0, y0, z0)} ${pt(0, y0, z0 + 1)} ${pt(0, y0 + 1, z0 + 1)}`,
          fill: CFOP_COLORS[f],
        });
      }
    }

    // Right face R (right side of isometric cube): r=0..2 (top to bottom z=0..3), c=0..2 (front to back -> x=0..3)
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const x0 = c;
        const z0 = r;
        const idx = r * 3 + c;
        const f = state.R[idx];
        polys.push({
          key: `R-${idx}`,
          points: `${pt(x0, 0, z0)} ${pt(x0 + 1, 0, z0)} ${pt(x0 + 1, 0, z0 + 1)} ${pt(x0, 0, z0 + 1)}`,
          fill: CFOP_COLORS[f],
        });
      }
    }

    return (
      <svg viewBox="0 0 108 100" className={dimClass} aria-label="Sơ đồ F2L">
        {polys.map((p) => (
          <polygon
            key={p.key}
            points={p.points}
            fill={p.fill}
            stroke={stroke}
            strokeWidth={1.1}
            strokeLinejoin="round"
          />
        ))}
      </svg>
    );
  }

  // OLL & PLL: Classic Top-Down 3x3 U face + 4 surrounding side strips (B top, R right, F bottom, L left)
  const isOll = type === 'oll';
  const cell = 20;
  const ox = 18;
  const oy = 18;
  const stripThick = 7;
  const gap = 3;

  const colorFor = (f: FaceName) => {
    if (isOll) return f === 'U' ? CFOP_COLORS.U : mutedSticker;
    return CFOP_COLORS[f];
  };

  // Exact geometric mapping of surrounding U-layer side stickers:
  const topStrip: FaceName[] = [state.B[2], state.B[1], state.B[0]]; // left -> right
  const bottomStrip: FaceName[] = [state.F[0], state.F[1], state.F[2]]; // left -> right
  const leftStrip: FaceName[] = [state.L[0], state.L[1], state.L[2]]; // top -> bottom
  const rightStrip: FaceName[] = [state.R[2], state.R[1], state.R[0]]; // top -> bottom

  return (
    <svg viewBox="0 0 96 96" className={dimClass} aria-label={isOll ? 'Sơ đồ OLL' : 'Sơ đồ PLL'}>
      {/* U face 3x3 */}
      {state.U.map((f, idx) => {
        const r = Math.floor(idx / 3);
        const c = idx % 3;
        return (
          <rect
            key={`u-${idx}`}
            x={ox + c * cell}
            y={oy + r * cell}
            width={cell - 1.5}
            height={cell - 1.5}
            rx={3}
            fill={isOll ? (f === 'U' ? CFOP_COLORS.U : mutedSticker) : CFOP_COLORS[f]}
            stroke={stroke}
            strokeWidth={1}
          />
        );
      })}

      {/* Top strip (B) */}
      {topStrip.map((f, i) => (
        <rect
          key={`b-${i}`}
          x={ox + i * cell + 1}
          y={oy - stripThick - gap}
          width={cell - 3.5}
          height={stripThick}
          rx={2}
          fill={colorFor(f)}
          stroke={stroke}
          strokeWidth={0.8}
        />
      ))}

      {/* Bottom strip (F) */}
      {bottomStrip.map((f, i) => (
        <rect
          key={`f-${i}`}
          x={ox + i * cell + 1}
          y={oy + 3 * cell + gap - 1}
          width={cell - 3.5}
          height={stripThick}
          rx={2}
          fill={colorFor(f)}
          stroke={stroke}
          strokeWidth={0.8}
        />
      ))}

      {/* Left strip (L) */}
      {leftStrip.map((f, i) => (
        <rect
          key={`l-${i}`}
          x={ox - stripThick - gap}
          y={oy + i * cell + 1}
          width={stripThick}
          height={cell - 3.5}
          rx={2}
          fill={colorFor(f)}
          stroke={stroke}
          strokeWidth={0.8}
        />
      ))}

      {/* Right strip (R) */}
      {rightStrip.map((f, i) => (
        <rect
          key={`r-${i}`}
          x={ox + 3 * cell + gap - 1}
          y={oy + i * cell + 1}
          width={stripThick}
          height={cell - 3.5}
          rx={2}
          fill={colorFor(f)}
          stroke={stroke}
          strokeWidth={0.8}
        />
      ))}
    </svg>
  );
};
