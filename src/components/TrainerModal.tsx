import React, { useEffect, useState } from 'react';
import { BookOpen, Disc, Pause, Play, X } from 'lucide-react';
import type { TimerTheme } from '../types/rubik';
import { getThemeClasses } from '../utils/themeTokens';
import { playMetronomeTick } from '../utils/sound';

interface Props {
  theme: TimerTheme;
  onPracticeScramble: (scramble: string) => void;
  onClose: () => void;
}

const ALGORITHMS = [
  {
    group: 'PLL Hay gặp',
    items: [
      { name: 'T-Perm', alg: "R U R' U' R' F R2 U' R' U' R U R' F'", setup: "F R U' R' U R U R2 F' R U R U' R'" },
      { name: 'J-Perm (Jb)', alg: "R U R' F' R U R' U' R' F R2 U' R'", setup: "R U R2 F' R U R U' R' F R U' R'" },
      { name: 'Y-Perm', alg: "F R U' R' U' R U R' F' R U R' U' R' F R F'", setup: "F R' F' R U R U' R' F R U' R' U R U R' F'" },
      { name: 'Ua-Perm', alg: "M2 U M U2 M' U M2", setup: "M2 U' M U2 M' U' M2" },
    ],
  },
  {
    group: 'OLL Cơ bản',
    items: [
      { name: 'Sune (OLL 27)', alg: "R U R' U R U2 R'", setup: "R U2 R' U' R U' R'" },
      { name: 'Anti-Sune (OLL 26)', alg: "R U2 R' U' R U' R'", setup: "R U R' U R U2 R'" },
      { name: 'T-OLL (OLL 45)', alg: "F R U R' U' F'", setup: "F U R U' R' F'" },
      { name: 'Sexy Sledge (OLL 33)', alg: "R U R' U' R' F R F'", setup: "F R' F' R U R U' R'" },
    ],
  },
];

export const TrainerModal: React.FC<Props> = ({ theme, onPracticeScramble, onClose }) => {
  const t = getThemeClasses(theme);
  const [bpm, setBpm] = useState(140);
  const [metroRunning, setMetroRunning] = useState(false);

  useEffect(() => {
    if (!metroRunning) return;
    let beat = 0;
    const intervalMs = Math.round(60000 / bpm);
    const id = window.setInterval(() => {
      playMetronomeTick(beat % 4 === 0);
      beat++;
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [metroRunning, bpm]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className={`w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-2xl border p-5 space-y-5 ${t.cardSolid}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className={`font-display text-lg font-bold ${t.textPrimary}`}>
              Phòng Luyện Tập Nhẹ Nhàng
            </h2>
            <p className={`text-xs ${t.textMuted}`}>
              Máy đếm nhịp giữ đều TPS & Thư viện công thức OLL/PLL
            </p>
          </div>
          <button onClick={onClose} className={`p-1.5 rounded-xl border cursor-pointer ${t.pill}`}>
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Metronome */}
        <div className={`p-4 rounded-2xl border space-y-3 ${t.isNight ? 'bg-[#1A222D] border-[#344252]' : 'bg-[#F6F1E7] border-[#E3D7C3]'}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Disc className={`w-4 h-4 ${metroRunning ? 'animate-spin text-[#6E8F6A]' : t.textMuted}`} />
              <span className={`text-sm font-bold ${t.textPrimary}`}>Metronome (Nhịp xoay TPS)</span>
            </div>
            <span className="font-timer text-sm font-bold text-[#6E8F6A]">{bpm} BPM</span>
          </div>

          <input
            type="range"
            min={60}
            max={260}
            step={5}
            value={bpm}
            onChange={(e) => setBpm(Number(e.target.value))}
            className="w-full accent-[#6E8F6A]"
          />

          <div className="flex items-center justify-between">
            <span className={`text-xs ${t.textMuted}`}>
              ≈ {(bpm / 60).toFixed(1)} bước / giây (TPS)
            </span>
            <button
              onClick={() => setMetroRunning((v) => !v)}
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                metroRunning
                  ? 'bg-[#E09F7D] text-white'
                  : 'bg-[#6E8F6A] text-white hover:bg-[#5E7E5A]'
              }`}
            >
              {metroRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {metroRunning ? 'Dừng nhịp' : 'Bật đếm nhịp'}
            </button>
          </div>
        </div>

        {/* Algorithm trainer */}
        <div className="space-y-3">
          {ALGORITHMS.map((grp) => (
            <div key={grp.group} className="space-y-2">
              <div className={`flex items-center gap-1.5 text-xs font-bold uppercase ${t.textMuted}`}>
                <BookOpen className="w-3.5 h-3.5" />
                {grp.group}
              </div>
              <div className="space-y-1.5">
                {grp.items.map((item) => (
                  <div
                    key={item.name}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                      t.isNight ? 'bg-[#1A222D] border-[#344252]' : 'bg-[#FFFDF9] border-[#E3D7C3]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className={`text-xs font-bold ${t.textPrimary}`}>{item.name}</div>
                      <div className={`font-timer text-[11px] truncate ${t.textMuted}`}>{item.alg}</div>
                    </div>
                    <button
                      onClick={() => {
                        onPracticeScramble(item.setup);
                        onClose();
                      }}
                      className={`shrink-0 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${t.pill}`}
                    >
                      Luyện case này
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
