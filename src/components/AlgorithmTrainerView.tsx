import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Brain,
  Copy,
  Disc,
  Eye,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Search,
  Send,
  Shuffle,
  Sparkles,
  Star,
  Trash2,
  Zap,
} from 'lucide-react';
import {
  CFOP_CASES,
  countMoves,
  invertAlgorithm,
  type CfopCase,
  type CfopCategory,
} from '../data/cfopAlgorithms';
import type { TimerSettings } from '../types/rubik';
import { getThemeClasses } from '../utils/themeTokens';
import { computeTrimmedAverage, formatTime } from '../utils/wcaStats';
import {
  formatNextReviewLabel,
  isDueForReview,
  rateSrsCard,
  type SrsCardState,
  type SrsRating,
} from '../utils/srsEngine';
import { playMetronomeTick, playPbChime } from '../utils/sound';
import { CfopCaseDiagram } from './CfopCaseDiagram';
import { TwoSidedPllQuiz } from './TwoSidedPllQuiz';

interface Props {
  settings: TimerSettings;
  onSendToMainTimer: (scramble: string) => void;
  onOpenModalCheck: () => boolean;
}

type CategoryFilter = 'all' | CfopCategory | 'two-look' | 'due-today' | 'favorites';
type TrainerSubView = 'library' | 'pll-2side';
type DrillPhase = 'idle' | 'holding' | 'running';
type HoldStage = 'brown' | 'gold' | 'green';

interface DrillStorage {
  timesByCase: Record<string, number[]>; // ms array oldest -> newest
  favorites: string[];
  customAlgs: Record<string, string[]>;
  selectedAlgIdx: Record<string, number>;
}

const DRILL_STORAGE_KEY = 'komorebi_cube_cfop_drill_v1';
const SRS_STORAGE_KEY = 'komorebi_cube_srs_v1';

function loadSrsStorage(): Record<string, SrsCardState> {
  try {
    const raw = localStorage.getItem(SRS_STORAGE_KEY);
    if (raw) return JSON.parse(raw) as Record<string, SrsCardState>;
  } catch {
    // ignore
  }
  return {};
}

function loadDrillStorage(): DrillStorage {
  try {
    const raw = localStorage.getItem(DRILL_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DrillStorage>;
      return {
        timesByCase: parsed.timesByCase ?? {},
        favorites: parsed.favorites ?? [],
        customAlgs: parsed.customAlgs ?? {},
        selectedAlgIdx: parsed.selectedAlgIdx ?? {},
      };
    }
  } catch {
    // ignore
  }
  return { timesByCase: {}, favorites: [], customAlgs: {}, selectedAlgIdx: {} };
}

