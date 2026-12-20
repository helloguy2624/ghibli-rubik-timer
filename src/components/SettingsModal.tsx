import React, { useRef, useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  Keyboard,
  Moon,
  RotateCcw,
  Sun,
  Upload,
  X,
} from 'lucide-react';
import type { Session, TimerSettings } from '../types/rubik';
import { getThemeClasses } from '../utils/themeTokens';
import {
  exportSessionToCsv,
  exportSessionsToJson,
  parseImportedData,
} from '../utils/storage';

interface Props {
  settings: TimerSettings;
  sessions: Session[];
  activeSession: Session;
  onUpdateSettings: (patch: Partial<TimerSettings>) => void;
  onImportSessions: (sessions: Session[]) => void;
  onResetMockData: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<Props> = ({
  settings,
  sessions,
  activeSession,
  onUpdateSettings,
  onImportSessions,
  onResetMockData,
  onClose,
}) => {
  const t = getThemeClasses(settings.theme);
  const fileRef = useRef<HTMLInputElement>(null);
  const [importMsg, setImportMsg] = useState<string | null>(null);

  const downloadFile = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const imported = parseImportedData(text);
      onImportSessions(imported);
      setImportMsg(`Đã nhập thành công ${imported.length} phiên giải!`);
    } catch (err) {
      setImportMsg(err instanceof Error ? err.message : 'Lỗi đọc file.');
    }
    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55"
      onClick={onClose}
    >
      <div
        className={`w-full max-w-xl max-h-[88vh] overflow-y-auto rounded-2xl border p-5 space-y-5 ${t.cardSolid}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className={`font-display text-lg font-bold ${t.textPrimary}`}>
              Cài đặt & Dữ liệu
            </h2>
            <p className={`text-xs ${t.textMuted}`}>
              Tùy biến trải nghiệm bấm giờ, phím tắt và sao lưu dữ liệu
            </p>
          </div>
          <button onClick={onClose} className={`p-1.5 rounded-xl border cursor-pointer ${t.pill}`}>
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Appearance */}
        <section className="space-y-2.5">
          <h3 className={`text-xs font-bold uppercase tracking-wider ${t.textMuted}`}>
            Không khí Studio Ghibli
          </h3>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => onUpdateSettings({ theme: 'day' })}
              className={`flex items-center justify-center gap-2 p-3 rounded-xl border text-sm font-semibold transition cursor-pointer ${
                settings.theme === 'day'
                  ? 'bg-[#6E8F6A] text-white border-[#6E8F6A]'
                  : t.pill
              }`}
            >
              <Sun className="w-4 h-4" />
              Ban ngày (Màu nước)
            </button>
            <button
              onClick={() => onUpdateSettings({ theme: 'night' })}
              className={`flex items-center justify-center gap-2 p-3 rounded-xl border text-sm font-semibold transition cursor-pointer ${
                settings.theme === 'night'
                  ? 'bg-[#384A5E] text-[#EAE3D5] border-[#E9C46A]'
                  : t.pill
              }`}
            >
              <Moon className="w-4 h-4 text-[#E9C46A]" />
              Ban đêm (Đom đóm)
            </button>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <label className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs cursor-pointer ${t.pill}`}>
              <input
                type="checkbox"
                checked={settings.floatingParticles}
                onChange={(e) => onUpdateSettings({ floatingParticles: e.target.checked })}
                className="accent-[#6E8F6A]"
              />
              Mây trôi & Lá bay động (tắt để siêu mượt)
            </label>
            <label className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs cursor-pointer ${t.pill}`}>
              <input
                type="checkbox"
                checked={settings.showScramblePreview}
                onChange={(e) => onUpdateSettings({ showScramblePreview: e.target.checked })}
                className="accent-[#6E8F6A]"
              />
              Hiện mô phỏng 2D
            </label>
            <label className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs cursor-pointer ${t.pill}`}>
              <input
                type="checkbox"
                checked={settings.soundEffects}
                onChange={(e) => onUpdateSettings({ soundEffects: e.target.checked })}
                className="accent-[#6E8F6A]"
              />
              Âm thanh thông báo PB
            </label>
          </div>
        </section>

        {/* Timer behavior */}
        <section className="space-y-3">
          <h3 className={`text-xs font-bold uppercase tracking-wider ${t.textMuted}`}>
            Cơ chế Bấm giờ & Quan sát WCA
          </h3>

          <div className="grid sm:grid-cols-2 gap-3">
            <div className={`p-3 rounded-xl border space-y-1.5 ${t.isNight ? 'border-[#344252]' : 'border-[#E3D7C3]'}`}>
              <div className={`text-xs font-semibold ${t.textPrimary}`}>Thời gian giữ (Hold Delay)</div>
              <div className="flex gap-1.5">
                {[0, 300, 400, 500].map((ms) => (
                  <button
                    key={ms}
                    onClick={() => onUpdateSettings({ holdDelayMs: ms })}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-timer font-bold border cursor-pointer ${
                      settings.holdDelayMs === ms
                        ? 'bg-[#6E8F6A] text-white border-[#6E8F6A]'
                        : t.pill
                    }`}
                  >
                    {ms === 0 ? '0s' : `${(ms / 1000).toFixed(1)}s`}
                  </button>
                ))}
              </div>
            </div>

            <div className={`p-3 rounded-xl border space-y-1.5 ${t.isNight ? 'border-[#344252]' : 'border-[#E3D7C3]'}`}>
              <div className={`text-xs font-semibold ${t.textPrimary}`}>Số chữ số thập phân</div>
              <div className="flex gap-1.5">
                {([2, 3] as const).map((p) => (
                  <button
                    key={p}
                    onClick={() => onUpdateSettings({ precision: p })}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-timer font-bold border cursor-pointer ${
                      settings.precision === p
                        ? 'bg-[#6E8F6A] text-white border-[#6E8F6A]'
                        : t.pill
                    }`}
                  >
                    {p === 2 ? '0.01s' : '0.001s'}
                  </button>
                ))}
              </div>
            </div>

            <div className={`p-3 rounded-xl border space-y-1.5 ${t.isNight ? 'border-[#344252]' : 'border-[#E3D7C3]'}`}>
              <div className={`text-xs font-semibold ${t.textPrimary}`}>Phương thức nhập</div>
              <div className="flex gap-1.5">
                <button
                  onClick={() => onUpdateSettings({ inputMode: 'timer' })}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                    settings.inputMode === 'timer'
                      ? 'bg-[#6E8F6A] text-white border-[#6E8F6A]'
                      : t.pill
                  }`}
                >
                  Space / Chạm
                </button>
                <button
                  onClick={() => onUpdateSettings({ inputMode: 'typing' })}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                    settings.inputMode === 'typing'
                      ? 'bg-[#6E8F6A] text-white border-[#6E8F6A]'
                      : t.pill
                  }`}
                >
                  Gõ tay (Stackmat)
                </button>
              </div>
            </div>

            <div className={`p-3 rounded-xl border space-y-1.5 ${t.isNight ? 'border-[#344252]' : 'border-[#E3D7C3]'}`}>
              <div className={`text-xs font-semibold ${t.textPrimary}`}>Chia giai đoạn (Multi-Phase)</div>
              <div className="flex gap-1.5">
                {([1, 2, 4] as const).map((ph) => (
                  <button
                    key={ph}
                    onClick={() => onUpdateSettings({ phasesCount: ph })}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                      settings.phasesCount === ph
                        ? 'bg-[#6E8F6A] text-white border-[#6E8F6A]'
                        : t.pill
                    }`}
                  >
                    {ph === 1 ? 'Tắt' : `${ph} bước`}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <label className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs cursor-pointer ${t.pill}`}>
              <input
                type="checkbox"
                checked={settings.inspectionEnabled}
                onChange={(e) => onUpdateSettings({ inspectionEnabled: e.target.checked })}
                className="accent-[#6E8F6A]"
              />
              Quan sát WCA 15 giây
            </label>
            <label className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs cursor-pointer ${t.pill}`}>
              <input
                type="checkbox"
                checked={settings.inspectionAudio}
                onChange={(e) => onUpdateSettings({ inspectionAudio: e.target.checked })}
                className="accent-[#6E8F6A]"
              />
              Cảnh báo giọng nói/chuông 8s & 12s
            </label>
            <label className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs cursor-pointer ${t.pill}`}>
              <input
                type="checkbox"
                checked={settings.hideWhileSolving}
                onChange={(e) => onUpdateSettings({ hideWhileSolving: e.target.checked })}
                className="accent-[#6E8F6A]"
              />
              Ẩn số khi đang giải
            </label>
          </div>
        </section>

        {/* Backup & Import */}
        <section className="space-y-2.5">
          <h3 className={`text-xs font-bold uppercase tracking-wider ${t.textMuted}`}>
            Sao lưu & Nhập dữ liệu (JSON / csTimer / CSV)
          </h3>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() =>
                downloadFile(
                  exportSessionsToJson(sessions),
                  `komorebi-cube-backup-${new Date().toISOString().slice(0, 10)}.json`,
                  'application/json'
                )
              }
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${t.pill}`}
            >
              <Download className="w-3.5 h-3.5" />
              Xuất JSON
            </button>
            <button
              onClick={() =>
                downloadFile(
                  exportSessionToCsv(activeSession),
                  `${activeSession.name.replace(/\s+/g, '_')}.csv`,
                  'text/csv;charset=utf-8'
                )
              }
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${t.pill}`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Xuất CSV (Phiên này)
            </button>
            <button
              onClick={() => fileRef.current?.click()}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${t.pill}`}
            >
              <Upload className="w-3.5 h-3.5" />
              Nhập JSON / csTimer
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".json,.txt"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              onClick={() => {
                if (confirm('Khôi phục dữ liệu mẫu ban đầu (28 lần giải 3x3)?')) {
                  onResetMockData();
                  setImportMsg('Đã khôi phục dữ liệu mẫu!');
                }
              }}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${t.pill}`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Nạp lại dữ liệu mẫu
            </button>
          </div>
          {importMsg && <p className="text-xs text-[#6E8F6A] font-semibold">{importMsg}</p>}
        </section>

        {/* Keyboard shortcuts */}
        <section className="space-y-2">
          <h3 className={`flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider ${t.textMuted}`}>
            <Keyboard className="w-3.5 h-3.5" />
            Phím tắt nhanh
          </h3>
          <div className={`grid grid-cols-2 gap-1.5 text-xs p-3 rounded-xl border ${t.isNight ? 'border-[#344252] bg-[#1A222D]' : 'border-[#E3D7C3] bg-[#F6F1E7]'}`}>
            <div><kbd className="font-timer font-bold">Space</kbd>: Giữ & Bấm giờ</div>
            <div><kbd className="font-timer font-bold">Alt + N</kbd>: Scramble mới</div>
            <div><kbd className="font-timer font-bold">Alt + P</kbd>: Scramble trước</div>
            <div><kbd className="font-timer font-bold">Alt + 2</kbd>: Gắn +2 lần cuối</div>
            <div><kbd className="font-timer font-bold">Alt + D</kbd>: Gắn DNF lần cuối</div>
            <div><kbd className="font-timer font-bold">Alt + Z</kbd>: Xóa lần cuối</div>
          </div>
        </section>
      </div>
    </div>
  );
};
