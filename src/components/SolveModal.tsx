import React, { useState } from 'react';
import { Calendar, Copy, MessageSquare, Trash2, X } from 'lucide-react';
import type { Penalty, Solve, TimerTheme } from '../types/rubik';
import { formatTime, getEffectiveTime } from '../utils/wcaStats';
import { analyzeSingleSolvePhases } from '../utils/phaseAnalysis';
import { getThemeClasses } from '../utils/themeTokens';
import { ScramblePreview } from './ScramblePreview';

interface Props {
  solve: Solve;
  indexNumber: number;
  theme: TimerTheme;
  precision: 2 | 3;
  onClose: () => void;
  onUpdatePenalty: (solveId: string, penalty: Penalty) => void;
  onUpdateComment: (solveId: string, comment: string) => void;
  onDeleteSolve: (solveId: string) => void;
}

export const SolveModal: React.FC<Props> = ({
  solve,
  indexNumber,
  theme,
  precision,
  onClose,
  onUpdatePenalty,
  onUpdateComment,
  onDeleteSolve,
}) => {
  const t = getThemeClasses(theme);
  const [comment, setComment] = useState(solve.comment || '');
  const [copied, setCopied] = useState(false);

  const eff = getEffectiveTime(solve);

  const handleCopy = () => {
    navigator.clipboard.writeText(`${formatTime(eff, precision)} — ${solve.scramble}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55"
      onClick={onClose}
    >
      <div
        className={`w-full max-w-md rounded-2xl border p-5 space-y-4 ${t.cardSolid}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${t.badgeSage}`}>
              Lần giải #{indexNumber}
            </span>
            <span className={`text-xs ${t.textMuted}`}>{solve.puzzle}</span>
          </div>
          <button onClick={onClose} className={`p-1.5 rounded-xl border cursor-pointer ${t.pill}`}>
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Big time + Penalty toggle */}
        <div className="flex items-center justify-between">
          <div>
            <div
              className={`font-timer text-4xl font-bold ${
                solve.penalty === 'DNF' ? 'text-[#D95F59]' : t.textPrimary
              }`}
            >
              {formatTime(eff, precision)}
              {solve.penalty === '+2' && <span className="text-[#E09F7D] text-2xl ml-1">+</span>}
            </div>
            {solve.penalty === '+2' && (
              <div className={`text-xs font-timer ${t.textMuted}`}>
                Thời gian gốc: {formatTime(solve.timeMs, precision)} + 2.00s
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {(['OK', '+2', 'DNF'] as Penalty[]).map((p) => (
              <button
                key={p}
                onClick={() => onUpdatePenalty(solve.id, p)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  solve.penalty === p
                    ? p === 'OK'
                      ? 'bg-[#6E8F6A] text-white border-[#6E8F6A]'
                      : p === '+2'
                      ? 'bg-[#E09F7D] text-white border-[#E09F7D]'
                      : 'bg-[#D95F59] text-white border-[#D95F59]'
                    : t.pill
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        {/* Phase splits if multi-phase was enabled */}
        {(() => {
          const splits = solve.splits ?? solve.phases;
          if (!splits || splits.length <= 1) return null;
          const report = analyzeSingleSolvePhases(splits);
          if (!report) return null;
          return (
            <div className={`p-3 rounded-xl border space-y-2 ${t.isNight ? 'bg-[#1A222D] border-[#344252]' : 'bg-[#F6F1E7] border-[#E3D7C3]'}`}>
              <div className="flex items-center justify-between gap-2">
                <span className={`text-[11px] font-bold uppercase ${t.textMuted}`}>
                  Phân chia bước giải ({report.steps.length} bước)
                </span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${t.badgeSunset}`}>
                  Cần cải thiện: {report.weakestStep.name}
                </span>
              </div>
              <div className="w-full h-2 rounded-full overflow-hidden flex gap-0.5">
                {report.steps.map((st) => (
                  <div key={st.index} style={{ width: `${st.pct}%`, backgroundColor: st.color }} />
                ))}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {report.steps.map((st) => (
                  <div
                    key={st.index}
                    className={`px-2.5 py-1.5 rounded-lg text-xs border flex items-center justify-between ${t.pill}`}
                  >
                    <span className="font-bold flex items-center gap-1.5">
                      <span
                        className="w-2 h-2 rounded-full inline-block"
                        style={{ backgroundColor: st.color }}
                      />
                      {st.name}
                    </span>
                    <span className="font-timer font-semibold">
                      {formatTime(st.ms, precision)}s ({st.pct.toFixed(0)}%)
                    </span>
                  </div>
                ))}
              </div>
              <p className={`text-[11px] ${t.textMuted}`}>💡 {report.advice}</p>
            </div>
          );
        })()}

        {/* Scramble + 2D Preview */}
        <div className={`p-3 rounded-xl border flex flex-col items-center gap-3 ${t.isNight ? 'bg-[#1A222D] border-[#344252]' : 'bg-[#F6F1E7] border-[#E3D7C3]'}`}>
          <div className="w-full flex items-start justify-between gap-2">
            <p className={`font-timer text-xs leading-relaxed ${t.textPrimary}`}>{solve.scramble}</p>
            <button
              onClick={handleCopy}
              className={`shrink-0 p-1.5 rounded-lg border text-xs cursor-pointer ${t.pill}`}
              title="Sao chép scramble"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
          </div>
          {copied && <span className="text-[11px] text-[#6E8F6A] font-semibold">Đã sao chép!</span>}
          <ScramblePreview puzzle={solve.puzzle} scramble={solve.scramble} theme={theme} compact />
        </div>

        {/* Comment editor */}
        <div className="space-y-1.5">
          <label className={`flex items-center gap-1.5 text-xs font-semibold ${t.textMuted}`}>
            <MessageSquare className="w-3.5 h-3.5" />
            Ghi chú (Comment)
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Ví dụ: X-Cross, PLL skip, hơi vấp F2L..."
              className={`flex-1 px-3 py-2 rounded-xl border text-xs outline-none ${t.input}`}
            />
            <button
              onClick={() => {
                onUpdateComment(solve.id, comment.trim());
                onClose();
              }}
              className="px-3.5 py-2 rounded-xl bg-[#6E8F6A] text-white text-xs font-semibold hover:bg-[#5E7E5A] transition cursor-pointer"
            >
              Lưu
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-black/10 dark:border-white/10">
          <span className={`flex items-center gap-1.5 text-xs ${t.textMuted}`}>
            <Calendar className="w-3.5 h-3.5" />
            {new Date(solve.timestamp).toLocaleString('vi-VN')}
          </span>
          <button
            onClick={() => {
              onDeleteSolve(solve.id);
              onClose();
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-[#D95F59] hover:bg-[#D95F59]/10 transition cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Xóa lần giải
          </button>
        </div>
      </div>
    </div>
  );
};