export const AlgorithmTrainerView: React.FC<Props> = ({
  settings,
  onSendToMainTimer,
  onOpenModalCheck,
}) => {
  const t = getThemeClasses(settings.theme);

  const [drillData, setDrillData] = useState<DrillStorage>(() => loadDrillStorage());
  const [srsMap, setSrsMap] = useState<Record<string, SrsCardState>>(() => loadSrsStorage());
  const [nowTick, setNowTick] = useState<number>(() => Date.now());
  const [subView, setSubView] = useState<TrainerSubView>('library');
  const [category, setCategory] = useState<CategoryFilter>('oll');
  const [subGroup, setSubGroup] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [selectedCaseId, setSelectedCaseId] = useState<string>('oll-27');
  const [quizMode, setQuizMode] = useState<boolean>(false);
  const [quizRevealed, setQuizRevealed] = useState<boolean>(false);

  // Setup & Custom alg UI
  const [randomAuf, setRandomAuf] = useState(false);
  const [aufOffset, setAufOffset] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [addingCustom, setAddingCustom] = useState(false);
  const [customAlgInput, setCustomAlgInput] = useState('');

  // Metronome
  const [bpm, setBpm] = useState(160);
  const [metroRunning, setMetroRunning] = useState(false);

  // Drill Timer State
  const [drillPhase, setDrillPhase] = useState<DrillPhase>('idle');
  const [holdStage, setHoldStage] = useState<HoldStage>('brown');
  const [isCooldown, setIsCooldown] = useState(false);
  const [pbFlash, setPbFlash] = useState(false);

  const drillPhaseRef = useRef<DrillPhase>('idle');
  const timerTextRef = useRef<HTMLSpanElement>(null);
  const holdReadyRef = useRef(false);
  const holdTimersRef = useRef<number[]>([]);
  const startPerfRef = useRef(0);
  const rafRef = useRef(0);
  const justStoppedRef = useRef(false);
  const cooldownUntilRef = useRef(0);
  const cooldownTimerRef = useRef(0);

  // Debounced persist drill & SRS storage
  const drillDataRef = useRef(drillData);
  const srsMapRef = useRef(srsMap);
  useEffect(() => {
    drillDataRef.current = drillData;
    const tId = window.setTimeout(() => {
      try {
        localStorage.setItem(DRILL_STORAGE_KEY, JSON.stringify(drillData));
      } catch {
        // ignore
      }
    }, 350);
    return () => window.clearTimeout(tId);
  }, [drillData]);

  useEffect(() => {
    srsMapRef.current = srsMap;
    const tId = window.setTimeout(() => {
      try {
        localStorage.setItem(SRS_STORAGE_KEY, JSON.stringify(srsMap));
      } catch {
        // ignore
      }
    }, 350);
    return () => window.clearTimeout(tId);
  }, [srsMap]);

  useEffect(() => {
    const flush = () => {
      try {
        localStorage.setItem(DRILL_STORAGE_KEY, JSON.stringify(drillDataRef.current));
        localStorage.setItem(SRS_STORAGE_KEY, JSON.stringify(srsMapRef.current));
      } catch {
        // ignore
      }
    };
    window.addEventListener('beforeunload', flush);
    return () => {
      flush();
      window.removeEventListener('beforeunload', flush);
    };
  }, []);

  // Metronome loop
  useEffect(() => {
    if (!metroRunning) return;
    let beat = 0;
    const id = window.setInterval(() => {
      playMetronomeTick(beat % 4 === 0);
      beat++;
    }, Math.round(60000 / bpm));
    return () => window.clearInterval(id);
  }, [metroRunning, bpm]);

  // Cleanup RAF & timers
  useEffect(() => {
    return () => {
      cancelAnimationFrame(rafRef.current);
      holdTimersRef.current.forEach((id) => window.clearTimeout(id));
      window.clearTimeout(cooldownTimerRef.current);
    };
  }, []);

  const dueCount = useMemo(() => {
    return CFOP_CASES.filter((c) => isDueForReview(srsMap[c.id], nowTick)).length;
  }, [srsMap, nowTick]);

  // Category & Sub-groups
  const availableGroups = useMemo(() => {
    const base =
      category === 'all'
        ? CFOP_CASES
        : category === 'two-look'
        ? CFOP_CASES.filter((c) => c.isTwoLook)
        : category === 'due-today'
        ? CFOP_CASES.filter((c) => isDueForReview(srsMap[c.id], nowTick))
        : category === 'favorites'
        ? CFOP_CASES.filter((c) => drillData.favorites.includes(c.id))
        : CFOP_CASES.filter((c) => c.type === category);

    return Array.from(new Set(base.map((c) => c.group)));
  }, [category, drillData.favorites, srsMap, nowTick]);

  const filteredCases = useMemo(() => {
    const q = search.trim().toLowerCase();
    return CFOP_CASES.filter((c) => {
      if (category === 'two-look' && !c.isTwoLook) return false;
      if (category === 'due-today' && !isDueForReview(srsMap[c.id], nowTick)) return false;
      if (category === 'favorites' && !drillData.favorites.includes(c.id)) return false;
      if (
        category !== 'all' &&
        category !== 'two-look' &&
        category !== 'due-today' &&
        category !== 'favorites' &&
        c.type !== category
      ) {
        return false;
      }
      if (subGroup !== 'ALL' && c.group !== subGroup) return false;

      if (!q) return true;
      const custom = drillData.customAlgs[c.id] || [];
      return (
        c.title.toLowerCase().includes(q) ||
        c.group.toLowerCase().includes(q) ||
        c.moves.some((m) => m.toLowerCase().includes(q)) ||
        custom.some((m) => m.toLowerCase().includes(q))
      );
    });
  }, [category, subGroup, search, drillData.favorites, drillData.customAlgs, srsMap, nowTick]);

  const selectedCase: CfopCase = useMemo(() => {
    return CFOP_CASES.find((c) => c.id === selectedCaseId) ?? CFOP_CASES[0];
  }, [selectedCaseId]);

  const allCaseAlgs = useMemo(() => {
    const custom = drillData.customAlgs[selectedCase.id] || [];
    return [...selectedCase.moves, ...custom];
  }, [selectedCase, drillData.customAlgs]);

  const activeAlgIdx = Math.min(
    drillData.selectedAlgIdx[selectedCase.id] ?? 0,
    Math.max(0, allCaseAlgs.length - 1)
  );
  const activeAlg = allCaseAlgs[activeAlgIdx] ?? selectedCase.moves[0];

  const baseSetup = useMemo(() => invertAlgorithm(activeAlg), [activeAlg]);
  const displaySetup = randomAuf && aufOffset ? `${baseSetup} ${aufOffset}` : baseSetup;

  const rollAuf = useCallback(() => {
    const opts = ['', 'U', "U'", 'U2'];
    setAufOffset(opts[Math.floor(Math.random() * opts.length)]);
  }, []);

  // Case drill statistics
  const caseTimes = useMemo(
    () => drillData.timesByCase[selectedCase.id] || [],
    [drillData.timesByCase, selectedCase.id]
  );

  const caseStats = useMemo(() => {
    if (caseTimes.length === 0) {
      return { pb: null, mean: null, ao5: null, bestTps: null, meanTps: null };
    }
    const pb = Math.min(...caseTimes);
    const mean = caseTimes.reduce((a, b) => a + b, 0) / caseTimes.length;
    const ao5 = caseTimes.length >= 5 ? computeTrimmedAverage(caseTimes.slice(-5)) : null;
    const moves = countMoves(activeAlg);
    const bestTps = pb > 0 ? moves / (pb / 1000) : null;
    const meanTps = mean > 0 ? moves / (mean / 1000) : null;
    return { pb, mean, ao5, bestTps, meanTps };
  }, [caseTimes, activeAlg]);

  const setDrillPhaseSync = useCallback((next: DrillPhase) => {
    drillPhaseRef.current = next;
    setDrillPhase(next);
  }, []);

  const clearHoldTimers = () => {
    holdTimersRef.current.forEach((id) => window.clearTimeout(id));
    holdTimersRef.current = [];
  };

  const startDrillLoop = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    startPerfRef.current = performance.now();
    const tick = () => {
      if (drillPhaseRef.current !== 'running') return;
      const now = performance.now();
      if (timerTextRef.current) {
        timerTextRef.current.textContent = formatTime(
          now - startPerfRef.current,
          settings.precision
        );
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }, [settings.precision]);

  const stopDrill = useCallback(() => {
    const totalMs = Math.max(10, Math.round(performance.now() - startPerfRef.current));
    cancelAnimationFrame(rafRef.current);
    setDrillPhaseSync('idle');
    justStoppedRef.current = true;

    // 600ms drill cooldown prevents double-Space bounce while staying fast for fingertrick reps
    cooldownUntilRef.current = performance.now() + 600;
    setIsCooldown(true);
    window.clearTimeout(cooldownTimerRef.current);
    cooldownTimerRef.current = window.setTimeout(() => setIsCooldown(false), 600);

    const prevPb = caseStats.pb;
    if (prevPb === null || totalMs < prevPb) {
      setPbFlash(true);
      if (settings.soundEffects) playPbChime();
      window.setTimeout(() => setPbFlash(false), 2400);
    }

    setDrillData((prev) => ({
      ...prev,
      timesByCase: {
        ...prev.timesByCase,
        [selectedCase.id]: [...(prev.timesByCase[selectedCase.id] || []), totalMs],
      },
    }));

    if (randomAuf) rollAuf();
  }, [caseStats.pb, randomAuf, rollAuf, selectedCase.id, setDrillData, setDrillPhaseSync, settings.soundEffects]);

  const beginHolding = useCallback(() => {
    if (drillPhaseRef.current === 'holding') return;
    setDrillPhaseSync('holding');
    // Use snappy 150ms–300ms hold delay for algorithm drills
    const delay = Math.min(settings.holdDelayMs, 300);
    holdReadyRef.current = delay === 0;
    if (delay === 0) {
      setHoldStage('green');
      return;
    }

    setHoldStage('brown');
    clearHoldTimers();
    const t1 = window.setTimeout(() => {
      if (drillPhaseRef.current === 'holding') setHoldStage('gold');
    }, Math.round(delay * 0.45));
    const t2 = window.setTimeout(() => {
      if (drillPhaseRef.current === 'holding') {
        holdReadyRef.current = true;
        setHoldStage('green');
      }
    }, delay);
    holdTimersRef.current.push(t1, t2);
  }, [setDrillPhaseSync, settings.holdDelayMs]);

  const releaseHold = useCallback(() => {
    if (drillPhaseRef.current !== 'holding') return;
    clearHoldTimers();
    if (holdReadyRef.current) {
      setDrillPhaseSync('running');
      startDrillLoop();
    } else {
      setDrillPhaseSync('idle');
    }
  }, [setDrillPhaseSync, startDrillLoop]);

  const pickRandomQuizCase = useCallback(
    (updatedMap?: Record<string, SrsCardState>) => {
      const map = updatedMap ?? srsMap;
      const now = Date.now();
      const pool = filteredCases.length > 0 ? filteredCases : CFOP_CASES;
      // Prioritize cases that are already started and due, then any due case in pool
      const dueReviewed = pool.filter((c) => map[c.id] && map[c.id].nextReview <= now);
      const dueAny = pool.filter((c) => isDueForReview(map[c.id], now));
      const source = dueReviewed.length > 0 ? dueReviewed : dueAny.length > 0 ? dueAny : pool;
      const others = source.filter((c) => c.id !== selectedCaseId);
      const pickList = others.length > 0 ? others : source;
      const chosen = pickList[Math.floor(Math.random() * pickList.length)];
      if (chosen) {
        setSelectedCaseId(chosen.id);
        setQuizRevealed(false);
      }
    },
    [filteredCases, selectedCaseId, srsMap]
  );

  const handleRateSrs = useCallback(
    (rating: SrsRating) => {
      const now = Date.now();
      const nextCard = rateSrsCard(srsMap[selectedCase.id], rating, now);
      const nextMap = { ...srsMap, [selectedCase.id]: nextCard };
      setSrsMap(nextMap);
      setNowTick(now);
      if (quizMode) {
        pickRandomQuizCase(nextMap);
      }
    },
    [pickRandomQuizCase, quizMode, selectedCase.id, srsMap]
  );

  // Spacebar + SRS 1/2/3 capture listener for the Fingertrick Drill Timer
  useEffect(() => {
    if (subView !== 'library') return;

    const isEditableTarget = (target: HTMLElement | null) => {
      if (!target) return false;
      if (target.tagName === 'TEXTAREA' || target.isContentEditable) return true;
      if (target.tagName === 'INPUT') {
        const type = (target as HTMLInputElement).type;
        return type !== 'checkbox' && type !== 'radio' && type !== 'range' && type !== 'button' && type !== 'submit';
      }
      return false;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (onOpenModalCheck()) return;
      if (isEditableTarget(e.target as HTMLElement | null)) return;

      // SRS quick hotkeys 1 / 2 / 3 when idle
      if (drillPhaseRef.current === 'idle' && !e.repeat && !e.altKey && !e.ctrlKey) {
        if (e.key === '1' || e.key === '2' || e.key === '3') {
          if (!quizMode || quizRevealed) {
            e.preventDefault();
            handleRateSrs(Number(e.key) as SrsRating);
            return;
          }
        }
      }

      if (e.code === 'Escape' && drillPhaseRef.current === 'holding') {
        e.preventDefault();
        clearHoldTimers();
        setDrillPhaseSync('idle');
        return;
      }

      if (drillPhaseRef.current === 'running') {
        if (!e.repeat) {
          e.preventDefault();
          e.stopPropagation();
          stopDrill();
        }
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        e.stopPropagation();
        if (document.activeElement instanceof HTMLElement && document.activeElement !== document.body) {
          document.activeElement.blur();
        }
        if (e.repeat || justStoppedRef.current) return;
        if (drillPhaseRef.current === 'idle') {
          if (performance.now() < cooldownUntilRef.current) return;
          beginHolding();
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (onOpenModalCheck()) return;
      if (isEditableTarget(e.target as HTMLElement | null)) return;

      if (e.code === 'Space') {
        e.preventDefault();
        e.stopPropagation();
        justStoppedRef.current = false;
        if (drillPhaseRef.current === 'holding') {
          releaseHold();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown, { capture: true });
    window.addEventListener('keyup', onKeyUp, { capture: true });
    return () => {
      window.removeEventListener('keydown', onKeyDown, { capture: true });
      window.removeEventListener('keyup', onKeyUp, { capture: true });
    };
  }, [
    beginHolding,
    handleRateSrs,
    onOpenModalCheck,
    quizMode,
    quizRevealed,
    releaseHold,
    setDrillPhaseSync,
    stopDrill,
    subView,
  ]);

  // Touch-only pad handlers (ignore mouse clicks!)
  const handlePadPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse') return;
    if (drillPhaseRef.current === 'running') {
      stopDrill();
      return;
    }
    if (drillPhaseRef.current === 'idle') {
      if (performance.now() < cooldownUntilRef.current) return;
      justStoppedRef.current = false;
      beginHolding();
    }
  };

  const handlePadPointerUp = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse') return;
    justStoppedRef.current = false;
    if (drillPhaseRef.current === 'holding') {
      releaseHold();
    }
  };

  const toggleFavorite = (id: string) => {
    setDrillData((prev) => {
      const exists = prev.favorites.includes(id);
      return {
        ...prev,
        favorites: exists ? prev.favorites.filter((f) => f !== id) : [...prev.favorites, id],
      };
    });
  };

  const handleAddCustomAlg = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customAlgInput.trim().replace(/\s+/g, ' ');
    if (!cleaned) return;
    setDrillData((prev) => {
      const existing = prev.customAlgs[selectedCase.id] || [];
      const nextCustom = [...existing, cleaned];
      const newIdx = selectedCase.moves.length + nextCustom.length - 1;
      return {
        ...prev,
        customAlgs: { ...prev.customAlgs, [selectedCase.id]: nextCustom },
        selectedAlgIdx: { ...prev.selectedAlgIdx, [selectedCase.id]: newIdx },
      };
    });
    setCustomAlgInput('');
    setAddingCustom(false);
  };

  const copyText = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1400);
  };

  const latestTime = caseTimes.length > 0 ? caseTimes[caseTimes.length - 1] : null;

  const getTimerColor = () => {
    if (drillPhase === 'holding') {
      if (holdStage === 'brown') return settings.theme === 'night' ? 'text-[#E09F7D]' : 'text-[#A67B5B]';
      if (holdStage === 'gold') return 'text-[#E9C46A]';
      return settings.theme === 'night' ? 'text-[#81C784]' : 'text-[#4F8A5B]';
    }
    return t.textPrimary;
  };

  const isFav = drillData.favorites.includes(selectedCase.id);

  return (
    <div className="space-y-4 pb-8">
      {/* Top Category, SRS, Quiz & Search Filter Bar */}
      <div className={`rounded-2xl border p-4 space-y-3 ${t.card}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'f2l', label: 'F2L (41)' },
                { id: 'oll', label: 'OLL (57)' },
                { id: 'pll', label: 'PLL (21)' },
                { id: 'two-look', label: '2-Look Cơ Bản' },
                { id: 'due-today', label: `Ôn tập hôm nay (${dueCount})` },
                { id: 'favorites', label: `Yêu thích (${drillData.favorites.length})` },
                { id: 'all', label: 'Tất cả (119)' },
              ] as { id: CategoryFilter; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  setSubView('library');
                  setCategory(tab.id);
                  setSubGroup('ALL');
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  subView === 'library' && category === tab.id
                    ? 'bg-[#6E8F6A] text-white border-[#6E8F6A]'
                    : t.pill
                }`}
              >
                {tab.label}
              </button>
            ))}

            <button
              onClick={() =>
                setSubView((v) => (v === 'pll-2side' ? 'library' : 'pll-2side'))
              }
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                subView === 'pll-2side' ? 'bg-[#8FB6C4] text-[#1E2631] border-[#8FB6C4]' : t.pill
              }`}
              title="Luyện nhận diện PLL chỉ nhìn đúng 2 mặt Trước + Phải"
            >
              <Eye className="w-3.5 h-3.5" />
              Nhận diện PLL 2 mặt
            </button>
          </div>

          {subView === 'library' && (
            <button
              onClick={() => {
                if (!quizMode) {
                  setQuizMode(true);
                  pickRandomQuizCase();
                } else {
                  setQuizMode(false);
                  setQuizRevealed(false);
                }
              }}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                quizMode ? 'bg-[#E09F7D] text-white border-[#E09F7D]' : t.pill
              }`}
              title="Ẩn công thức, tự chọn ngẫu nhiên 1 case đến hạn để kiểm tra trí nhớ"
            >
              <Shuffle className="w-3.5 h-3.5" />
              {quizMode ? 'Đang bật Quiz Random' : 'Quiz Random (SRS)'}
            </button>
          )}
        </div>

        {subView === 'library' && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className={`w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 ${t.textMuted}`} />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm tên case (Sune, Jb, #20) hoặc công thức..."
                className={`w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border outline-none ${t.input}`}
              />
            </div>
            <select
              value={subGroup}
              onChange={(e) => setSubGroup(e.target.value)}
              className={`px-2.5 py-1.5 text-xs rounded-xl border font-semibold outline-none cursor-pointer ${t.input}`}
            >
              <option value="ALL">Mọi nhóm ({filteredCases.length})</option>
              {availableGroups.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {subView === 'pll-2side' ? (
        <TwoSidedPllQuiz theme={settings.theme} />
      ) : (
      /* Main Split Workspace: Case Library (left) + Practice & Timer (right) */
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Case Browser List */}
        <div className={`lg:col-span-5 xl:col-span-4 rounded-2xl border p-3 space-y-2 ${t.card}`}>
          <div className="flex items-center justify-between px-1">
            <span className={`text-xs font-bold uppercase tracking-wider ${t.textMuted}`}>
              Danh sách trường hợp ({filteredCases.length})
            </span>
          </div>

          <div className="overflow-y-auto pr-1 space-y-2 max-h-[340px] lg:max-h-[640px]">
            {filteredCases.length === 0 ? (
              <div className={`text-center py-8 text-xs ${t.textMuted}`}>
                Không tìm thấy trường hợp nào phù hợp.
              </div>
            ) : (
              filteredCases.map((c) => {
                const isSelected = c.id === selectedCase.id;
                const cFav = drillData.favorites.includes(c.id);
                const cTimes = drillData.timesByCase[c.id] || [];
                const cPb = cTimes.length > 0 ? Math.min(...cTimes) : null;
                const cIdx = drillData.selectedAlgIdx[c.id] ?? 0;
                const cAlg = [...c.moves, ...(drillData.customAlgs[c.id] || [])][cIdx] ?? c.moves[0];

                return (
                  <div
                    key={c.id}
                    onClick={() => setSelectedCaseId(c.id)}
                    className={`flex items-center gap-3 p-2.5 rounded-xl border transition cursor-pointer ${
                      isSelected
                        ? t.isNight
                          ? 'bg-[#2F3E4E] border-[#6E8F6A]'
                          : 'bg-[#EEF4EB] border-[#6E8F6A]'
                        : t.isNight
                        ? 'bg-[#1D2530] border-[#313E4E] hover:border-[#6E8F6A]/60'
                        : 'bg-[#FFFDF9] border-[#E6DBC8] hover:border-[#6E8F6A]/60'
                    }`}
                  >
                    <div className="shrink-0">
                      <CfopCaseDiagram
                        type={c.type}
                        setup={invertAlgorithm(cAlg)}
                        theme={settings.theme}
                        size="sm"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className={`text-xs font-bold truncate ${t.textPrimary}`}>
                          {c.title}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          {cPb !== null && (
                            <span className="font-timer text-[11px] font-bold text-[#6E8F6A]">
                              {formatTime(cPb, settings.precision)}s
                            </span>
                          )}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleFavorite(c.id);
                            }}
                            className="p-0.5 cursor-pointer"
                            title="Đánh dấu yêu thích"
                          >
                            <Star
                              className={`w-3.5 h-3.5 ${
                                cFav ? 'fill-[#E9C46A] text-[#E9C46A]' : t.textMuted
                              }`}
                            />
                          </button>
                        </div>
                      </div>
                      <div className={`text-[10px] ${t.textMuted}`}>{c.group}</div>
                      <div className={`font-timer text-[11px] truncate mt-0.5 ${t.textPrimary}`}>
                        {cAlg}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Active Practice & Fingertrick Drill Timer */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-4">
          {/* Case Info + Setup + Algorithms Card */}
          <div className={`rounded-2xl border p-4 sm:p-5 space-y-4 ${t.card}`}>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                <div
                  className={`p-2 rounded-2xl border ${
                    t.isNight ? 'bg-[#1A222D] border-[#344252]' : 'bg-[#FFFDF9] border-[#E3D7C3]'
                  }`}
                >
                  <CfopCaseDiagram
                    type={selectedCase.type}
                    setup={displaySetup}
                    theme={settings.theme}
                    size="lg"
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase border ${t.badgeSage}`}>
                      {selectedCase.type}
                    </span>
                    {(!quizMode || quizRevealed) && (
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${t.badgeSky}`}>
                        {selectedCase.group}
                      </span>
                    )}
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${t.pill}`}>
                      <Brain className="w-3 h-3 inline mr-1 text-[#6E8F6A]" />
                      {formatNextReviewLabel(srsMap[selectedCase.id])}
                    </span>
                    {selectedCase.isTwoLook && (
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${t.badgeSunset}`}>
                        2-Look
                      </span>
                    )}
                  </div>
                  <h2 className={`font-display text-xl sm:text-2xl font-bold ${t.textPrimary}`}>
                    {quizMode && !quizRevealed
                      ? '??? — Nhìn hình & giải thử trước khi mở đáp án'
                      : selectedCase.title}
                  </h2>
                </div>
              </div>

              <button
                onClick={() => toggleFavorite(selectedCase.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${t.pill}`}
              >
                <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-[#E9C46A] text-[#E9C46A]' : ''}`} />
                {isFav ? 'Đã lưu' : 'Lưu case'}
              </button>
            </div>

            {/* Scramble Setup Box */}
            <div
              className={`p-3 rounded-xl border space-y-2 ${
                t.isNight ? 'bg-[#1A222D] border-[#344252]' : 'bg-[#F6F1E7] border-[#E3D7C3]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className={`text-[11px] font-bold uppercase ${t.textMuted}`}>
                  Scramble Setup (Tráo từ khối đã giải để tạo thế này)
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => {
                      const next = !randomAuf;
                      setRandomAuf(next);
                      if (next) rollAuf();
                      else setAufOffset('');
                    }}
                    className={`px-2 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                      randomAuf ? t.badgeSunset : t.pill
                    }`}
                  >
                    AUF ngẫu nhiên: {randomAuf ? 'BẬT' : 'TẮT'}
                  </button>
                  {randomAuf && (
                    <button
                      onClick={rollAuf}
                      className={`p-1 rounded-lg border text-xs cursor-pointer ${t.pill}`}
                      title="Đổi góc U ngẫu nhiên"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    onClick={() => copyText(displaySetup, 'setup')}
                    className={`flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] cursor-pointer ${t.pill}`}
                  >
                    <Copy className="w-3 h-3" />
                    {copiedKey === 'setup' ? 'Đã chép' : 'Copy'}
                  </button>
                  <button
                    onClick={() => onSendToMainTimer(displaySetup)}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#6E8F6A] text-white text-[11px] font-bold hover:bg-[#5E7E5A] cursor-pointer"
                    title="Chuyển setup này sang màn hình Bấm giờ chính"
                  >
                    <Send className="w-3 h-3" />
                    Sang Timer chính
                  </button>
                </div>
              </div>
              <div className={`font-timer text-sm sm:text-base font-semibold ${t.textPrimary}`}>
                {displaySetup}
              </div>
            </div>

            {/* Algorithm Variants (Hidden in Quiz mode until user clicks Reveal) */}
            {quizMode && !quizRevealed ? (
              <div className="pt-1 flex items-center justify-between gap-3">
                <button
                  onClick={() => setQuizRevealed(true)}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-[#6E8F6A] text-white text-xs sm:text-sm font-bold hover:bg-[#5E7E5A] transition cursor-pointer flex items-center justify-center gap-2"
                >
                  <Eye className="w-4 h-4" />
                  Hiện công thức & Chấm điểm SRS
                </button>
                <button
                  onClick={() => pickRandomQuizCase()}
                  className={`px-3 py-2.5 rounded-xl border text-xs font-bold cursor-pointer ${t.pill}`}
                  title="Đổi sang case ngẫu nhiên khác"
                >
                  Đổi câu
                </button>
              </div>
            ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className={`text-xs font-bold uppercase ${t.textMuted}`}>
                  Công thức giải ({allCaseAlgs.length} lựa chọn — bấm để chọn luyện)
                </span>
                <button
                  onClick={() => setAddingCustom((v) => !v)}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${t.pill}`}
                >
                  <Plus className="w-3 h-3" />
                  Thêm công thức riêng
                </button>
              </div>

              {addingCustom && (
                <form onSubmit={handleAddCustomAlg} className="flex gap-2">
                  <input
                    type="text"
                    value={customAlgInput}
                    onChange={(e) => setCustomAlgInput(e.target.value)}
                    placeholder="Nhập công thức (vd: R U R' U' R' F R2 U' R' U' R U R' F')..."
                    className={`flex-1 px-3 py-1.5 rounded-xl border font-timer text-xs outline-none ${t.input}`}
                    autoFocus
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-1.5 rounded-xl bg-[#6E8F6A] text-white text-xs font-bold cursor-pointer"
                  >
                    Lưu
                  </button>
                </form>
              )}

              <div className="space-y-1.5">
                {allCaseAlgs.map((alg, idx) => {
                  const isCurrent = idx === activeAlgIdx;
                  const isCustom = idx >= selectedCase.moves.length;
                  const movesCount = countMoves(alg);
                  return (
                    <div
                      key={`${selectedCase.id}-alg-${idx}`}
                      onClick={() =>
                        setDrillData((prev) => ({
                          ...prev,
                          selectedAlgIdx: { ...prev.selectedAlgIdx, [selectedCase.id]: idx },
                        }))
                      }
                      className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border transition cursor-pointer ${
                        isCurrent
                          ? t.isNight
                            ? 'bg-[#2E3F37] border-[#6E8F6A]'
                            : 'bg-[#E9F2E6] border-[#6E8F6A]'
                          : t.isNight
                          ? 'bg-[#1A222D] border-[#344252] hover:border-[#6E8F6A]/60'
                          : 'bg-[#FFFDF9] border-[#E3D7C3] hover:border-[#6E8F6A]/60'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                            isCurrent ? 'bg-[#6E8F6A] text-white' : t.pill
                          }`}
                        >
                          #{idx + 1}
                        </span>
                        <span className={`font-timer text-xs sm:text-sm font-semibold truncate ${t.textPrimary}`}>
                          {alg}
                        </span>
                        {isCustom && (
                          <span className={`text-[10px] px-1.5 py-0.5 rounded border ${t.badgeSunset}`}>
                            Tự thêm
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className={`font-timer text-[11px] ${t.textMuted}`}>
                          {movesCount} bước
                        </span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            copyText(alg, `alg-${idx}`);
                          }}
                          className={`p-1 rounded-lg border text-xs cursor-pointer ${t.pill}`}
                          title="Copy công thức"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                        {isCustom && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              const customIdx = idx - selectedCase.moves.length;
                              setDrillData((prev) => {
                                const curr = prev.customAlgs[selectedCase.id] || [];
                                const updated = curr.filter((_, i) => i !== customIdx);
                                return {
                                  ...prev,
                                  customAlgs: { ...prev.customAlgs, [selectedCase.id]: updated },
                                  selectedAlgIdx: { ...prev.selectedAlgIdx, [selectedCase.id]: 0 },
                                };
                              });
                            }}
                            className="p-1 rounded-lg text-[#D95F59] hover:bg-[#D95F59]/15 cursor-pointer"
                            title="Xóa công thức tự thêm"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            )}
          </div>

          {/* Built-in Fingertrick Drill Timer Card */}
          <div className={`rounded-2xl border p-4 sm:p-5 space-y-4 ${t.card}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-[#E09F7D]" />
                <h3 className={`font-display text-sm sm:text-base font-bold ${t.textPrimary}`}>
                  Timer Luyện Fingertrick — {selectedCase.title}
                </h3>
              </div>

              {/* Compact Metronome */}
              <div className="flex items-center gap-2">
                <Disc className={`w-3.5 h-3.5 ${metroRunning ? 'animate-spin text-[#6E8F6A]' : t.textMuted}`} />
                <input
                  type="range"
                  min={80}
                  max={280}
                  step={10}
                  value={bpm}
                  onChange={(e) => setBpm(Number(e.target.value))}
                  className="w-20 accent-[#6E8F6A]"
                  title="Tốc độ nhịp Metronome"
                />
                <span className="font-timer text-[11px] font-bold w-14">{bpm} BPM</span>
                <button
                  onClick={() => setMetroRunning((v) => !v)}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                    metroRunning ? 'bg-[#E09F7D] text-white' : 'bg-[#6E8F6A] text-white'
                  }`}
                >
                  {metroRunning ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                  Nhịp
                </button>
              </div>
            </div>

            {/* Dedicated Drill Timer Pad */}
            <div
              onPointerDown={handlePadPointerDown}
              onPointerUp={handlePadPointerUp}
              onPointerCancel={handlePadPointerUp}
              className={`rounded-2xl border py-6 px-4 flex flex-col items-center justify-center select-none touch-none ${
                t.isNight ? 'bg-[#1A222D] border-[#344252]' : 'bg-[#F6F1E7] border-[#E3D7C3]'
              }`}
            >
              {pbFlash && (
                <div className="mb-2 flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#6E8F6A] text-white text-xs font-bold">
                  <Sparkles className="w-3.5 h-3.5 text-[#F4D35E]" />
                  Kỷ lục mới cho {selectedCase.title}!
                </div>
              )}

              <div
                style={{ contain: 'layout style' }}
                className={`font-timer text-5xl sm:text-7xl font-bold tracking-tight ${getTimerColor()}`}
              >
                <span ref={timerTextRef}>
                  {drillPhase === 'running'
                    ? formatTime(0, settings.precision)
                    : drillPhase === 'holding'
                    ? formatTime(0, settings.precision)
                    : latestTime !== null
                    ? formatTime(latestTime, settings.precision)
                    : formatTime(0, settings.precision)}
                </span>
              </div>

              <div className={`mt-2 text-xs ${t.textMuted}`}>
                {drillPhase === 'holding'
                  ? holdStage === 'green'
                    ? 'Thả tay để bấm giờ!'
                    : 'Đang giữ...'
                  : drillPhase === 'running'
                  ? 'Đang chạy — bấm Space hoặc chạm để dừng'
                  : isCooldown
                  ? 'Chờ 0.6s chống bấm nhầm...'
                  : 'Nhấn giữ Space (PC) hoặc chạm giữ khung này (ĐT) để tập lặp lại'}
              </div>
            </div>

            {/* Anki-style SRS Rating Bar */}
            {(!quizMode || quizRevealed) && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-1.5 text-xs">
                  <Brain className="w-3.5 h-3.5 text-[#6E8F6A]" />
                  <span className={`font-semibold ${t.textMuted}`}>Đánh giá trí nhớ (SRS):</span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    onClick={() => handleRateSrs(1)}
                    className="px-3 py-1.5 rounded-xl border border-[#D95F59]/50 bg-[#D95F59]/15 text-[#D95F59] text-xs font-bold hover:bg-[#D95F59] hover:text-white transition cursor-pointer"
                  >
                    Quên (1)
                  </button>
                  <button
                    onClick={() => handleRateSrs(2)}
                    className="px-3 py-1.5 rounded-xl border border-[#E09F7D]/50 bg-[#E09F7D]/15 text-[#E09F7D] text-xs font-bold hover:bg-[#E09F7D] hover:text-white transition cursor-pointer"
                  >
                    Hơi khựng (2)
                  </button>
                  <button
                    onClick={() => handleRateSrs(3)}
                    className="px-3 py-1.5 rounded-xl border border-[#6E8F6A]/50 bg-[#6E8F6A]/15 text-[#6E8F6A] text-xs font-bold hover:bg-[#6E8F6A] hover:text-white transition cursor-pointer"
                  >
                    Mượt (3)
                  </button>
                </div>
              </div>
            )}

            {/* Case Drill Stats & TPS */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              <div className={`p-2.5 rounded-xl border ${t.isNight ? 'bg-[#1A222D] border-[#344252]' : 'bg-[#FFFDF9] border-[#E3D7C3]'}`}>
                <div className={`text-[10px] uppercase ${t.textMuted}`}>PB (Nhanh nhất)</div>
                <div className="font-timer text-sm font-bold text-[#6E8F6A]">
                  {formatTime(caseStats.pb, settings.precision)}
                </div>
              </div>
              <div className={`p-2.5 rounded-xl border ${t.isNight ? 'bg-[#1A222D] border-[#344252]' : 'bg-[#FFFDF9] border-[#E3D7C3]'}`}>
                <div className={`text-[10px] uppercase ${t.textMuted}`}>Ao5</div>
                <div className={`font-timer text-sm font-bold ${t.textPrimary}`}>
                  {formatTime(caseStats.ao5, settings.precision)}
                </div>
              </div>
              <div className={`p-2.5 rounded-xl border ${t.isNight ? 'bg-[#1A222D] border-[#344252]' : 'bg-[#FFFDF9] border-[#E3D7C3]'}`}>
                <div className={`text-[10px] uppercase ${t.textMuted}`}>Mean</div>
                <div className={`font-timer text-sm font-bold ${t.textPrimary}`}>
                  {formatTime(caseStats.mean, settings.precision)}
                </div>
              </div>
              <div className={`p-2.5 rounded-xl border ${t.isNight ? 'bg-[#1A222D] border-[#344252]' : 'bg-[#FFFDF9] border-[#E3D7C3]'}`}>
                <div className={`text-[10px] uppercase ${t.textMuted}`}>Best TPS</div>
                <div className="font-timer text-sm font-bold text-[#E09F7D]">
                  {caseStats.bestTps !== null ? `${caseStats.bestTps.toFixed(1)}` : '—'}
                </div>
              </div>
              <div className={`p-2.5 rounded-xl border ${t.isNight ? 'bg-[#1A222D] border-[#344252]' : 'bg-[#FFFDF9] border-[#E3D7C3]'}`}>
                <div className={`text-[10px] uppercase ${t.textMuted}`}>Lượt tập</div>
                <div className={`font-timer text-sm font-bold ${t.textPrimary}`}>
                  {caseTimes.length}
                </div>
              </div>
            </div>

            {/* Recent Drill Times Strip */}
            {caseTimes.length > 0 && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className={`text-[11px] font-bold uppercase ${t.textMuted}`}>
                    Lịch sử luyện case này
                  </span>
                  <button
                    onClick={() =>
                      setDrillData((prev) => ({
                        ...prev,
                        timesByCase: { ...prev.timesByCase, [selectedCase.id]: [] },
                      }))
                    }
                    className="text-[11px] font-semibold text-[#D95F59] hover:underline cursor-pointer"
                  >
                    Xóa lịch sử case
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                  {[...caseTimes]
                    .map((ms, idx) => ({ ms, idx }))
                    .reverse()
                    .map(({ ms, idx }) => (
                      <span
                        key={idx}
                        onClick={() =>
                          setDrillData((prev) => ({
                            ...prev,
                            timesByCase: {
                              ...prev.timesByCase,
                              [selectedCase.id]: (prev.timesByCase[selectedCase.id] || []).filter(
                                (_, i) => i !== idx
                              ),
                            },
                          }))
                        }
                        title="Bấm để xóa lượt này"
                        className={`px-2 py-0.5 rounded-lg border text-xs font-timer cursor-pointer ${
                          ms === caseStats.pb ? t.badgeSage : t.pill
                        }`}
                      >
                        {formatTime(ms, settings.precision)}s
                      </span>
                    ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      )}
    </div>
  );
};
