import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  BookOpenCheck,
  Dumbbell,
  Moon,
  Settings as SettingsIcon,
  Sun,
  Timer as TimerIcon,
} from 'lucide-react';
import type { Penalty, PuzzleType, Session, Solve, TimerSettings } from './types/rubik';
import {
  createMockSessions,
  loadSessions,
  loadSettings,
  saveSessions,
  saveSettings,
} from './utils/storage';
import { generateScramble } from './utils/scrambleGenerator';
import { computeWcaSummary } from './utils/wcaStats';
import { getThemeClasses } from './utils/themeTokens';
import { playPbChime } from './utils/sound';
import { GhibliBackdrop } from './components/GhibliBackdrop';
import { SessionSidebar } from './components/SessionSidebar';
import { TimerView } from './components/TimerView';
import { AlgorithmTrainerView } from './components/AlgorithmTrainerView';
import { FloatingMusicPlayer } from './components/FloatingMusicPlayer';
import { SolveModal } from './components/SolveModal';
import { SettingsModal } from './components/SettingsModal';
import { TrainerModal } from './components/TrainerModal';

const AnalyticsDashboard = lazy(() => import('./components/AnalyticsDashboard'));

type ActiveTab = 'timer' | 'analytics' | 'trainer';

export function App() {
  const [{ sessions: initSessions, activeSessionId: initActiveId }] = useState(() => loadSessions());
  const [sessions, setSessions] = useState<Session[]>(initSessions);
  const [activeSessionId, setActiveSessionId] = useState<string>(initActiveId);
  const [settings, setSettings] = useState<TimerSettings>(() => loadSettings());

  const [activeTab, setActiveTab] = useState<ActiveTab>('timer');
  const [isZen, setIsZen] = useState(false);

  // Modals
  const [selectedSolveInfo, setSelectedSolveInfo] = useState<{
    solve: Solve;
    indexNumber: number;
  } | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [trainerOpen, setTrainerOpen] = useState(false);

  const activeSession = useMemo(
    () => sessions.find((s) => s.id === activeSessionId) ?? sessions[0],
    [sessions, activeSessionId]
  );

  // Scramble history stack per session
  const [scrambleHistory, setScrambleHistory] = useState<string[]>(() => [
    generateScramble(initSessions.find((s) => s.id === initActiveId)?.puzzle ?? '3x3x3'),
  ]);
  const [scrambleIndex, setScrambleIndex] = useState<number>(0);
  const [isScrambleLocked, setIsScrambleLocked] = useState<boolean>(false);

  const currentScramble = scrambleHistory[scrambleIndex] ?? generateScramble(activeSession.puzzle);

  const t = getThemeClasses(settings.theme);

  // Debounced auto-save to localStorage (with beforeunload flush so zero solves are lost)
  const sessionsRef = useRef(sessions);
  const activeSessionIdRef = useRef(activeSessionId);
  const settingsRef = useRef(settings);

  useEffect(() => {
    sessionsRef.current = sessions;
    activeSessionIdRef.current = activeSessionId;
    const tId = window.setTimeout(() => saveSessions(sessions, activeSessionId), 400);
    return () => window.clearTimeout(tId);
  }, [sessions, activeSessionId]);

  useEffect(() => {
    settingsRef.current = settings;
    const tId = window.setTimeout(() => saveSettings(settings), 400);
    return () => window.clearTimeout(tId);
  }, [settings]);

  useEffect(() => {
    const flushAll = () => {
      saveSessions(sessionsRef.current, activeSessionIdRef.current);
      saveSettings(settingsRef.current);
    };
    window.addEventListener('beforeunload', flushAll);
    return () => {
      flushAll();
      window.removeEventListener('beforeunload', flushAll);
    };
  }, []);

  const summary = useMemo(() => computeWcaSummary(activeSession.solves), [activeSession.solves]);

  const lastSolve =
    activeSession.solves.length > 0
      ? activeSession.solves[activeSession.solves.length - 1]
      : null;

  // Generate fresh scramble when puzzle changes or session switches
  const resetScrambleForPuzzle = useCallback((puzzle: PuzzleType) => {
    const fresh = generateScramble(puzzle);
    setScrambleHistory([fresh]);
    setScrambleIndex(0);
    setIsScrambleLocked(false);
  }, []);

  const handleNextScramble = useCallback(() => {
    if (isScrambleLocked) return;
    if (scrambleIndex < scrambleHistory.length - 1) {
      setScrambleIndex((i) => i + 1);
    } else {
      const next = generateScramble(activeSession.puzzle);
      setScrambleHistory((prev) => [...prev.slice(-25), next]);
      setScrambleIndex((prev) => Math.min(25, prev + 1));
    }
  }, [activeSession.puzzle, isScrambleLocked, scrambleHistory.length, scrambleIndex]);

  const handlePrevScramble = useCallback(() => {
    if (scrambleIndex > 0) {
      setScrambleIndex((i) => i - 1);
    }
  }, [scrambleIndex]);

  const handleSetCustomScramble = useCallback(
    (s: string) => {
      setScrambleHistory((prev) => [...prev.slice(0, scrambleIndex + 1), s]);
      setScrambleIndex((i) => i + 1);
    },
    [scrambleIndex]
  );

  // Session actions
  const handleSelectSession = (id: string) => {
    setActiveSessionId(id);
    const target = sessions.find((s) => s.id === id);
    if (target) resetScrambleForPuzzle(target.puzzle);
  };

  const handleCreateSession = (name: string, puzzle: PuzzleType) => {
    const created: Session = {
      id: `session-${Date.now()}`,
      name,
      puzzle,
      solves: [],
      createdAt: Date.now(),
    };
    setSessions((prev) => [...prev, created]);
    setActiveSessionId(created.id);
    resetScrambleForPuzzle(puzzle);
  };

  const handleRenameSession = (id: string, name: string) => {
    setSessions((prev) => prev.map((s) => (s.id === id ? { ...s, name } : s)));
  };

  const handleDuplicateSession = (id: string) => {
    const src = sessions.find((s) => s.id === id);
    if (!src) return;
    const dup: Session = {
      ...src,
      id: `session-dup-${Date.now()}`,
      name: `${src.name} (Bản sao)`,
      solves: src.solves.map((sv) => ({ ...sv, id: `${sv.id}-dup-${Date.now()}` })),
      createdAt: Date.now(),
    };
    setSessions((prev) => [...prev, dup]);
    setActiveSessionId(dup.id);
  };

  const handleDeleteSession = (id: string) => {
    if (sessions.length <= 1) return;
    const remaining = sessions.filter((s) => s.id !== id);
    setSessions(remaining);
    if (activeSessionId === id) {
      setActiveSessionId(remaining[0].id);
      resetScrambleForPuzzle(remaining[0].puzzle);
    }
  };

  const handleChangeSessionPuzzle = (id: string, puzzle: PuzzleType) => {
    setSessions((prev) => prev.map((s) => (s.id === id ? { ...s, puzzle } : s)));
    if (id === activeSessionId) resetScrambleForPuzzle(puzzle);
  };

  const handleClearSession = (id: string) => {
    setSessions((prev) => prev.map((s) => (s.id === id ? { ...s, solves: [] } : s)));
  };

  // Solve actions
  const handleCompleteSolve = useCallback(
    (timeMs: number, penalty: Penalty, phases?: number[]) => {
      const effective = penalty === 'DNF' ? Infinity : timeMs + (penalty === '+2' ? 2000 : 0);
      if (
        settings.soundEffects &&
        Number.isFinite(effective) &&
        (summary.pb === null || effective < summary.pb)
      ) {
        playPbChime();
      }

      const newSolve: Solve = {
        id: `solve-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timeMs,
        penalty,
        scramble: currentScramble,
        puzzle: activeSession.puzzle,
        timestamp: Date.now(),
        phases,
        splits: phases,
      };

      setSessions((prev) =>
        prev.map((s) =>
          s.id === activeSession.id ? { ...s, solves: [...s.solves, newSolve] } : s
        )
      );

      if (!isScrambleLocked) {
        const next = generateScramble(activeSession.puzzle);
        setScrambleHistory((prev) => [...prev.slice(-25), next]);
        setScrambleIndex((prev) => Math.min(25, prev + 1));
      }
    },
    [
      activeSession.id,
      activeSession.puzzle,
      currentScramble,
      isScrambleLocked,
      settings.soundEffects,
      summary.pb,
    ]
  );

  const handleUpdatePenalty = useCallback(
    (solveId: string, penalty: Penalty) => {
      setSessions((prev) =>
        prev.map((s) =>
          s.id === activeSession.id
            ? {
                ...s,
                solves: s.solves.map((sv) => (sv.id === solveId ? { ...sv, penalty } : sv)),
              }
            : s
        )
      );
      setSelectedSolveInfo((curr) =>
        curr && curr.solve.id === solveId
          ? { ...curr, solve: { ...curr.solve, penalty } }
          : curr
      );
    },
    [activeSession.id]
  );

  const handleUpdateComment = useCallback(
    (solveId: string, comment: string) => {
      setSessions((prev) =>
        prev.map((s) =>
          s.id === activeSession.id
            ? {
                ...s,
                solves: s.solves.map((sv) =>
                  sv.id === solveId ? { ...sv, comment: comment || undefined } : sv
                ),
              }
            : s
        )
      );
    },
    [activeSession.id]
  );

  const handleDeleteSolve = useCallback(
    (solveId: string) => {
      setSessions((prev) =>
        prev.map((s) =>
          s.id === activeSession.id
            ? { ...s, solves: s.solves.filter((sv) => sv.id !== solveId) }
            : s
        )
      );
    },
    [activeSession.id]
  );

  // Lock Tab key globally & auto-blur buttons/selects/checkboxes so Space always controls the timer
  useEffect(() => {
    const lockTabKey = (e: KeyboardEvent) => {
      if (e.key === 'Tab') {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    const blurNonTextControl = (el: EventTarget | null) => {
      if (!(el instanceof HTMLElement)) return;
      if (el.tagName === 'BUTTON' || el.tagName === 'A') {
        el.blur();
      } else if (el.tagName === 'INPUT') {
        const type = (el as HTMLInputElement).type;
        if (type === 'checkbox' || type === 'radio' || type === 'range' || type === 'button' || type === 'submit') {
          el.blur();
        }
      }
    };

    const onClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement | null)?.closest('button, a, input');
      if (target) {
        window.setTimeout(() => blurNonTextControl(target), 0);
      }
    };

    const onChange = (e: Event) => {
      const el = e.target;
      if (el instanceof HTMLSelectElement) {
        el.blur();
      }
    };

    window.addEventListener('keydown', lockTabKey, { capture: true });
    window.addEventListener('click', onClick);
    window.addEventListener('change', onChange);
    return () => {
      window.removeEventListener('keydown', lockTabKey, { capture: true });
      window.removeEventListener('click', onClick);
      window.removeEventListener('change', onChange);
    };
  }, []);

  // Global Alt+ shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (settingsOpen || trainerOpen || selectedSolveInfo) return;
      if (!e.altKey) return;

      const k = e.key.toLowerCase();
      if (k === 'n') {
        e.preventDefault();
        handleNextScramble();
      } else if (k === 'p') {
        e.preventDefault();
        handlePrevScramble();
      } else if (k === '2' && lastSolve) {
        e.preventDefault();
        handleUpdatePenalty(lastSolve.id, lastSolve.penalty === '+2' ? 'OK' : '+2');
      } else if (k === 'd' && lastSolve) {
        e.preventDefault();
        handleUpdatePenalty(lastSolve.id, lastSolve.penalty === 'DNF' ? 'OK' : 'DNF');
      } else if (k === 'z' && lastSolve) {
        e.preventDefault();
        handleDeleteSolve(lastSolve.id);
      } else if (k === 'i') {
        e.preventDefault();
        setSettings((prev) => ({ ...prev, inspectionEnabled: !prev.inspectionEnabled }));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleDeleteSolve,
    handleNextScramble,
    handlePrevScramble,
    handleUpdatePenalty,
    lastSolve,
    selectedSolveInfo,
    settingsOpen,
    trainerOpen,
  ]);

  const anyModalOpen = useCallback(
    () => settingsOpen || trainerOpen || Boolean(selectedSolveInfo),
    [selectedSolveInfo, settingsOpen, trainerOpen]
  );

  return (
    <div className={`min-h-screen flex flex-col relative ${t.textPrimary}`}>
      <GhibliBackdrop
        theme={settings.theme}
        isZen={isZen}
        showParticles={settings.floatingParticles}
      />

      {/* Top Navigation Bar (smoothly fades out in Zen Mode) */}
      <header
        className={`w-full max-w-7xl mx-auto px-4 pt-4 pb-2 transition-opacity duration-150 ${
          isZen ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
      >
        <div
          className={`rounded-2xl border px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 ${t.card}`}
        >
          {/* Brand */}
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#6E8F6A] flex items-center justify-center shadow-sm">
              <div className="grid grid-cols-2 gap-0.5 w-5 h-5">
                <span className="rounded-[2px] bg-[#FAF6EE]" />
                <span className="rounded-[2px] bg-[#F2CC59]" />
                <span className="rounded-[2px] bg-[#8FB6C4]" />
                <span className="rounded-[2px] bg-[#E09F7D]" />
              </div>
            </div>
            <div>
              <h1 className="font-display font-bold text-base sm:text-lg leading-tight">
                Komorebi Cube
              </h1>
              <p className={`text-[11px] leading-none ${t.textMuted}`}>
                Rubik Timer & Chuyên Gia Phân Tích
              </p>
            </div>
          </div>

          {/* Center Tabs */}
          <nav
            className={`flex items-center gap-1 p-1 rounded-xl border ${
              t.isNight ? 'bg-[#1A222D] border-[#344252]' : 'bg-[#F0E7D8] border-[#DFD2BE]'
            }`}
          >
            <button
              onClick={() => setActiveTab('timer')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition cursor-pointer ${
                activeTab === 'timer'
                  ? 'bg-[#6E8F6A] text-white shadow-sm'
                  : `${t.textMuted} hover:opacity-80`
              }`}
            >
              <TimerIcon className="w-4 h-4" />
              Bấm Giờ
            </button>
            <button
              onClick={() => setActiveTab('analytics')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition cursor-pointer ${
                activeTab === 'analytics'
                  ? 'bg-[#6E8F6A] text-white shadow-sm'
                  : `${t.textMuted} hover:opacity-80`
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              Góc Phân Tích
            </button>
            <button
              onClick={() => setActiveTab('trainer')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition cursor-pointer ${
                activeTab === 'trainer'
                  ? 'bg-[#6E8F6A] text-white shadow-sm'
                  : `${t.textMuted} hover:opacity-80`
              }`}
            >
              <BookOpenCheck className="w-4 h-4" />
              Luyện Công Thức
            </button>
          </nav>

          {/* Right Utilities */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setTrainerOpen(true)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition cursor-pointer ${t.pill}`}
              title="Metronome & Thuật toán OLL/PLL"
            >
              <Dumbbell className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Luyện tập</span>
            </button>
            <button
              onClick={() =>
                setSettings((prev) => ({
                  ...prev,
                  theme: prev.theme === 'day' ? 'night' : 'day',
                }))
              }
              className={`p-2 rounded-xl border transition cursor-pointer ${t.pill}`}
              title={settings.theme === 'day' ? 'Chế độ Đom đóm (Ban đêm)' : 'Chế độ Màu nước (Ban ngày)'}
            >
              {settings.theme === 'day' ? (
                <Moon className="w-4 h-4 text-[#6E8F6A]" />
              ) : (
                <Sun className="w-4 h-4 text-[#E9C46A]" />
              )}
            </button>
            <button
              onClick={() => setSettingsOpen(true)}
              className={`p-2 rounded-xl border transition cursor-pointer ${t.pill}`}
              title="Cài đặt & Sao lưu"
            >
              <SettingsIcon className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="w-full max-w-7xl mx-auto px-4 py-3 flex-1 flex flex-col">
        {activeTab === 'timer' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 flex-1 items-stretch">
            {/* Left Sidebar (fades in Zen Mode) */}
            <div
              className={`lg:col-span-4 xl:col-span-3 order-2 lg:order-1 transition-opacity duration-150 ${
                isZen ? 'opacity-0 pointer-events-none' : 'opacity-100'
              }`}
            >
              <SessionSidebar
                sessions={sessions}
                activeSession={activeSession}
                summary={summary}
                theme={settings.theme}
                precision={settings.precision}
                onSelectSession={handleSelectSession}
                onCreateSession={handleCreateSession}
                onRenameSession={handleRenameSession}
                onDuplicateSession={handleDuplicateSession}
                onDeleteSession={handleDeleteSession}
                onChangeSessionPuzzle={handleChangeSessionPuzzle}
                onSelectSolve={(solve, indexNumber) =>
                  setSelectedSolveInfo({ solve, indexNumber })
                }
                onUpdatePenalty={handleUpdatePenalty}
                onDeleteSolve={handleDeleteSolve}
                onClearSession={handleClearSession}
              />
            </div>

            {/* Center/Right Timer Stage */}
            <div className="lg:col-span-8 xl:col-span-9 order-1 lg:order-2 flex flex-col justify-between">
              <TimerView
                puzzle={activeSession.puzzle}
                scramble={currentScramble}
                canGoPrevScramble={scrambleIndex > 0}
                isScrambleLocked={isScrambleLocked}
                settings={settings}
                lastSolve={lastSolve}
                summary={summary}
                isZen={isZen}
                onZenChange={setIsZen}
                onNextScramble={handleNextScramble}
                onPrevScramble={handlePrevScramble}
                onSetCustomScramble={handleSetCustomScramble}
                onToggleLockScramble={() => setIsScrambleLocked((v) => !v)}
                onCompleteSolve={handleCompleteSolve}
                onUpdateLastPenalty={(p) => lastSolve && handleUpdatePenalty(lastSolve.id, p)}
                onDeleteLastSolve={() => lastSolve && handleDeleteSolve(lastSolve.id)}
                onToggleInspection={() =>
                  setSettings((prev) => ({
                    ...prev,
                    inspectionEnabled: !prev.inspectionEnabled,
                  }))
                }
                onCyclePhasesCount={() =>
                  setSettings((prev) => ({
                    ...prev,
                    phasesCount: prev.phasesCount === 1 ? 4 : prev.phasesCount === 4 ? 2 : 1,
                  }))
                }
                onTogglePreviewMode={() =>
                  setSettings((prev) => ({
                    ...prev,
                    previewMode: prev.previewMode === '2d' ? '3d' : '2d',
                  }))
                }
                onOpenModalCheck={anyModalOpen}
              />
            </div>
          </div>
        ) : activeTab === 'analytics' ? (
          <div className="space-y-4 pb-8">
            {/* Session picker bar inside Analytics */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className={`text-xs font-semibold ${t.textMuted}`}>Đang phân tích phiên:</span>
                <select
                  value={activeSession.id}
                  onChange={(e) => handleSelectSession(e.target.value)}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-bold outline-none cursor-pointer ${t.input}`}
                >
                  {sessions.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.puzzle} • {s.solves.length} lượt)
                    </option>
                  ))}
                </select>
              </div>
              <button
                onClick={() => setActiveTab('timer')}
                className={`px-3.5 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${t.pill}`}
              >
                ← Quay lại Bấm giờ
              </button>
            </div>

            <Suspense
              fallback={
                <div className={`rounded-2xl border p-8 text-center text-xs ${t.card} ${t.textMuted}`}>
                  Đang mở Sổ Tay Chuyên Gia Phân Tích...
                </div>
              }
            >
              <AnalyticsDashboard
                session={activeSession}
                summary={summary}
                theme={settings.theme}
                precision={settings.precision}
                onSelectSolve={(solve, indexNumber) =>
                  setSelectedSolveInfo({ solve, indexNumber })
                }
              />
            </Suspense>
          </div>
        ) : (
          <AlgorithmTrainerView
            settings={settings}
            onSendToMainTimer={(setupScramble) => {
              handleSetCustomScramble(setupScramble);
              setActiveTab('timer');
            }}
            onOpenModalCheck={anyModalOpen}
          />
        )}
      </main>

      {/* Modals */}
      {selectedSolveInfo && (
        <SolveModal
          solve={selectedSolveInfo.solve}
          indexNumber={selectedSolveInfo.indexNumber}
          theme={settings.theme}
          precision={settings.precision}
          onClose={() => setSelectedSolveInfo(null)}
          onUpdatePenalty={handleUpdatePenalty}
          onUpdateComment={handleUpdateComment}
          onDeleteSolve={handleDeleteSolve}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          settings={settings}
          sessions={sessions}
          activeSession={activeSession}
          onUpdateSettings={(patch) => setSettings((prev) => ({ ...prev, ...patch }))}
          onImportSessions={(imported) => {
            setSessions((prev) => [...prev, ...imported]);
            if (imported[0]) {
              setActiveSessionId(imported[0].id);
              resetScrambleForPuzzle(imported[0].puzzle);
            }
          }}
          onResetMockData={() => {
            const fresh = createMockSessions();
            setSessions(fresh);
            setActiveSessionId(fresh[0].id);
            resetScrambleForPuzzle(fresh[0].puzzle);
          }}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {trainerOpen && (
        <TrainerModal
          theme={settings.theme}
          onPracticeScramble={(setupScramble) => {
            handleSetCustomScramble(setupScramble);
            setActiveTab('timer');
          }}
          onClose={() => setTrainerOpen(false)}
        />
      )}

      {/* Persistent Floating Mini Music Player (continues playing across tabs and during Zen solves) */}
      <FloatingMusicPlayer theme={settings.theme} isZen={isZen} />
    </div>
  );
}

export default App;
