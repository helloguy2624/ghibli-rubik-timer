import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, Eye, RotateCcw, XCircle } from 'lucide-react';
import { CFOP_CASES, invertAlgorithm, type CfopCase } from '../data/cfopAlgorithms';
import type { TimerTheme } from '../types/rubik';
import { simulateNxNScramble, type FaceName } from '../utils/cubeSimulator';
import { getThemeClasses } from '../utils/themeTokens';

interface Props {
  theme: TimerTheme;
}

interface PllStatRecord {
  attempts: number;
  correct: number;
  totalMs: number;
}

const STORAGE_KEY = 'komorebi_cube_pll_2side_v1';

const CFOP_COLORS: Record<FaceName, string> = {
  U: '#F2CC59', // Yellow top
  D: '#FAF7F0',
  F: '#5FA777', // Green
  R: '#D95F59', // Red
  B: '#4F86C6', // Blue
  L: '#EE8959', // Orange
};

const PLL_CASES: CfopCase[] = CFOP_CASES.filter((c) => c.type === 'pll');

const PLL_BUTTON_GROUPS = [
  { label: 'Chỉ hoán cạnh (Edges)', names: ['H', 'Z', 'Ua', 'Ub'] },
  { label: 'Đổi kề (Adjacent)', names: ['T', 'Jb', 'Ja', 'F', 'Ra', 'Rb', 'Aa', 'Ab', 'Ga', 'Gb', 'Gc', 'Gd'] },
  { label: 'Đổi chéo (Diagonal)', names: ['Y', 'V', 'E', 'Na', 'Nb'] },
];

function loadPllStats(): Record<string, PllStatRecord> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as Record<string, PllStatRecord>;
  } catch {
    // ignore
  }
  return {};
}

function pickRandomQuestion() {
  const c = PLL_CASES[Math.floor(Math.random() * PLL_CASES.length)];
  const yRots = ['', 'y', "y'", 'y2'];
  const aufPre = ['', 'U', "U'", 'U2'];
  const aufPost = ['', 'U', "U'", 'U2'];
  const y = yRots[Math.floor(Math.random() * yRots.length)];
  const pre = aufPre[Math.floor(Math.random() * aufPre.length)];
  const post = aufPost[Math.floor(Math.random() * aufPost.length)];
  const setup = `${pre} ${invertAlgorithm(c.moves[0])} ${y} ${post}`.replace(/\s+/g, ' ').trim();
  return { pllCase: c, setup };
}

/**
 * Renders ONLY 2-Sided PLL view: Top face U + Front top row (F[0..2]) + Right top row (R[0..2]).
 * Left & Back side stickers are strictly hidden!
 */
