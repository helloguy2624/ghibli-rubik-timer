import React, { useMemo } from 'react';
import type { PuzzleType, TimerTheme } from '../types/rubik';
import {
  simulateNxNScramble,
  simulatePyraminxScramble,
  simulateSkewbScramble,
  type FaceName,
  type PyraFace,
} from '../utils/cubeSimulator';

interface Props {
  puzzle: PuzzleType;
  scramble: string;
  theme: TimerTheme;
  compact?: boolean;
}

// WCA standard colors softened slightly for Ghibli watercolor harmony
const FACE_COLORS: Record<FaceName, string> = {
  U: '#FAF7F0', // Warm White
  F: '#5FA777', // Ghibli Meadow Green
  R: '#D95F59', // Warm Coral Red
  B: '#4F86C6', // Sky Cobalt Blue
  L: '#EE8959', // Sunset Orange
  D: '#F2CC59', // Sunlit Yellow
};

const PYRA_COLORS: Record<PyraFace, string> = {
  F: '#5FA777',
  L: '#D95F59',
  R: '#4F86C6',
  D: '#F2CC59',
};

function getNxNSize(puzzle: PuzzleType): number | null {
  switch (puzzle) {
    case '2x2x2':
      return 2;
    case '3x3x3':
    case '3x3 OH':
    case '3x3 Cross/F2L':
    case '3x3 Last Layer':
      return 3;
    case '4x4x4':
      return 4;
    case '5x5x5':
      return 5;
    default:
      return null;
  }
}

