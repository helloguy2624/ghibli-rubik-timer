import type { PuzzleType, Session, Solve, TimerSettings } from '../types/rubik';
import { generateScramble } from './scrambleGenerator';

const STORAGE_KEYS = {
  SESSIONS: 'komorebi_cube_sessions_v1',
  ACTIVE_SESSION_ID: 'komorebi_cube_active_session_v1',
  SETTINGS: 'komorebi_cube_settings_v2',
  SETTINGS_LEGACY: 'komorebi_cube_settings_v1',
};

export const DEFAULT_SETTINGS: TimerSettings = {
  theme: 'day',
  holdDelayMs: 300,
  inspectionEnabled: false,
  inspectionAudio: true,
  precision: 2,
  hideWhileSolving: false,
  inputMode: 'timer',
  phasesCount: 1,
  soundEffects: true,
  scrambleFontSize: 'md',
  showScramblePreview: true,
  previewMode: '2d',
  floatingParticles: false,
};

export function createMockSessions(): Session[] {
  const now = Date.now();
  // 28 realistic 3x3 solves showing gradual improvement from ~15.8s down to ~13.4s,
  // with 1 breakthrough sub-11 solve, 1 lockup ~19.4s, 1 +2, and 1 DNF.
  const rawTimesMs: { ms: number; penalty: 'OK' | '+2' | 'DNF'; comment?: string; phases?: number[] }[] = [
    { ms: 16120, penalty: 'OK' },
    { ms: 15480, penalty: 'OK' },
    { ms: 15910, penalty: 'OK' },
    { ms: 14850, penalty: 'OK' },
    { ms: 15220, penalty: '+2', comment: 'Lệch U nhẹ khi dừng' },
    { ms: 15040, penalty: 'OK' },
    { ms: 14630, penalty: 'OK' },
    { ms: 19380, penalty: 'OK', comment: 'Lockup ở PLL G-perm' },
    { ms: 14920, penalty: 'OK' },
    { ms: 14210, penalty: 'OK' },
    { ms: 14450, penalty: 'OK' },
    { ms: 13980, penalty: 'OK' },
    { ms: 14710, penalty: 'DNF', comment: 'Nhầm công thức OLL' },
    { ms: 14190, penalty: 'OK' },
    { ms: 13840, penalty: 'OK' },
    { ms: 13650, penalty: 'OK' },
    { ms: 14120, penalty: 'OK' },
    { ms: 13490, penalty: 'OK' },
    { ms: 10860, penalty: 'OK', comment: 'X-Cross + PLL skip!' },
    { ms: 13780, penalty: 'OK' },
    { ms: 13320, penalty: 'OK' },
    { ms: 13540, penalty: 'OK' },
    { ms: 12960, penalty: 'OK', phases: [2100, 6720, 1760, 2380] },
    { ms: 13410, penalty: 'OK', phases: [2050, 7120, 1890, 2350] },
    { ms: 12840, penalty: 'OK', phases: [1880, 6810, 1710, 2440] },
    { ms: 13150, penalty: 'OK', phases: [1960, 6950, 1780, 2460] },
    { ms: 12690, penalty: 'OK', comment: 'Look-ahead F2L rất mượt', phases: [1790, 6510, 1810, 2580] },
    { ms: 12920, penalty: 'OK', phases: [1910, 6790, 1740, 2480] },
  ];

  const mainSolves: Solve[] = rawTimesMs.map((item, idx) => ({
    id: `mock-3x3-${idx + 1}`,
    timeMs: item.ms,
    penalty: item.penalty,
    scramble: generateScramble('3x3x3'),
    puzzle: '3x3x3',
    timestamp: now - (rawTimesMs.length - idx) * 1000 * 60 * 3,
    comment: item.comment,
    phases: item.phases,
  }));

  const ohTimes = [24310, 22950, 23680, 21840, 22410, 20970];
  const ohSolves: Solve[] = ohTimes.map((ms, idx) => ({
    id: `mock-oh-${idx + 1}`,
    timeMs: ms,
    penalty: 'OK',
    scramble: generateScramble('3x3 OH'),
    puzzle: '3x3 OH',
    timestamp: now - (ohTimes.length - idx) * 1000 * 60 * 12,
  }));

  return [
    {
      id: 'session-afternoon-3x3',
      name: '3x3 Chiều nay',
      puzzle: '3x3x3',
      solves: mainSolves,
      createdAt: now - 1000 * 60 * 120,
    },
    {
      id: 'session-oh-practice',
      name: '3x3 OH Thư giãn',
      puzzle: '3x3 OH',
      solves: ohSolves,
      createdAt: now - 1000 * 60 * 90,
    },
    {
      id: 'session-oll-drill',
      name: 'Luyện Last Layer',
      puzzle: '3x3 Last Layer',
      solves: [],
      createdAt: now - 1000 * 60 * 30,
    },
  ];
}

