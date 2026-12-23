import React, { useState } from 'react';
import {
  Check,
  Copy,
  Edit3,
  FolderPlus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { Penalty, PuzzleType, Session, Solve, TimerTheme, WcaSummary } from '../types/rubik';
import { PUZZLE_LIST } from '../utils/scrambleGenerator';
import { formatTime, getEffectiveTime } from '../utils/wcaStats';
import { getThemeClasses } from '../utils/themeTokens';

interface Props {
  sessions: Session[];
  activeSession: Session;
  summary: WcaSummary;
  theme: TimerTheme;
  precision: 2 | 3;
  onSelectSession: (id: string) => void;
  onCreateSession: (name: string, puzzle: PuzzleType) => void;
  onRenameSession: (id: string, name: string) => void;
  onDuplicateSession: (id: string) => void;
  onDeleteSession: (id: string) => void;
  onChangeSessionPuzzle: (id: string, puzzle: PuzzleType) => void;
  onSelectSolve: (solve: Solve, indexNumber: number) => void;
  onUpdatePenalty: (solveId: string, penalty: Penalty) => void;
  onDeleteSolve: (solveId: string) => void;
  onClearSession: (sessionId: string) => void;
}

export const SessionSidebar: React.FC<Props> = ({
  sessions,
  activeSession,
  summary,
  theme,
  precision,
  onSelectSession,
  onCreateSession,
  onRenameSession,
  onDuplicateSession,
  onDeleteSession,
  onChangeSessionPuzzle,
  onSelectSolve,
  onUpdatePenalty,
  onDeleteSolve,
  onClearSession,
}) => {
  const t = getThemeClasses(theme);
  const [search, setSearch] = useState('');
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPuzzle, setNewPuzzle] = useState<PuzzleType>('3x3x3');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [displayLimit, setDisplayLimit] = useState(40);

  const reversedSolves = [...activeSession.solves]
    .map((solve, idx) => ({ solve, number: idx + 1 }))
    .reverse()
    .filter(({ solve }) => {
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      const timeStr = formatTime(getEffectiveTime(solve), precision).toLowerCase();
      return (
        timeStr.includes(q) ||
        (solve.comment || '').toLowerCase().includes(q) ||
        solve.scramble.toLowerCase().includes(q)
      );
    });

  const visibleSolves = reversedSolves.slice(0, displayLimit);
  const remainingCount = Math.max(0, reversedSolves.length - visibleSolves.length);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onCreateSession(newName.trim(), newPuzzle);
    setNewName('');
    setCreating(false);
  };

  return (
    <aside className={`rounded-2xl border p-4 flex flex-col gap-3 h-full ${t.card}`}>
      {/* Session Selector Header */}
      <div className="flex items-center justify-between gap-2">
        <span className={`text-xs font-bold uppercase tracking-wider ${t.textMuted}`}>
          Phiên giải (Sessions)
        </span>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setCreating((v) => !v)}
            title="Tạo session mới"
            className={`p-1.5 rounded-xl border text-xs transition cursor-pointer ${t.pill}`}
          >
            <FolderPlus className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onDuplicateSession(activeSession.id)}
            title="Nhân bản session hiện tại"
            className={`p-1.5 rounded-xl border text-xs transition cursor-pointer ${t.pill}`}
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          {sessions.length > 1 && (
            <button
              onClick={() => {
                if (confirm(`Xóa phiên "${activeSession.name}"?`)) {
                  onDeleteSession(activeSession.id);
                }
              }}
              title="Xóa session hiện tại"
              className={`p-1.5 rounded-xl border text-xs transition cursor-pointer ${t.pill} hover:text-[#D95F59]`}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Create session form */}
      {creating && (
        <form onSubmit={handleCreate} className={`p-2.5 rounded-xl border space-y-2 ${t.cardSolid}`}>
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Tên phiên (vd: 3x3 Buổi tối)..."
            className={`w-full px-2.5 py-1.5 text-xs rounded-lg border outline-none ${t.input}`}
            autoFocus
          />
          <div className="flex items-center gap-2">
            <select
              value={newPuzzle}
              onChange={(e) => setNewPuzzle(e.target.value as PuzzleType)}
              className={`flex-1 px-2 py-1.5 text-xs rounded-lg border outline-none ${t.input}`}
            >
              {PUZZLE_LIST.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="px-3 py-1.5 rounded-lg bg-[#6E8F6A] text-white text-xs font-semibold hover:bg-[#5E7E5A] transition cursor-pointer"
            >
              Tạo
            </button>
            <button
              type="button"
              onClick={() => setCreating(false)}
              className={`p-1.5 rounded-lg border text-xs cursor-pointer ${t.pill}`}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </form>
      )}

      {/* Session dropdown + inline rename */}
      <div className="flex items-center gap-2">
        {editingId === activeSession.id ? (
          <div className="flex-1 flex items-center gap-1.5">
            <input
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && editName.trim()) {
                  onRenameSession(activeSession.id, editName.trim());
                  setEditingId(null);
                } else if (e.key === 'Escape') {
                  setEditingId(null);
                }
              }}
              className={`flex-1 px-2.5 py-1.5 text-sm rounded-xl border outline-none ${t.input}`}
              autoFocus
            />
            <button
              onClick={() => {
                if (editName.trim()) onRenameSession(activeSession.id, editName.trim());
                setEditingId(null);
              }}
              className="p-1.5 rounded-xl bg-[#6E8F6A] text-white cursor-pointer"
            >
              <Check className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <>
            <select
              value={activeSession.id}
              onChange={(e) => onSelectSession(e.target.value)}
              className={`flex-1 px-3 py-2 rounded-xl border text-sm font-semibold outline-none cursor-pointer ${t.input}`}
            >
              {sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.solves.length})
                </option>
              ))}
            </select>
            <button
              onClick={() => {
                setEditingId(activeSession.id);
                setEditName(activeSession.name);
              }}
              title="Đổi tên phiên"
              className={`p-2 rounded-xl border transition cursor-pointer ${t.pill}`}
            >
              <Edit3 className="w-4 h-4" />
            </button>
          </>
        )}
      </div>

      {/* Puzzle selector for active session */}
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className={t.textMuted}>Loại Rubik:</span>
        <select
          value={activeSession.puzzle}
          onChange={(e) => onChangeSessionPuzzle(activeSession.id, e.target.value as PuzzleType)}
          className={`px-2.5 py-1 rounded-lg border text-xs font-semibold outline-none cursor-pointer ${t.input}`}
        >
          {PUZZLE_LIST.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>

      {/* Compact WCA Summary Grid */}
      <div className={`grid grid-cols-3 gap-1.5 p-2.5 rounded-xl border ${t.isNight ? 'bg-[#1D2530]/70 border-[#344252]' : 'bg-[#F3ECE0]/70 border-[#E3D7C3]'}`}>
        <div>
          <div className={`text-[10px] uppercase ${t.textMuted}`}>PB</div>
          <div className="font-timer text-sm font-bold text-[#6E8F6A]">
            {formatTime(summary.pb, precision)}
          </div>
        </div>
        <div>
          <div className={`text-[10px] uppercase ${t.textMuted}`}>Ao5</div>
          <div className={`font-timer text-sm font-bold ${t.textPrimary}`}>
            {formatTime(summary.ao5.current, precision)}
          </div>
        </div>
        <div>
          <div className={`text-[10px] uppercase ${t.textMuted}`}>Ao12</div>
          <div className={`font-timer text-sm font-bold ${t.textPrimary}`}>
            {formatTime(summary.ao12.current, precision)}
          </div>
        </div>
        <div>
          <div className={`text-[10px] uppercase ${t.textMuted}`}>Mean</div>
          <div className={`font-timer text-xs font-semibold ${t.textMuted}`}>
            {formatTime(summary.mean, precision)}
          </div>
        </div>
        <div>
          <div className={`text-[10px] uppercase ${t.textMuted}`}>Best Ao5</div>
          <div className={`font-timer text-xs font-semibold ${t.textMuted}`}>
            {formatTime(summary.ao5.best, precision)}
          </div>
        </div>
        <div>
          <div className={`text-[10px] uppercase ${t.textMuted}`}>Số lượt</div>
          <div className={`font-timer text-xs font-semibold ${t.textMuted}`}>
            {summary.validCount}/{summary.totalCount}
          </div>
        </div>
      </div>

      {/* Search & Clear */}
      <div className="flex items-center gap-1.5">
        <div className="relative flex-1">
          <Search className={`w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 ${t.textMuted}`} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm thời gian, ghi chú..."
            className={`w-full pl-8 pr-2.5 py-1.5 text-xs rounded-xl border outline-none ${t.input}`}
          />
        </div>
        {activeSession.solves.length > 0 && (
          <button
            onClick={() => {
              if (confirm(`Xóa toàn bộ ${activeSession.solves.length} lần giải trong "${activeSession.name}"?`)) {
                onClearSession(activeSession.id);
              }
            }}
            className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-medium transition cursor-pointer ${t.pill} hover:text-[#D95F59]`}
            title="Làm trống phiên"
          >
            Dọn
          </button>
        )}
      </div>

      {/* Solve List */}
      <div className="flex-1 overflow-y-auto pr-1 space-y-1.5 min-h-[200px] max-h-[380px] lg:max-h-[460px]">
        {visibleSolves.length === 0 ? (
          <div className={`text-center py-8 text-xs ${t.textMuted}`}>
            Chưa có lần giải nào. Nhấn giữ Space hoặc chạm màn hình để bắt đầu!
          </div>
        ) : (
          <>
          {visibleSolves.map(({ solve, number }) => {
            const eff = getEffectiveTime(solve);
            const isPb = summary.pbSolveId === solve.id;
            return (
              <div
                key={solve.id}
                className={`group flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border transition cursor-pointer ${
                  t.isNight
                    ? 'bg-[#1D2530]/60 border-[#313E4E] hover:border-[#6E8F6A]/60'
                    : 'bg-[#FFFDF9]/75 border-[#E6DBC8] hover:border-[#6E8F6A]/60'
                }`}
                onClick={() => onSelectSolve(solve, number)}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`font-timer text-[11px] w-6 ${t.textMuted}`}>#{number}</span>
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`font-timer text-sm font-bold ${
                        solve.penalty === 'DNF'
                          ? 'text-[#D95F59]'
                          : isPb
                          ? 'text-[#6E8F6A]'
                          : t.textPrimary
                      }`}
                    >
                      {formatTime(eff, precision)}
                      {solve.penalty === '+2' && <span className="text-[#E09F7D] text-xs">+</span>}
                    </span>
                    {isPb && <Sparkles className="w-3.5 h-3.5 text-[#E9C46A]" />}
                  </div>
                  {solve.comment && (
                    <span
                      className={`text-[11px] truncate max-w-[90px] italic ${t.textMuted}`}
                      title={solve.comment}
                    >
                      “{solve.comment}”
                    </span>
                  )}
                </div>

                {/* Quick penalty / delete actions */}
                <div
                  className="flex items-center gap-1 opacity-80 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    onClick={() => onUpdatePenalty(solve.id, solve.penalty === '+2' ? 'OK' : '+2')}
                    className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold cursor-pointer ${
                      solve.penalty === '+2'
                        ? 'bg-[#E09F7D] text-white'
                        : `${t.isNight ? 'bg-[#2C3746] text-[#A8B4C2]' : 'bg-[#EFE7D8] text-[#7A6C5D]'}`
                    }`}
                  >
                    +2
                  </button>
                  <button
                    onClick={() => onUpdatePenalty(solve.id, solve.penalty === 'DNF' ? 'OK' : 'DNF')}
                    className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold cursor-pointer ${
                      solve.penalty === 'DNF'
                        ? 'bg-[#D95F59] text-white'
                        : `${t.isNight ? 'bg-[#2C3746] text-[#A8B4C2]' : 'bg-[#EFE7D8] text-[#7A6C5D]'}`
                    }`}
                  >
                    DNF
                  </button>
                  <button
                    onClick={() => onDeleteSolve(solve.id)}
                    className="p-1 rounded-md text-[#D95F59] hover:bg-[#D95F59]/15 cursor-pointer"
                    title="Xóa"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}
          {remainingCount > 0 && (
            <button
              onClick={() => setDisplayLimit((prev) => prev + 40)}
              className={`w-full py-2 rounded-xl border text-xs font-semibold cursor-pointer ${t.pill}`}
            >
              Xem thêm {Math.min(40, remainingCount)} lượt cũ hơn (còn {remainingCount} lượt)
            </button>
          )}
          </>
        )}
      </div>
    </aside>
  );
};
