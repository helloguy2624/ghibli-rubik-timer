import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Edit2,
  Eye,
  EyeOff,
  Layers,
  Lock,
  Sparkles,
  Timer as TimerIcon,
  Trash2,
  Unlock,
} from 'lucide-react';
import type { Penalty, PuzzleType, Solve, TimerSettings, WcaSummary } from '../types/rubik';
import { getThemeClasses } from '../utils/themeTokens';
import { formatTime, getEffectiveTime } from '../utils/wcaStats';
import { analyzeSingleSolvePhases, getPhaseNames } from '../utils/phaseAnalysis';
import { playInspectionAlert } from '../utils/sound';
import { ScramblePreview } from './ScramblePreview';
import { Cube3DPreview } from './Cube3DPreview';

const NXN_3D_PUZZLES: PuzzleType[] = [
  '2x2x2',
  '3x3x3',
  '4x4x4',
  '5x5x5',
  '3x3 OH',
  '3x3 Cross/F2L',
  '3x3 Last Layer',
];

type TimerPhase = 'idle' | 'arming_inspection' | 'inspecting' | 'holding' | 'running';
type HoldColorStage = 'brown' | 'gold' | 'green';

interface Props {
  puzzle: PuzzleType;
  scramble: string;
  canGoPrevScramble: boolean;
  isScrambleLocked: boolean;
  settings: TimerSettings;
  lastSolve: Solve | null;
  summary: WcaSummary;
  isZen: boolean;
  onZenChange: (zen: boolean) => void;
  onNextScramble: () => void;
  onPrevScramble: () => void;
  onSetCustomScramble: (s: string) => void;
  onToggleLockScramble: () => void;
  onCompleteSolve: (timeMs: number, penalty: Penalty, phases?: number[]) => void;
  onUpdateLastPenalty: (penalty: Penalty) => void;
  onDeleteLastSolve: () => void;
  onToggleInspection: () => void;
  onCyclePhasesCount: () => void;
  onTogglePreviewMode: () => void;
  onOpenModalCheck: () => boolean; // returns true if any modal is open
}