export function loadSessions(): { sessions: Session[]; activeSessionId: string } {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SESSIONS);
    const active = localStorage.getItem(STORAGE_KEYS.ACTIVE_SESSION_ID);
    if (raw) {
      const parsed = JSON.parse(raw) as Session[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        const activeId = parsed.some((s) => s.id === active) ? (active as string) : parsed[0].id;
        return { sessions: parsed, activeSessionId: activeId };
      }
    }
  } catch {
    // fallback to mock
  }

  const mocks = createMockSessions();
  saveSessions(mocks, mocks[0].id);
  return { sessions: mocks, activeSessionId: mocks[0].id };
}

export function saveSessions(sessions: Session[], activeSessionId: string) {
  try {
    localStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(sessions));
    localStorage.setItem(STORAGE_KEYS.ACTIVE_SESSION_ID, activeSessionId);
  } catch {
    // ignore quota errors
  }
}

export function loadSettings(): TimerSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (raw) {
      return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<TimerSettings>) };
    }
    const legacy = localStorage.getItem(STORAGE_KEYS.SETTINGS_LEGACY);
    if (legacy) {
      const migrated: TimerSettings = {
        ...DEFAULT_SETTINGS,
        ...(JSON.parse(legacy) as Partial<TimerSettings>),
        floatingParticles: false,
      };
      saveSettings(migrated);
      return migrated;
    }
  } catch {
    // ignore
  }
  return DEFAULT_SETTINGS;
}

export function saveSettings(settings: TimerSettings) {
  try {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export function exportSessionsToJson(sessions: Session[]): string {
  return JSON.stringify(
    {
      app: 'Komorebi Cube',
      version: 1,
      exportedAt: new Date().toISOString(),
      sessions,
    },
    null,
    2
  );
}

export function exportSessionToCsv(session: Session): string {
  const header = 'No.;Time(s);Penalty;Effective(s);Scramble;Date;Comment';
  const rows = session.solves.map((s, idx) => {
    const raw = (s.timeMs / 1000).toFixed(3);
    const eff =
      s.penalty === 'DNF'
        ? 'DNF'
        : ((s.timeMs + (s.penalty === '+2' ? 2000 : 0)) / 1000).toFixed(3);
    const comment = (s.comment || '').replace(/"/g, '""');
    const scramble = s.scramble.replace(/"/g, '""');
    return `${idx + 1};${raw};${s.penalty};${eff};"${scramble}";${new Date(s.timestamp).toISOString()};"${comment}"`;
  });
  return [header, ...rows].join('\n');
}

/**
 * Supports importing both Komorebi Cube JSON backups and csTimer JSON/TXT exports!
 */
export function parseImportedData(rawText: string): Session[] {
  const data = JSON.parse(rawText);

  // 1. Komorebi format
  if (data && Array.isArray(data.sessions)) {
    return data.sessions as Session[];
  }
  if (Array.isArray(data) && data.length > 0 && 'solves' in data[0]) {
    return data as Session[];
  }

  // 2. csTimer export format: { session1: [[ [penalty, timeMs], scramble, comment, timestamp ], ...], properties: ... }
  if (data && typeof data === 'object') {
    const imported: Session[] = [];
    const sessionKeys = Object.keys(data).filter((k) => /^session\d+$/.test(k));

    // Try reading session names from csTimer properties.sessionData if present
    let sessionMeta: Record<string, { name?: string }> = {};
    try {
      if (data.properties?.sessionData) {
        sessionMeta = JSON.parse(data.properties.sessionData);
      }
    } catch {
      // ignore
    }

    for (const key of sessionKeys) {
      const list = data[key];
      if (!Array.isArray(list) || list.length === 0) continue;

      const idxNum = key.replace('session', '');
      const name = sessionMeta[idxNum]?.name || `csTimer #${idxNum}`;
      const solves: Solve[] = [];

      for (let i = 0; i < list.length; i++) {
        const entry = list[i];
        if (!Array.isArray(entry) || !Array.isArray(entry[0])) continue;
        const [penCode, timeMs] = entry[0] as [number, number];
        const penalty = penCode === -1 ? 'DNF' : penCode === 2000 ? '+2' : 'OK';
        const scramble = typeof entry[1] === 'string' ? entry[1] : '';
        const comment = typeof entry[2] === 'string' && entry[2] ? entry[2] : undefined;
        const ts = typeof entry[3] === 'number' ? entry[3] * 1000 : Date.now();

        solves.push({
          id: `cst-${key}-${i}-${Date.now()}`,
          timeMs: Number(timeMs) || 0,
          penalty,
          scramble,
          puzzle: '3x3x3' as PuzzleType,
          timestamp: ts,
          comment,
        });
      }

      if (solves.length > 0) {
        imported.push({
          id: `imported-${key}-${Date.now()}`,
          name,
          puzzle: '3x3x3',
          solves,
          createdAt: Date.now(),
        });
      }
    }

    if (imported.length > 0) return imported;
  }

  throw new Error('Không nhận diện được định dạng file sao lưu.');
}
