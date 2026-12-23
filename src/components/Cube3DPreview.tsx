import React, { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type { PuzzleType, TimerTheme } from '../types/rubik';
import { simulateNxNScramble, type FaceName } from '../utils/cubeSimulator';

interface Props {
  puzzle: PuzzleType;
  scramble: string;
  theme: TimerTheme;
  paused?: boolean;
}

const FACE_COLORS: Record<FaceName, string> = {
  U: '#FAF7F0',
  F: '#5FA777',
  R: '#D95F59',
  B: '#4F86C6',
  L: '#EE8959',
  D: '#F2CC59',
};

function getNxNSize(puzzle: PuzzleType): number {
  switch (puzzle) {
    case '2x2x2':
      return 2;
    case '4x4x4':
      return 4;
    case '5x5x5':
      return 5;
    default:
      return 3;
  }
}

const DEFAULT_ROT = { x: -26, y: -36 };

export const Cube3DPreview: React.FC<Props> = ({ puzzle, scramble, theme, paused = false }) => {
  const n = getNxNSize(puzzle);
  const state = useMemo(() => simulateNxNScramble(n, scramble), [n, scramble]);

  const cubeRef = useRef<HTMLDivElement>(null);
  const rotRef = useRef({ ...DEFAULT_ROT });
  const dragRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  });
  const [hintVisible, setHintVisible] = useState(true);

  const applyTransform = () => {
    if (!cubeRef.current) return;
    cubeRef.current.style.transform = `rotateX(${rotRef.current.x}deg) rotateY(${rotRef.current.y}deg)`;
  };

  useEffect(() => {
    applyTransform();
  }, []);

  if (paused) {
    return null;
  }

  const sizePx = 92;
  const half = sizePx / 2;
  const faceBg = theme === 'night' ? '#1A222D' : '#3B3128';

  const faces: { name: FaceName; transform: string }[] = [
    { name: 'F', transform: `translateZ(${half}px)` },
    { name: 'B', transform: `rotateY(180deg) translateZ(${half}px)` },
    { name: 'R', transform: `rotateY(90deg) translateZ(${half}px)` },
    { name: 'L', transform: `rotateY(-90deg) translateZ(${half}px)` },
    { name: 'U', transform: `rotateX(90deg) translateZ(${half}px)` },
    { name: 'D', transform: `rotateX(-90deg) translateZ(${half}px)` },
  ];

  const handlePointerDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
    if (hintVisible) setHintVisible(false);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
    rotRef.current.y += dx * 0.75;
    rotRef.current.x = Math.max(-85, Math.min(85, rotRef.current.x - dy * 0.75));
    applyTransform();
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    dragRef.current.active = false;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const resetAngle = (e: React.MouseEvent) => {
    e.stopPropagation();
    rotRef.current = { ...DEFAULT_ROT };
    applyTransform();
  };

  return (
    <div className="relative flex flex-col items-center select-none">
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="w-36 h-32 flex items-center justify-center cursor-grab active:cursor-grabbing touch-none"
        style={{ perspective: '420px' }}
        title="Kéo để xoay khối Rubik 3D"
      >
        <div
          ref={cubeRef}
          style={{
            width: `${sizePx}px`,
            height: `${sizePx}px`,
            transformStyle: 'preserve-3d',
            willChange: 'transform',
            transform: `rotateX(${DEFAULT_ROT.x}deg) rotateY(${DEFAULT_ROT.y}deg)`,
          }}
        >
          {faces.map(({ name, transform }) => (
            <div
              key={name}
              style={{
                position: 'absolute',
                inset: 0,
                transform,
                backgroundColor: faceBg,
                display: 'grid',
                gridTemplateColumns: `repeat(${n}, 1fr)`,
                gap: n >= 4 ? '2px' : '3px',
                padding: '3px',
                borderRadius: '6px',
                backfaceVisibility: 'hidden',
              }}
            >
              {state[name].map((stickerFace, idx) => (
                <div
                  key={idx}
                  style={{
                    backgroundColor: FACE_COLORS[stickerFace],
                    borderRadius: n >= 4 ? '2px' : '3px',
                  }}
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-1.5 -mt-1">
        {hintVisible && (
          <span className="text-[10px] opacity-65">Kéo xoay 3D</span>
        )}
        <button
          type="button"
          onClick={resetAngle}
          className="p-1 rounded-md opacity-70 hover:opacity-100 cursor-pointer"
          title="Đặt lại góc nhìn 3D"
        >
          <RotateCcw className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
};