const TwoSidedPllSvg: React.FC<{ setup: string; theme: TimerTheme }> = ({ setup, theme }) => {
  const state = useMemo(() => simulateNxNScramble(3, setup), [setup]);
  const stroke = theme === 'night' ? '#1A222D' : '#4A3F35';

  // Isometric corner view showing U (top diamond), F top row (bottom-left), R top row (bottom-right)
  const cx = 110;
  const cy = 92; // U-F-R corner
  const s = 22;
  const dx = s * 0.866;
  const dy = s * 0.5;

  const pt = (x: number, y: number, z: number) => {
    const px = cx + (x - y) * dx;
    const py = cy - (x + y) * dy + z * s;
    return `${px.toFixed(1)},${py.toFixed(1)}`;
  };

  const polys: { key: string; points: string; fill: string }[] = [];

  // U face (3x3)
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const y0 = 2 - c;
      const x0 = 2 - r;
      const idx = r * 3 + c;
      polys.push({
        key: `U-${idx}`,
        points: `${pt(x0, y0, 0)} ${pt(x0 + 1, y0, 0)} ${pt(x0 + 1, y0 + 1, 0)} ${pt(x0, y0 + 1, 0)}`,
        fill: CFOP_COLORS[state.U[idx]],
      });
    }
  }

  // Front top layer ONLY (F row 0: idx 0, 1, 2)
  for (let c = 0; c < 3; c++) {
    const y0 = 2 - c;
    polys.push({
      key: `F-${c}`,
      points: `${pt(0, y0 + 1, 0)} ${pt(0, y0, 0)} ${pt(0, y0, 0.95)} ${pt(0, y0 + 1, 0.95)}`,
      fill: CFOP_COLORS[state.F[c]],
    });
  }

  // Right top layer ONLY (R row 0: idx 0, 1, 2)
  for (let c = 0; c < 3; c++) {
    const x0 = c;
    polys.push({
      key: `R-${c}`,
      points: `${pt(x0, 0, 0)} ${pt(x0 + 1, 0, 0)} ${pt(x0 + 1, 0, 0.95)} ${pt(x0, 0, 0.95)}`,
      fill: CFOP_COLORS[state.R[c]],
    });
  }

  return (
    <svg viewBox="0 0 220 142" className="w-56 h-36 mx-auto select-none" aria-label="2-Sided PLL">
      {polys.map((p) => (
        <polygon
          key={p.key}
          points={p.points}
          fill={p.fill}
          stroke={stroke}
          strokeWidth={1.6}
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
};

export const TwoSidedPllQuiz: React.FC<Props> = ({ theme }) => {
  const t = getThemeClasses(theme);
  const [stats, setStats] = useState<Record<string, PllStatRecord>>(() => loadPllStats());
  const [question, setQuestion] = useState(() => pickRandomQuestion());
  const [answerState, setAnswerState] = useState<{
    pickedName: string;
    isCorrect: boolean;
    timeMs: number;
  } | null>(null);

  const startRef = useRef<number>(0);

  useEffect(() => {
    startRef.current = performance.now();
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
    } catch {
      // ignore
    }
  }, [stats]);

  const nextQuestion = useCallback(() => {
    setQuestion(pickRandomQuestion());
    setAnswerState(null);
    startRef.current = performance.now();
  }, []);

  const handleGuess = (name: string) => {
    if (answerState) return;
    const elapsedMs = Math.round(performance.now() - startRef.current);
    const isCorrect = name === question.pllCase.name;

    setAnswerState({ pickedName: name, isCorrect, timeMs: elapsedMs });

    setStats((prev) => {
      const curr = prev[question.pllCase.name] ?? { attempts: 0, correct: 0, totalMs: 0 };
      return {
        ...prev,
        [question.pllCase.name]: {
          attempts: curr.attempts + 1,
          correct: curr.correct + (isCorrect ? 1 : 0),
          totalMs: curr.totalMs + elapsedMs,
        },
      };
    });
  };

  // Summary metrics
  const summary = useMemo(() => {
    let attempts = 0;
    let correct = 0;
    let totalMs = 0;
    for (const r of Object.values(stats)) {
      attempts += r.attempts;
      correct += r.correct;
      totalMs += r.totalMs;
    }
    const accuracy = attempts > 0 ? Math.round((correct / attempts) * 100) : null;
    const avgMs = attempts > 0 ? Math.round(totalMs / attempts) : null;
    return { attempts, correct, accuracy, avgMs };
  }, [stats]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      {/* Left/Main Recognition Card */}
      <div className={`lg:col-span-7 rounded-2xl border p-5 space-y-4 ${t.card}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Eye className="w-4 h-4 text-[#8FB6C4]" />
            <h3 className={`font-display text-base font-bold ${t.textPrimary}`}>
              Nhận Diện PLL 2 Mặt (Front & Right Only)
            </h3>
          </div>
          <div className="flex items-center gap-2 text-xs font-timer">
            <span className={`px-2.5 py-0.5 rounded-full border ${t.badgeSage}`}>
              Đúng: {summary.accuracy !== null ? `${summary.accuracy}%` : '—'}
            </span>
            <span className={`px-2.5 py-0.5 rounded-full border ${t.badgeSky}`}>
              TB: {summary.avgMs !== null ? `${summary.avgMs} ms` : '—'}
            </span>
          </div>
        </div>

        {/* 2-Sided Diagram */}
        <div
          className={`p-4 rounded-2xl border flex flex-col items-center gap-2 ${
            t.isNight ? 'bg-[#1A222D] border-[#344252]' : 'bg-[#F6F1E7] border-[#E3D7C3]'
          }`}
        >
          <TwoSidedPllSvg setup={question.setup} theme={theme} />
          <span className={`text-[11px] ${t.textMuted}`}>
            Quan sát đúng 2 mặt Trước + Phải và chọn tên PLL nhanh nhất
          </span>
        </div>

        {/* Feedback Banner after answering */}
        {answerState && (
          <div
            className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${
              answerState.isCorrect ? t.badgeSage : t.badgeSunset
            }`}
          >
            <div className="flex items-center gap-2 text-xs">
              {answerState.isCorrect ? (
                <CheckCircle2 className="w-4 h-4 text-[#6E8F6A]" />
              ) : (
                <XCircle className="w-4 h-4 text-[#D95F59]" />
              )}
              <div>
                <div className="font-bold">
                  {answerState.isCorrect
                    ? `Chính xác! (${question.pllCase.name}-Perm • ${answerState.timeMs} ms)`
                    : `Sai rồi (bạn chọn ${answerState.pickedName}) — Đáp án đúng: ${question.pllCase.name}-Perm (${answerState.timeMs} ms)`}
                </div>
                <div className="font-timer text-[11px] opacity-85 mt-0.5">
                  Công thức: {question.pllCase.moves[0]}
                </div>
              </div>
            </div>
            <button
              onClick={nextQuestion}
              className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#6E8F6A] text-white text-xs font-bold cursor-pointer"
            >
              Câu tiếp
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 21 PLL Multiple-Choice Grid */}
        <div className="space-y-2.5">
          {PLL_BUTTON_GROUPS.map((grp) => (
            <div key={grp.label} className="space-y-1">
              <div className={`text-[11px] font-bold uppercase ${t.textMuted}`}>{grp.label}</div>
              <div className="flex flex-wrap gap-1.5">
                {grp.names.map((name) => {
                  const isCorrectTarget = answerState && name === question.pllCase.name;
                  const isWrongPick =
                    answerState && !answerState.isCorrect && name === answerState.pickedName;
                  return (
                    <button
                      key={name}
                      onClick={() => handleGuess(name)}
                      disabled={Boolean(answerState)}
                      className={`px-3 py-1.5 rounded-xl border font-timer text-xs font-bold transition cursor-pointer ${
                        isCorrectTarget
                          ? 'bg-[#6E8F6A] text-white border-[#6E8F6A]'
                          : isWrongPick
                          ? 'bg-[#D95F59] text-white border-[#D95F59]'
                          : t.pill
                      }`}
                    >
                      {name}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Right Per-Case Accuracy Table */}
      <div className={`lg:col-span-5 rounded-2xl border p-4 space-y-3 ${t.card}`}>
        <div className="flex items-center justify-between">
          <h4 className={`font-display text-sm font-bold ${t.textPrimary}`}>
            Thống kê từng case PLL ({summary.attempts} lượt)
          </h4>
          {summary.attempts > 0 && (
            <button
              onClick={() => setStats({})}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] cursor-pointer ${t.pill}`}
            >
              <RotateCcw className="w-3 h-3" />
              Đặt lại
            </button>
          )}
        </div>

        <div className="grid grid-cols-3 gap-1.5 max-h-[380px] overflow-y-auto pr-1">
          {PLL_CASES.map((c) => {
            const r = stats[c.name];
            const acc = r && r.attempts > 0 ? Math.round((r.correct / r.attempts) * 100) : null;
            const avg = r && r.attempts > 0 ? Math.round(r.totalMs / r.attempts) : null;
            return (
              <div
                key={c.id}
                className={`p-2 rounded-xl border text-xs ${
                  t.isNight ? 'bg-[#1A222D] border-[#344252]' : 'bg-[#FFFDF9] border-[#E3D7C3]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-timer font-bold">{c.name}</span>
                  <span
                    className={`font-timer text-[11px] font-bold ${
                      acc === null
                        ? t.textMuted
                        : acc >= 85
                        ? 'text-[#6E8F6A]'
                        : 'text-[#E09F7D]'
                    }`}
                  >
                    {acc !== null ? `${acc}%` : '—'}
                  </span>
                </div>
                <div className={`font-timer text-[10px] ${t.textMuted}`}>
                  {avg !== null ? `${avg} ms (${r.attempts})` : 'Chưa test'}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