export const TimerView: React.FC<Props> = ({
  puzzle,
  scramble,
  canGoPrevScramble,
  isScrambleLocked,
  settings,
  lastSolve,
  summary,
  isZen,
  onZenChange,
  onNextScramble,
  onPrevScramble,
  onSetCustomScramble,
  onToggleLockScramble,
  onCompleteSolve,
  onUpdateLastPenalty,
  onDeleteLastSolve,
  onToggleInspection,
  onCyclePhasesCount,
  onTogglePreviewMode,
  onOpenModalCheck,
}) => {
  const t = getThemeClasses(settings.theme);

  const [phase, setPhase] = useState<TimerPhase>('idle');
  const [holdStage, setHoldStage] = useState<HoldColorStage>('brown');
  const [inspectionLeftSec, setInspectionLeftSec] = useState<number>(15);
  const [inspectionPenalty, setInspectionPenalty] = useState<Penalty>('OK');
  const [holdingFromInspection, setHoldingFromInspection] = useState<boolean>(false);
  const [currentPhases, setCurrentPhases] = useState<number[]>([]);
  const [pbBanner, setPbBanner] = useState<boolean>(false);
  const [isCooldown, setIsCooldown] = useState<boolean>(false);

  // Scramble edit / copy state
  const [editingScramble, setEditingScramble] = useState(false);
  const [customScrambleInput, setCustomScrambleInput] = useState(scramble);
  const [copiedScramble, setCopiedScramble] = useState(false);

  // Typing mode state
  const [typedInput, setTypedInput] = useState('');

  // Refs for accurate high-res timing without per-frame React re-renders
  const phaseRef = useRef<TimerPhase>('idle');
  const timerTextRef = useRef<HTMLSpanElement>(null);
  const lastInspectionSecRef = useRef<number>(15);
  const holdReadyRef = useRef<boolean>(false);
  const holdTimerIdsRef = useRef<number[]>([]);
  const startPerfRef = useRef<number>(0);
  const solveRafRef = useRef<number>(0);
  const inspectionStartPerfRef = useRef<number>(0);
  const inspectionAlertsRef = useRef<{ a8: boolean; a12: boolean; a15: boolean }>({
    a8: false,
    a12: false,
    a15: false,
  });
  const inspectionPenaltyRef = useRef<Penalty>('OK');
  const cameFromInspectionRef = useRef<boolean>(false);
  const justStoppedRef = useRef<boolean>(false);
  const cooldownUntilRef = useRef<number>(0);
  const cooldownTimerRef = useRef<number>(0);
  const phasesRef = useRef<number[]>([]);
  const lastPhaseMarkRef = useRef<number>(0);

  const setPhaseSync = useCallback(
    (next: TimerPhase) => {
      phaseRef.current = next;
      setPhase(next);
      onZenChange(next !== 'idle');
    },
    [onZenChange]
  );

  const clearHoldTimers = () => {
    holdTimerIdsRef.current.forEach((id) => window.clearTimeout(id));
    holdTimerIdsRef.current = [];
  };

  // Inspection loop
  useEffect(() => {
    if (phase !== 'inspecting' && !(phase === 'holding' && holdingFromInspection)) {
      return;
    }

    let inspRafId = 0;

    const tick = () => {
      const elapsedSec = (performance.now() - inspectionStartPerfRef.current) / 1000;
      const nextSec = Math.ceil(15 - elapsedSec);
      if (nextSec !== lastInspectionSecRef.current) {
        lastInspectionSecRef.current = nextSec;
        setInspectionLeftSec(nextSec);
      }

      if (elapsedSec >= 8 && !inspectionAlertsRef.current.a8) {
        inspectionAlertsRef.current.a8 = true;
        if (settings.inspectionAudio) playInspectionAlert('8s');
      }
      if (elapsedSec >= 12 && !inspectionAlertsRef.current.a12) {
        inspectionAlertsRef.current.a12 = true;
        if (settings.inspectionAudio) playInspectionAlert('12s');
      }
      if (elapsedSec >= 15 && elapsedSec < 17) {
        if (!inspectionAlertsRef.current.a15) {
          inspectionAlertsRef.current.a15 = true;
          if (settings.inspectionAudio) playInspectionAlert('over');
          inspectionPenaltyRef.current = '+2';
          setInspectionPenalty('+2');
        }
      } else if (elapsedSec >= 17 && inspectionPenaltyRef.current !== 'DNF') {
        inspectionPenaltyRef.current = 'DNF';
        setInspectionPenalty('DNF');
      }

      if (phaseRef.current === 'inspecting' || (phaseRef.current === 'holding' && cameFromInspectionRef.current)) {
        inspRafId = requestAnimationFrame(tick);
      }
    };

    inspRafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(inspRafId);
  }, [phase, holdingFromInspection, settings.inspectionAudio]);

  // Cleanup solve loop & cooldown on unmount
  useEffect(() => {
    return () => {
      cancelAnimationFrame(solveRafRef.current);
      window.clearTimeout(cooldownTimerRef.current);
    };
  }, []);

  // Solve running loop (direct DOM text update to avoid 60fps React re-renders on CPU)
  const startSolveLoop = useCallback(() => {
    cancelAnimationFrame(solveRafRef.current);
    startPerfRef.current = performance.now();
    lastPhaseMarkRef.current = startPerfRef.current;
    phasesRef.current = [];
    setCurrentPhases([]);

    const tick = () => {
      if (phaseRef.current !== 'running') return;
      const now = performance.now();
      if (!settings.hideWhileSolving && timerTextRef.current) {
        timerTextRef.current.textContent = formatTime(
          now - startPerfRef.current,
          settings.precision
        );
      }
      solveRafRef.current = requestAnimationFrame(tick);
    };
    solveRafRef.current = requestAnimationFrame(tick);
  }, [settings.hideWhileSolving, settings.precision]);

  const stopSolve = useCallback(() => {
    const now = performance.now();
    const totalMs = Math.round(now - startPerfRef.current);

    // Multi-phase check
    if (settings.phasesCount > 1 && phasesRef.current.length + 1 < settings.phasesCount) {
      const splitDuration = Math.round(now - lastPhaseMarkRef.current);
      lastPhaseMarkRef.current = now;
      const updated = [...phasesRef.current, splitDuration];
      phasesRef.current = updated;
      setCurrentPhases(updated);
      return;
    }

    let finalPhases: number[] | undefined;
    if (settings.phasesCount > 1) {
      const lastSplit = Math.round(now - lastPhaseMarkRef.current);
      finalPhases = [...phasesRef.current, lastSplit];
    }

    cancelAnimationFrame(solveRafRef.current);
    setPhaseSync('idle');
    justStoppedRef.current = true;
    cooldownUntilRef.current = performance.now() + 2000;
    setIsCooldown(true);
    window.clearTimeout(cooldownTimerRef.current);
    cooldownTimerRef.current = window.setTimeout(() => setIsCooldown(false), 2000);

    const pen = inspectionPenaltyRef.current;
    const prevPb = summary.pb;
    const effectiveNew = pen === 'DNF' ? Infinity : totalMs + (pen === '+2' ? 2000 : 0);
    if (Number.isFinite(effectiveNew) && (prevPb === null || effectiveNew < prevPb)) {
      setPbBanner(true);
      setTimeout(() => setPbBanner(false), 3500);
    }

    onCompleteSolve(totalMs, pen, finalPhases);
    inspectionPenaltyRef.current = 'OK';
    setInspectionPenalty('OK');
    cameFromInspectionRef.current = false;
    setHoldingFromInspection(false);
  }, [onCompleteSolve, setPhaseSync, settings.phasesCount, summary.pb]);

  const startInspection = useCallback(() => {
    inspectionStartPerfRef.current = performance.now();
    inspectionAlertsRef.current = { a8: false, a12: false, a15: false };
    inspectionPenaltyRef.current = 'OK';
    lastInspectionSecRef.current = 15;
    setInspectionPenalty('OK');
    setInspectionLeftSec(15);
    setPhaseSync('inspecting');
  }, [setPhaseSync]);

  const beginHolding = useCallback(() => {
    if (phaseRef.current === 'holding') return;
    const fromInspection = phaseRef.current === 'inspecting';
    cameFromInspectionRef.current = fromInspection;
    setHoldingFromInspection(fromInspection);

    setPhaseSync('holding');
    holdReadyRef.current = settings.holdDelayMs === 0;

    if (settings.holdDelayMs === 0) {
      setHoldStage('green');
      return;
    }

    setHoldStage('brown');
    clearHoldTimers();
    const midDelay = Math.max(80, Math.round(settings.holdDelayMs * 0.45));

    const t1 = window.setTimeout(() => {
      if (phaseRef.current === 'holding') setHoldStage('gold');
    }, midDelay);

    const t2 = window.setTimeout(() => {
      if (phaseRef.current === 'holding') {
        holdReadyRef.current = true;
        setHoldStage('green');
      }
    }, settings.holdDelayMs);

    holdTimerIdsRef.current.push(t1, t2);
  }, [setPhaseSync, settings.holdDelayMs]);

  const releaseHold = useCallback(() => {
    if (phaseRef.current !== 'holding') return;
    clearHoldTimers();

    if (holdReadyRef.current) {
      setPhaseSync('running');
      startSolveLoop();
    } else {
      // Not held long enough: return to inspection if came from inspection, otherwise idle
      if (cameFromInspectionRef.current) {
        setPhaseSync('inspecting');
      } else {
        setPhaseSync('idle');
      }
    }
  }, [setPhaseSync, startSolveLoop]);

  // Keyboard bindings (Space for timer in capture phase so focused UI controls never hijack Space)
  useEffect(() => {
    const isEditableTextTarget = (target: HTMLElement | null) => {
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
      const target = e.target as HTMLElement | null;
      if (isEditableTextTarget(target)) {
        return;
      }

      if (
        e.code === 'Escape' &&
        (phaseRef.current === 'arming_inspection' ||
          phaseRef.current === 'inspecting' ||
          phaseRef.current === 'holding')
      ) {
        e.preventDefault();
        clearHoldTimers();
        cameFromInspectionRef.current = false;
        setHoldingFromInspection(false);
        inspectionPenaltyRef.current = 'OK';
        setInspectionPenalty('OK');
        setPhaseSync('idle');
        return;
      }

      if (settings.inputMode === 'timer') {
        if (phaseRef.current === 'running') {
          if (!e.repeat && (e.code === 'Space' || e.code === 'Enter' || settings.phasesCount === 1)) {
            e.preventDefault();
            e.stopPropagation();
            stopSolve();
          }
          return;
        }

        if (e.code === 'Space') {
          e.preventDefault();
          e.stopPropagation();
          // Clear focus from any button/select/checkbox so Space never activates it
          if (document.activeElement instanceof HTMLElement && document.activeElement !== document.body) {
            document.activeElement.blur();
          }
          if (e.repeat || justStoppedRef.current) return;
          if (phaseRef.current === 'idle') {
            if (performance.now() < cooldownUntilRef.current) return;
            if (settings.inspectionEnabled) {
              // Step 1 when inspection is enabled: tap OR hold always enters 15s inspection on release
              setPhaseSync('arming_inspection');
            } else {
              beginHolding();
            }
          } else if (phaseRef.current === 'inspecting') {
            // Step 2: during 15s inspection, hold to arm & start the solve timer
            beginHolding();
          }
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (onOpenModalCheck()) return;
      if (isEditableTextTarget(e.target as HTMLElement | null)) return;

      if (e.code === 'Space' && settings.inputMode === 'timer') {
        e.preventDefault();
        e.stopPropagation();
        justStoppedRef.current = false;
        if (phaseRef.current === 'arming_inspection') {
          startInspection();
        } else if (phaseRef.current === 'holding') {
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
    onOpenModalCheck,
    releaseHold,
    setPhaseSync,
    settings.inputMode,
    settings.inspectionEnabled,
    settings.phasesCount,
    startInspection,
    stopSolve,
  ]);

  // Touch-only handlers on the timer pad (mouse clicks ignored so desktop relies on Space)
  const handlePadPointerDown = (e: React.PointerEvent) => {
    if (settings.inputMode !== 'timer') return;
    if (e.pointerType === 'mouse') return;

    if (phaseRef.current === 'running') {
      stopSolve();
      return;
    }
    if (phaseRef.current === 'idle') {
      if (performance.now() < cooldownUntilRef.current) return;
      justStoppedRef.current = false;
      if (settings.inspectionEnabled) {
        setPhaseSync('arming_inspection');
      } else {
        beginHolding();
      }
    } else if (phaseRef.current === 'inspecting') {
      justStoppedRef.current = false;
      beginHolding();
    }
  };

  const handlePadPointerUp = (e: React.PointerEvent) => {
    if (settings.inputMode !== 'timer') return;
    if (e.pointerType === 'mouse') return;
    justStoppedRef.current = false;
    if (phaseRef.current === 'arming_inspection') {
      startInspection();
    } else if (phaseRef.current === 'holding') {
      releaseHold();
    }
  };

  // Typing mode submit (supports "12.34" or "1234" -> 12.34s)
  const handleTypingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = typedInput.trim();
    if (!cleaned) return;

    let ms = 0;
    if (cleaned.includes(':')) {
      const [mStr, sStr] = cleaned.split(':');
      ms = Math.round((Number(mStr) * 60 + Number(sStr)) * 1000);
    } else if (cleaned.includes('.')) {
      ms = Math.round(Number(cleaned) * 1000);
    } else {
      const digits = Number(cleaned);
      // csTimer convention: 1234 => 12.34s
      ms = Math.round(digits * 10);
    }

    if (!Number.isFinite(ms) || ms <= 0) return;
    onCompleteSolve(ms, 'OK');
    setTypedInput('');
  };

  // Compute display string & color
  const getTimerColorClass = () => {
    if (phase === 'arming_inspection') {
      return 'text-[#E9C46A]';
    }
    if (phase === 'holding') {
      if (holdStage === 'brown') return settings.theme === 'night' ? 'text-[#E09F7D]' : 'text-[#A67B5B]';
      if (holdStage === 'gold') return 'text-[#E9C46A]';
      return settings.theme === 'night' ? 'text-[#81C784]' : 'text-[#4F8A5B]';
    }
    if (phase === 'inspecting') {
      if (inspectionPenalty === 'DNF') return 'text-[#D95F59]';
      if (inspectionPenalty === '+2' || inspectionLeftSec <= 3) return 'text-[#E09F7D]';
      return 'text-[#E9C46A]';
    }
    if (phase === 'idle' && lastSolve?.penalty === 'DNF') return 'text-[#D95F59]';
    return t.textPrimary;
  };

  const renderMainDisplay = () => {
    if (phase === 'arming_inspection') {
      return '15';
    }
    if (phase === 'inspecting') {
      if (inspectionPenalty === 'DNF') return 'DNF';
      if (inspectionPenalty === '+2') return '+2';
      return `${Math.max(1, inspectionLeftSec)}`;
    }
    if (phase === 'running') {
      if (settings.hideWhileSolving) return 'Đang giải...';
      return formatTime(0, settings.precision);
    }
    if (phase === 'holding') {
      if (holdingFromInspection) {
        return inspectionPenalty === 'DNF' ? 'DNF' : inspectionPenalty === '+2' ? '+2' : `${Math.max(1, inspectionLeftSec)}`;
      }
      return formatTime(0, settings.precision);
    }
    if (lastSolve) {
      return formatTime(getEffectiveTime(lastSolve), settings.precision);
    }
    return formatTime(0, settings.precision);
  };

  const scrambleSizeClass =
    settings.scrambleFontSize === 'sm'
      ? 'text-sm sm:text-base'
      : settings.scrambleFontSize === 'lg'
      ? 'text-lg sm:text-2xl'
      : 'text-base sm:text-xl';

  return (
    <div className="flex flex-col items-center justify-between gap-4 w-full">
      {/* Scramble Card (Fades in Zen Mode) */}
      <div
        className={`w-full rounded-2xl border p-4 transition-opacity duration-150 ${
          t.card
        } ${isZen ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-2">
            <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${t.badgeSage}`}>
              {puzzle}
            </span>
            <button
              onClick={onToggleInspection}
              className={`flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                settings.inspectionEnabled ? t.badgeSunset : t.pill
              }`}
              title="Bật/tắt Quan sát WCA 15s"
            >
              <TimerIcon className="w-3 h-3" />
              Quan sát 15s: {settings.inspectionEnabled ? 'BẬT' : 'TẮT'}
            </button>
            <button
              onClick={onCyclePhasesCount}
              className={`flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                settings.phasesCount > 1 ? t.badgeSky : t.pill
              }`}
              title="Bấm Space mỗi khi xong 1 bước (Cross → F2L → OLL → PLL)"
            >
              <Layers className="w-3 h-3" />
              {settings.phasesCount === 4
                ? 'Chia bước: CFOP (4)'
                : settings.phasesCount === 2
                ? 'Chia bước: F2L + LL (2)'
                : 'Chia bước: TẮT'}
            </button>
          </div>

          <div className="flex items-center gap-1">
            {settings.showScramblePreview && NXN_3D_PUZZLES.includes(puzzle) && (
              <button
                onClick={onTogglePreviewMode}
                className={`px-2 py-1.5 rounded-xl border text-[11px] font-bold transition cursor-pointer ${
                  settings.previewMode === '3d' ? t.badgeSage : t.pill
                }`}
                title="Chuyển đổi mô phỏng Scramble 2D hoặc 3D tương tác"
              >
                {settings.previewMode === '3d' ? '3D' : '2D'}
              </button>
            )}
            <button
              onClick={onPrevScramble}
              disabled={!canGoPrevScramble}
              className={`p-1.5 rounded-xl border text-xs transition cursor-pointer disabled:opacity-35 ${t.pill}`}
              title="Scramble trước (Alt+P)"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={onNextScramble}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition cursor-pointer ${t.pill}`}
              title="Scramble mới (Alt+N)"
            >
              Mới
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => {
                navigator.clipboard.writeText(scramble);
                setCopiedScramble(true);
                setTimeout(() => setCopiedScramble(false), 1500);
              }}
              className={`p-1.5 rounded-xl border text-xs transition cursor-pointer ${t.pill}`}
              title="Sao chép scramble"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => {
                setCustomScrambleInput(scramble);
                setEditingScramble((v) => !v);
              }}
              className={`p-1.5 rounded-xl border text-xs transition cursor-pointer ${t.pill}`}
              title="Nhập scramble thủ công"
            >
              <Edit2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={onToggleLockScramble}
              className={`p-1.5 rounded-xl border text-xs transition cursor-pointer ${
                isScrambleLocked ? 'bg-[#E09F7D] text-white border-[#E09F7D]' : t.pill
              }`}
              title={isScrambleLocked ? 'Đang khóa scramble' : 'Khóa scramble hiện tại'}
            >
              {isScrambleLocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {editingScramble ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (customScrambleInput.trim()) {
                onSetCustomScramble(customScrambleInput.trim());
                setEditingScramble(false);
              }
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={customScrambleInput}
              onChange={(e) => setCustomScrambleInput(e.target.value)}
              className={`flex-1 px-3 py-2 rounded-xl border font-timer text-sm outline-none ${t.input}`}
              placeholder="Nhập công thức tráo (vd: R U R' U')..."
              autoFocus
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#6E8F6A] text-white text-xs font-bold cursor-pointer"
            >
              Áp dụng
            </button>
          </form>
        ) : (
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <p
              className={`font-timer font-medium text-center md:text-left leading-relaxed tracking-wide flex-1 ${scrambleSizeClass} ${t.textPrimary}`}
            >
              {scramble}
            </p>
            {copiedScramble && (
              <span className="text-xs font-semibold text-[#6E8F6A]">Đã chép!</span>
            )}
            {settings.showScramblePreview && (
              <div className="shrink-0 flex flex-col items-center">
                {settings.previewMode === '3d' && NXN_3D_PUZZLES.includes(puzzle) ? (
                  <Cube3DPreview
                    puzzle={puzzle}
                    scramble={scramble}
                    theme={settings.theme}
                    paused={isZen}
                  />
                ) : (
                  <ScramblePreview puzzle={puzzle} scramble={scramble} theme={settings.theme} compact />
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Main Zen Timer Pad */}
      <div
        onPointerDown={handlePadPointerDown}
        onPointerUp={handlePadPointerUp}
        onPointerCancel={handlePadPointerUp}
        className="w-full flex-1 min-h-[250px] sm:min-h-[310px] flex flex-col items-center justify-center select-none touch-none cursor-default relative rounded-3xl py-6"
      >
        {/* PB Celebration Badge */}
        {pbBanner && !isZen && (
          <div className="mb-3 flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#6E8F6A] text-white text-xs font-bold shadow-lg animate-bounce">
            <Sparkles className="w-4 h-4 text-[#F4D35E]" />
            Kỷ lục cá nhân mới (New PB)!
          </div>
        )}

        {settings.inputMode === 'typing' && !isZen ? (
          <form
            onSubmit={handleTypingSubmit}
            onPointerDown={(e) => e.stopPropagation()}
            className="flex flex-col items-center gap-3"
          >
            <input
              type="text"
              value={typedInput}
              onChange={(e) => setTypedInput(e.target.value)}
              placeholder="12.34 hoặc 1234"
              className={`font-timer text-4xl sm:text-5xl font-bold text-center w-64 sm:w-80 px-4 py-3 rounded-2xl border outline-none ${t.input}`}
            />
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#6E8F6A] text-white text-sm font-bold hover:bg-[#5E7E5A] transition cursor-pointer"
            >
              Ghi nhận thời gian (Enter)
            </button>
          </form>
        ) : (
          <>
            <div
              style={{ contain: 'layout style' }}
              className={`font-timer font-bold tracking-tight ${
                settings.hideWhileSolving && phase === 'running'
                  ? 'text-4xl sm:text-5xl'
                  : 'text-6xl sm:text-8xl md:text-[7.5rem]'
              } ${getTimerColorClass()}`}
            >
              <span ref={timerTextRef}>{renderMainDisplay()}</span>
              {phase === 'idle' && lastSolve?.penalty === '+2' && (
                <span className="text-3xl sm:text-4xl text-[#E09F7D] ml-1.5">+</span>
              )}
            </div>

            {/* Hold indicator bar */}
            {phase === 'holding' && settings.holdDelayMs > 0 && (
              <div className="mt-4 flex items-center gap-2">
                <span
                  className={`w-2.5 h-2.5 rounded-full transition-colors ${
                    holdStage === 'brown'
                      ? 'bg-[#A67B5B]'
                      : holdStage === 'gold'
                      ? 'bg-[#E9C46A]'
                      : 'bg-[#5FA777] scale-125'
                  }`}
                />
                <span className={`text-xs font-semibold ${t.textMuted}`}>
                  {holdStage === 'green' ? 'Thả tay để bắt đầu!' : 'Đang giữ...'}
                </span>
              </div>
            )}

            {/* Multi-phase indicator with CFOP step names */}
            {phase === 'running' && settings.phasesCount > 1 && (() => {
              const stepNames = getPhaseNames(settings.phasesCount);
              const currentIdx = currentPhases.length;
              const currentName = stepNames[currentIdx] ?? `Bước ${currentIdx + 1}`;
              const isLastStep = currentIdx + 1 >= settings.phasesCount;
              return (
                <div className="mt-3 flex flex-col items-center gap-2">
                  <div className={`text-xs sm:text-sm font-semibold ${t.textPrimary}`}>
                    Đang giải:{' '}
                    <span className="text-[#6E8F6A] font-bold">
                      {currentName} ({currentIdx + 1}/{settings.phasesCount})
                    </span>
                    <span className={`ml-1.5 text-xs font-normal ${t.textMuted}`}>
                      • {isLastStep ? 'Bấm Space để kết thúc' : 'Bấm Space khi xong bước'}
                    </span>
                  </div>
                  {currentPhases.length > 0 && (
                    <div className="flex flex-wrap justify-center gap-1.5">
                      {currentPhases.map((ms, i) => (
                        <span
                          key={i}
                          className={`px-2 py-0.5 rounded-lg border text-[11px] font-timer ${t.pill}`}
                        >
                          {stepNames[i]}: {formatTime(ms, settings.precision)}s
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}

            {phase === 'arming_inspection' && (
              <div className={`mt-3 text-xs font-semibold ${t.textMuted}`}>
                Thả tay để bắt đầu đếm ngược Quan sát 15s • Esc để hủy
              </div>
            )}

            {/* Gentle prompt when idle */}
            {phase === 'idle' && (
              <div className={`mt-3 flex items-center gap-2 text-xs sm:text-sm ${t.textMuted}`}>
                {settings.hideWhileSolving ? (
                  <EyeOff className="w-3.5 h-3.5" />
                ) : (
                  <Eye className="w-3.5 h-3.5 opacity-60" />
                )}
                <span>
                  {isCooldown
                    ? 'Đang chờ 2s sau lượt giải (tránh bấm nhầm)...'
                    : settings.inspectionEnabled
                    ? 'Lần 1: Nhấn/giữ Space (PC) hoặc chạm (ĐT) để Quan sát 15s'
                    : 'Nhấn giữ Space (PC) hoặc chạm giữ màn hình (ĐT) để bắt đầu'}
                </span>
              </div>
            )}

            {phase === 'inspecting' && (
              <div className={`mt-3 text-xs font-medium ${t.textMuted}`}>
                Lần 2: Nhấn giữ Space / chạm giữ để sẵn sàng bắt đầu timer • Esc để hủy
              </div>
            )}
          </>
        )}
      </div>

      {/* Bottom Quick Action & Live BPA Strip (Fades in Zen Mode) */}
      <div
        className={`w-full flex flex-wrap items-center justify-between gap-3 transition-opacity duration-150 ${
          isZen ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
      >
        {/* Quick penalty for last solve */}
        <div className="flex items-center gap-1.5">
          {lastSolve ? (
            <>
              <span className={`text-xs mr-1 ${t.textMuted}`}>Lần cuối:</span>
              {(['OK', '+2', 'DNF'] as Penalty[]).map((p) => (
                <button
                  key={p}
                  onClick={() => onUpdateLastPenalty(p)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    lastSolve.penalty === p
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
              <button
                onClick={onDeleteLastSolve}
                className={`p-1.5 rounded-xl border text-[#D95F59] transition cursor-pointer ${t.pill}`}
                title="Xóa lần giải vừa rồi (Alt+Z)"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </>
          ) : (
            <span className={`text-xs ${t.textMuted}`}>Chưa có lần giải nào trong phiên này</span>
          )}
        </div>

        {/* Live BPA / WPA Mini Pill */}
        {summary.bpaWpa.ao5.bpa !== null && (
          <div className={`flex items-center gap-3 px-3.5 py-1.5 rounded-2xl border text-xs ${t.card}`}>
            <div>
              <span className={t.textMuted}>BPA Ao5: </span>
              <span className="font-timer font-bold text-[#6E8F6A]">
                {formatTime(summary.bpaWpa.ao5.bpa, settings.precision)}
              </span>
            </div>
            <div>
              <span className={t.textMuted}>WPA: </span>
              <span className="font-timer font-bold text-[#E09F7D]">
                {formatTime(summary.bpaWpa.ao5.wpa, settings.precision)}
              </span>
            </div>
            {summary.bpaWpa.ao5.targetToBeatPb !== null && (
              <div className="hidden sm:block">
                <span className={t.textMuted}>Cần </span>
                <span className="font-timer font-bold text-[#8FB6C4]">
                  {Number.isFinite(summary.bpaWpa.ao5.targetToBeatPb)
                    ? `<${formatTime(summary.bpaWpa.ao5.targetToBeatPb, settings.precision)}`
                    : 'không DNF'}
                </span>
                <span className={t.textMuted}> để phá PB Ao5</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Instant CFOP / Multi-Phase Breakdown for the solve just completed */}
      {!isZen && (() => {
        const splits = lastSolve?.splits ?? lastSolve?.phases;
        if (!splits || splits.length <= 1) return null;
        const report = analyzeSingleSolvePhases(splits);
        if (!report) return null;
        return (
          <div className={`w-full rounded-2xl border p-3.5 space-y-2.5 ${t.card}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold">
                <Layers className="w-3.5 h-3.5 text-[#6E8F6A]" />
                <span>Phân tích bước giải vừa rồi</span>
              </div>
              <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${t.badgeSunset}`}>
                Chậm nhất so với chuẩn: {report.weakestStep.name} ({report.weakestStep.pct.toFixed(0)}%)
              </span>
            </div>

            {/* Proportional stacked bar */}
            <div className="w-full h-2.5 rounded-full overflow-hidden flex gap-0.5">
              {report.steps.map((st) => (
                <div
                  key={st.index}
                  style={{ width: `${st.pct}%`, backgroundColor: st.color }}
                  title={`${st.name}: ${formatTime(st.ms, settings.precision)}s (${st.pct.toFixed(1)}%)`}
                />
              ))}
            </div>

            {/* Per-step pills */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {report.steps.map((st) => {
                const isWeak = st.name === report.weakestStep.name && st.deltaPct > 1.5;
                return (
                  <div
                    key={st.index}
                    className={`px-2.5 py-1.5 rounded-xl border text-xs ${
                      isWeak
                        ? t.badgeSunset
                        : t.isNight
                        ? 'bg-[#1D2530] border-[#313E4E]'
                        : 'bg-[#F6F1E7] border-[#E3D7C3]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold flex items-center gap-1.5">
                        <span
                          className="w-2 h-2 rounded-full inline-block"
                          style={{ backgroundColor: st.color }}
                        />
                        {st.name}
                      </span>
                      <span className="font-timer text-[11px] opacity-80">{st.pct.toFixed(0)}%</span>
                    </div>
                    <div className="font-timer text-sm font-bold mt-0.5">
                      {formatTime(st.ms, settings.precision)}s
                    </div>
                  </div>
                );
              })}
            </div>

            <p className={`text-[11px] leading-relaxed ${t.textMuted}`}>
              💡 {report.advice}
            </p>
          </div>
        );
      })()}
    </div>
  );
};
