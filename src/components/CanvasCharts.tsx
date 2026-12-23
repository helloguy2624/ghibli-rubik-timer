import React, { useEffect, useRef, useState } from 'react';
import type { TimerTheme } from '../types/rubik';

interface LinePoint {
  index: number;
  rawSec: number | null;
  ao5Sec: number | null;
  ao12Sec: number | null;
  isDnf: boolean;
}

interface HistBucket {
  label: string;
  count: number;
}

interface CfopBarItem {
  name: string;
  thucTe: number;
  chuan: number;
  color: string;
}

function setupHiDpiCanvas(canvas: HTMLCanvasElement): { ctx: CanvasRenderingContext2D; w: number; h: number } | null {
  const rect = canvas.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return null;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = rect.width;
  const h = rect.height;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  return { ctx, w, h };
}

export const CanvasLineChart: React.FC<{ data: LinePoint[]; theme: TimerTheme }> = ({ data, theme }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [resizeTick, setResizeTick] = useState(0);

  const isNight = theme === 'night';
  const gridColor = isNight ? 'rgba(234,227,213,0.08)' : 'rgba(74,63,53,0.08)';
  const axisColor = isNight ? '#9AA8B8' : '#7A6C5D';

  useEffect(() => {
    const onResize = () => setResizeTick((v) => v + 1);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || data.length === 0) return;
    const setup = setupHiDpiCanvas(canvas);
    if (!setup) return;
    const { ctx, w, h } = setup;

    const pad = { top: 14, right: 14, bottom: 26, left: 38 };
    const plotW = Math.max(10, w - pad.left - pad.right);
    const plotH = Math.max(10, h - pad.top - pad.bottom);

    const vals: number[] = [];
    for (const d of data) {
      if (d.rawSec !== null) vals.push(d.rawSec);
      if (d.ao5Sec !== null) vals.push(d.ao5Sec);
      if (d.ao12Sec !== null) vals.push(d.ao12Sec);
    }
    if (vals.length === 0) return;

    const rawMin = Math.min(...vals);
    const rawMax = Math.max(...vals);
    const span = Math.max(0.5, rawMax - rawMin);
    const minY = Math.max(0, rawMin - span * 0.1);
    const maxY = rawMax + span * 0.1;

    const xFor = (i: number) =>
      data.length === 1 ? pad.left + plotW / 2 : pad.left + (i / (data.length - 1)) * plotW;
    const yFor = (v: number) => pad.top + ((maxY - v) / (maxY - minY)) * plotH;

    // Grid lines
    ctx.strokeStyle = gridColor;
    ctx.lineWidth = 1;
    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.fillStyle = axisColor;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';

    const ticks = 4;
    for (let t = 0; t <= ticks; t++) {
      const val = minY + ((maxY - minY) * t) / ticks;
      const y = yFor(val);
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(w - pad.right, y);
      ctx.stroke();
      ctx.fillText(val.toFixed(1), pad.left - 6, y);
    }

    // X labels
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const stepX = Math.max(1, Math.ceil(data.length / 6));
    for (let i = 0; i < data.length; i += stepX) {
      ctx.fillText(`#${data[i].index}`, xFor(i), h - pad.bottom + 6);
    }

    const drawSeries = (key: 'rawSec' | 'ao5Sec' | 'ao12Sec', color: string, lw: number, dots: boolean) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = lw;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();
      let started = false;
      for (let i = 0; i < data.length; i++) {
        const val = data[i][key];
        if (val === null) {
          started = false;
          continue;
        }
        const x = xFor(i);
        const y = yFor(val);
        if (!started) {
          ctx.moveTo(x, y);
          started = true;
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.stroke();

      if (dots) {
        ctx.fillStyle = color;
        for (let i = 0; i < data.length; i++) {
          const val = data[i][key];
          if (val === null) continue;
          ctx.beginPath();
          ctx.arc(xFor(i), yFor(val), 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    drawSeries('rawSec', '#8FB6C4', 1.8, data.length <= 80);
    drawSeries('ao5Sec', '#6E8F6A', 2.4, false);
    drawSeries('ao12Sec', '#E09F7D', 2.4, false);

    // Hover crosshair
    if (hoverIdx !== null && data[hoverIdx]) {
      const x = xFor(hoverIdx);
      ctx.strokeStyle = isNight ? 'rgba(234,227,213,0.28)' : 'rgba(74,63,53,0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, pad.top);
      ctx.lineTo(x, h - pad.bottom);
      ctx.stroke();
    }
  }, [data, hoverIdx, isNight, gridColor, axisColor, resizeTick]);

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || data.length === 0) return;
    const rect = canvas.getBoundingClientRect();
    const padLeft = 38;
    const padRight = 14;
    const relX = Math.max(0, Math.min(rect.width - padLeft - padRight, e.clientX - rect.left - padLeft));
    const ratio = relX / Math.max(1, rect.width - padLeft - padRight);
    setHoverIdx(Math.min(data.length - 1, Math.max(0, Math.round(ratio * (data.length - 1)))));
  };

  const hovered = hoverIdx !== null ? data[hoverIdx] : null;

  return (
    <div className="relative w-full h-full">
      <canvas
        ref={canvasRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoverIdx(null)}
        className="w-full h-full block"
      />
      {/* Compact Legend */}
      <div className="flex items-center justify-center gap-4 text-[11px] -mt-1">
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-0.5 bg-[#8FB6C4] inline-block" /> Thời gian
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-0.5 bg-[#6E8F6A] inline-block" /> Ao5
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-0.5 bg-[#E09F7D] inline-block" /> Ao12
        </span>
      </div>
      {hovered && (
        <div
          className={`absolute top-1 right-2 px-2.5 py-1.5 rounded-xl border text-[11px] font-timer pointer-events-none shadow-sm ${
            isNight
              ? 'bg-[#232C38] border-[#3A4858] text-[#EAE3D5]'
              : 'bg-[#FFFDF8] border-[#E2D8C5] text-[#4A3F35]'
          }`}
        >
          <div className="font-bold">Lần #{hovered.index}</div>
          <div>Thời gian: {hovered.isDnf ? 'DNF' : `${hovered.rawSec}s`}</div>
          {hovered.ao5Sec !== null && <div className="text-[#6E8F6A]">Ao5: {hovered.ao5Sec}s</div>}
          {hovered.ao12Sec !== null && <div className="text-[#E09F7D]">Ao12: {hovered.ao12Sec}s</div>}
        </div>
      )}
    </div>
  );
};

export const CanvasHistogramChart: React.FC<{ data: HistBucket[]; theme: TimerTheme }> = ({
  data,
  theme,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [resizeTick, setResizeTick] = useState(0);

  const isNight = theme === 'night';
  const gridColor = isNight ? 'rgba(234,227,213,0.08)' : 'rgba(74,63,53,0.08)';
  const axisColor = isNight ? '#9AA8B8' : '#7A6C5D';

  useEffect(() => {
    const onResize = () => setResizeTick((v) => v + 1);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || data.length === 0) return;
    const setup = setupHiDpiCanvas(canvas);
    if (!setup) return;
    const { ctx, w, h } = setup;

    const pad = { top: 14, right: 10, bottom: 26, left: 28 };
    const plotW = Math.max(10, w - pad.left - pad.right);
    const plotH = Math.max(10, h - pad.top - pad.bottom);
    const maxCount = Math.max(1, ...data.map((d) => d.count));

    ctx.strokeStyle = gridColor;
    ctx.lineWidth = 1;
    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.fillStyle = axisColor;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';

    for (let t = 0; t <= 4; t++) {
      const val = Math.round((maxCount * t) / 4);
      const y = pad.top + ((maxCount - val) / maxCount) * plotH;
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(w - pad.right, y);
      ctx.stroke();
      ctx.fillText(String(val), pad.left - 5, y);
    }

    const slotW = plotW / data.length;
    const barW = Math.max(8, slotW * 0.68);

    data.forEach((b, i) => {
      const x = pad.left + i * slotW + (slotW - barW) / 2;
      const barH = (b.count / maxCount) * plotH;
      const y = pad.top + plotH - barH;
      ctx.fillStyle = i % 2 === 0 ? '#6E8F6A' : '#8FB6C4';
      ctx.globalAlpha = hoverIdx === i ? 1 : 0.85;
      ctx.beginPath();
      ctx.roundRect(x, y, barW, Math.max(2, barH), [6, 6, 2, 2]);
      ctx.fill();
      ctx.globalAlpha = 1;

      ctx.fillStyle = axisColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(b.label, pad.left + i * slotW + slotW / 2, h - pad.bottom + 6);
    });
  }, [data, hoverIdx, gridColor, axisColor, resizeTick]);

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || data.length === 0) return;
    const rect = canvas.getBoundingClientRect();
    const relX = e.clientX - rect.left - 28;
    const plotW = Math.max(1, rect.width - 38);
    const idx = Math.floor((relX / plotW) * data.length);
    setHoverIdx(idx >= 0 && idx < data.length ? idx : null);
  };

  const hovered = hoverIdx !== null ? data[hoverIdx] : null;

  return (
    <div className="relative w-full h-full">
      <canvas
        ref={canvasRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoverIdx(null)}
        className="w-full h-full block"
      />
      {hovered && (
        <div
          className={`absolute top-1 right-2 px-2.5 py-1 rounded-xl border text-[11px] font-timer pointer-events-none shadow-sm ${
            isNight
              ? 'bg-[#232C38] border-[#3A4858] text-[#EAE3D5]'
              : 'bg-[#FFFDF8] border-[#E2D8C5] text-[#4A3F35]'
          }`}
        >
          {hovered.label}: <strong>{hovered.count} lần</strong>
        </div>
      )}
    </div>
  );
};

export const CanvasCfopChart: React.FC<{ data: CfopBarItem[]; theme: TimerTheme }> = ({
  data,
  theme,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [resizeTick, setResizeTick] = useState(0);

  const isNight = theme === 'night';
  const gridColor = isNight ? 'rgba(234,227,213,0.08)' : 'rgba(74,63,53,0.08)';
  const axisColor = isNight ? '#9AA8B8' : '#7A6C5D';

  useEffect(() => {
    const onResize = () => setResizeTick((v) => v + 1);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || data.length === 0) return;
    const setup = setupHiDpiCanvas(canvas);
    if (!setup) return;
    const { ctx, w, h } = setup;

    const pad = { top: 18, right: 10, bottom: 26, left: 32 };
    const plotW = Math.max(10, w - pad.left - pad.right);
    const plotH = Math.max(10, h - pad.top - pad.bottom);
    const maxPct = Math.max(60, ...data.flatMap((d) => [d.thucTe, d.chuan]));

    ctx.strokeStyle = gridColor;
    ctx.lineWidth = 1;
    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.fillStyle = axisColor;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';

    for (const val of [0, 20, 40, 60]) {
      if (val > maxPct) continue;
      const y = pad.top + ((maxPct - val) / maxPct) * plotH;
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(w - pad.right, y);
      ctx.stroke();
      ctx.fillText(`${val}%`, pad.left - 4, y);
    }

    const slotW = plotW / data.length;
    const barW = Math.max(10, Math.min(26, slotW * 0.34));

    data.forEach((d, i) => {
      const center = pad.left + i * slotW + slotW / 2;

      const h1 = (d.thucTe / maxPct) * plotH;
      ctx.fillStyle = '#E09F7D';
      ctx.beginPath();
      ctx.roundRect(center - barW - 2, pad.top + plotH - h1, barW, Math.max(2, h1), [5, 5, 0, 0]);
      ctx.fill();

      const h2 = (d.chuan / maxPct) * plotH;
      ctx.fillStyle = '#6E8F6A';
      ctx.beginPath();
      ctx.roundRect(center + 2, pad.top + plotH - h2, barW, Math.max(2, h2), [5, 5, 0, 0]);
      ctx.fill();

      ctx.fillStyle = axisColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(d.name, center, h - pad.bottom + 6);
    });
  }, [data, gridColor, axisColor, resizeTick]);

  return (
    <div className="w-full h-full flex flex-col">
      <div className="flex-1 min-h-0">
        <canvas ref={canvasRef} className="w-full h-full block" />
      </div>
      <div className="flex items-center justify-center gap-4 text-[11px] pt-1">
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-[#E09F7D] inline-block" /> % Thực tế
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-[#6E8F6A] inline-block" /> % CFOP chuẩn
        </span>
      </div>
    </div>
  );
};