export const ScramblePreview: React.FC<Props> = ({ puzzle, scramble, theme, compact = false }) => {
  const strokeColor = theme === 'night' ? '#1E2631' : '#4A3F35';
  const nxn = getNxNSize(puzzle);

  const nxnState = useMemo(() => {
    if (!nxn) return null;
    return simulateNxNScramble(nxn, scramble);
  }, [nxn, scramble]);

  const pyraState = useMemo(() => {
    if (puzzle !== 'Pyraminx') return null;
    return simulatePyraminxScramble(scramble);
  }, [puzzle, scramble]);

  const skewbState = useMemo(() => {
    if (puzzle !== 'Skewb') return null;
    return simulateSkewbScramble(scramble);
  }, [puzzle, scramble]);

  // 1. NxN Cube 2D Net (4 cols x 3 rows of faces: U at (1,0), L F R B at (0..3, 1), D at (1,2))
  if (nxn && nxnState) {
    const faceSize = compact ? 34 : 44;
    const gap = 3;
    const cell = faceSize / nxn;
    const width = faceSize * 4 + gap * 3;
    const height = faceSize * 3 + gap * 2;

    const layout: { face: FaceName; gx: number; gy: number }[] = [
      { face: 'U', gx: 1, gy: 0 },
      { face: 'L', gx: 0, gy: 1 },
      { face: 'F', gx: 1, gy: 1 },
      { face: 'R', gx: 2, gy: 1 },
      { face: 'B', gx: 3, gy: 1 },
      { face: 'D', gx: 1, gy: 2 },
    ];

    return (
      <svg
        viewBox={`-2 -2 ${width + 4} ${height + 4}`}
        className={compact ? 'w-36 h-28' : 'w-48 h-36'}
        aria-label={`Mô phỏng 2D ${puzzle}`}
      >
        {layout.map(({ face, gx, gy }) => {
          const ox = gx * (faceSize + gap);
          const oy = gy * (faceSize + gap);
          const stickers = nxnState[face];
          return (
            <g key={face}>
              {stickers.map((colorFace, idx) => {
                const r = Math.floor(idx / nxn);
                const c = idx % nxn;
                return (
                  <rect
                    key={idx}
                    x={ox + c * cell}
                    y={oy + r * cell}
                    width={cell - 0.6}
                    height={cell - 0.6}
                    rx={nxn >= 4 ? 1.2 : 2}
                    fill={FACE_COLORS[colorFace]}
                    stroke={strokeColor}
                    strokeOpacity={0.45}
                    strokeWidth={0.7}
                  />
                );
              })}
            </g>
          );
        })}
      </svg>
    );
  }

  // 2. Pyraminx 2D Net (L, F, R upper triangles + D inverted below F)
  if (puzzle === 'Pyraminx' && pyraState) {
    const h = 42;
    const w = 48;
    const renderUpTri = (face: PyraFace, cx: number, topY: number, inverted = false) => {
      const stickers = pyraState[face];
      // 3 rows: row0 (1 tri), row1 (3 tris), row2 (5 tris)
      const tris: { pts: string; color: string }[] = [];
      const rowH = h / 3;
      const halfW = w / 2;

      const pt = (row: number, colRatio: number) => {
        const y = inverted ? topY + h - row * rowH : topY + row * rowH;
        const span = (row / 3) * halfW;
        const x = cx - span + colRatio * (span * 2);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      };

      // Index 0: row 0 -> row 1
      tris.push({
        pts: `${pt(0, 0.5)} ${pt(1, 0)} ${pt(1, 1)}`,
        color: PYRA_COLORS[stickers[0]],
      });
      // Row 1 (idx 1, 2, 3)
      tris.push({ pts: `${pt(1, 0)} ${pt(2, 0)} ${pt(2, 0.5)}`, color: PYRA_COLORS[stickers[1]] });
      tris.push({ pts: `${pt(1, 0)} ${pt(1, 1)} ${pt(2, 0.5)}`, color: PYRA_COLORS[stickers[2]] });
      tris.push({ pts: `${pt(1, 1)} ${pt(2, 0.5)} ${pt(2, 1)}`, color: PYRA_COLORS[stickers[3]] });
      // Row 2 (idx 4..8)
      tris.push({ pts: `${pt(2, 0)} ${pt(3, 0)} ${pt(3, 1 / 3)}`, color: PYRA_COLORS[stickers[4]] });
      tris.push({ pts: `${pt(2, 0)} ${pt(2, 0.5)} ${pt(3, 1 / 3)}`, color: PYRA_COLORS[stickers[5]] });
      tris.push({ pts: `${pt(2, 0.5)} ${pt(3, 1 / 3)} ${pt(3, 2 / 3)}`, color: PYRA_COLORS[stickers[6]] });
      tris.push({ pts: `${pt(2, 0.5)} ${pt(2, 1)} ${pt(3, 2 / 3)}`, color: PYRA_COLORS[stickers[7]] });
      tris.push({ pts: `${pt(2, 1)} ${pt(3, 2 / 3)} ${pt(3, 1)}`, color: PYRA_COLORS[stickers[8]] });

      return tris.map((t, i) => (
        <polygon
          key={`${face}-${i}`}
          points={t.pts}
          fill={t.color}
          stroke={strokeColor}
          strokeWidth={0.8}
          strokeLinejoin="round"
        />
      ));
    };

    return (
      <svg viewBox="0 0 170 105" className={compact ? 'w-36 h-24' : 'w-48 h-32'}>
        {renderUpTri('L', 33, 6)}
        {renderUpTri('F', 85, 6)}
        {renderUpTri('R', 137, 6)}
        {renderUpTri('D', 85, 54, true)}
      </svg>
    );
  }

  // 3. Skewb 2D Net (diamond centers + 4 corner triangles per face)
  if (puzzle === 'Skewb' && skewbState) {
    const faceSize = 36;
    const gap = 3;
    const layout: { face: FaceName; gx: number; gy: number }[] = [
      { face: 'U', gx: 1, gy: 0 },
      { face: 'L', gx: 0, gy: 1 },
      { face: 'F', gx: 1, gy: 1 },
      { face: 'R', gx: 2, gy: 1 },
      { face: 'B', gx: 3, gy: 1 },
      { face: 'D', gx: 1, gy: 2 },
    ];
    return (
      <svg viewBox="0 0 158 118" className={compact ? 'w-36 h-28' : 'w-48 h-36'}>
        {layout.map(({ face, gx, gy }) => {
          const x = gx * (faceSize + gap) + 2;
          const y = gy * (faceSize + gap) + 2;
          const m = faceSize / 2;
          const st = skewbState[face];
          return (
            <g key={face}>
              {/* TL, TR, BR, BL corners */}
              <polygon
                points={`${x},${y} ${x + m},${y} ${x},${y + m}`}
                fill={FACE_COLORS[st[1]]}
                stroke={strokeColor}
                strokeWidth={0.7}
              />
              <polygon
                points={`${x + m},${y} ${x + faceSize},${y} ${x + faceSize},${y + m}`}
                fill={FACE_COLORS[st[2]]}
                stroke={strokeColor}
                strokeWidth={0.7}
              />
              <polygon
                points={`${x + faceSize},${y + m} ${x + faceSize},${y + faceSize} ${x + m},${y + faceSize}`}
                fill={FACE_COLORS[st[3]]}
                stroke={strokeColor}
                strokeWidth={0.7}
              />
              <polygon
                points={`${x},${y + m} ${x + m},${y + faceSize} ${x},${y + faceSize}`}
                fill={FACE_COLORS[st[4]]}
                stroke={strokeColor}
                strokeWidth={0.7}
              />
              {/* Center diamond */}
              <polygon
                points={`${x + m},${y} ${x + faceSize},${y + m} ${x + m},${y + faceSize} ${x},${y + m}`}
                fill={FACE_COLORS[st[0]]}
                stroke={strokeColor}
                strokeWidth={0.8}
              />
            </g>
          );
        })}
      </svg>
    );
  }

  // 4. Megaminx minimalist emblem preview
  return (
    <svg viewBox="0 0 120 100" className={compact ? 'w-32 h-24' : 'w-44 h-32'}>
      <g transform="translate(60,50)">
        <polygon
          points="0,-32 30,-10 19,26 -19,26 -30,-10"
          fill="#FAF7F0"
          stroke={strokeColor}
          strokeWidth={1.2}
        />
        <polygon
          points="0,-16 15,-5 9,13 -9,13 -15,-5"
          fill="#5FA777"
          stroke={strokeColor}
          strokeWidth={0.9}
        />
        <text
          x="0"
          y="43"
          textAnchor="middle"
          fontSize="9"
          fill={theme === 'night' ? '#EAE3D5' : '#4A3F35'}
          opacity={0.75}
        >
          Megaminx 2D
        </text>
      </g>
    </svg>
  );
};
