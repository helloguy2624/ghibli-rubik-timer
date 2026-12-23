import React, { useMemo } from 'react';
import {
  Activity,
  AlertTriangle,
  Award,
  BookOpen,
  Compass,
  Layers,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
  Zap,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Session, Solve, TimerTheme, WcaSummary } from '../types/rubik';
import {
  computeChartSeries,
  computeHistogramData,
  formatTime,
  generateInsightReport,
} from '../utils/wcaStats';
import { analyzeSessionPhases } from '../utils/phaseAnalysis';
import { getThemeClasses } from '../utils/themeTokens';

interface Props {
  session: Session;
  summary: WcaSummary;
  theme: TimerTheme;
  precision: 2 | 3;
  onSelectSolve: (solve: Solve, indexNumber: number) => void;
}

export const AnalyticsDashboard: React.FC<Props> = ({
  session,
  summary,
  theme,
  precision,
  onSelectSolve,
}) => {
  const t = getThemeClasses(theme);

  const insights = useMemo(
    () => generateInsightReport(session.solves, summary),
    [session.solves, summary]
  );

  const chartData = useMemo(() => computeChartSeries(session.solves), [session.solves]);
  const histogramData = useMemo(() => computeHistogramData(session.solves), [session.solves]);
  const phaseSummary = useMemo(() => analyzeSessionPhases(session.solves), [session.solves]);

  const gridColor = t.isNight ? 'rgba(234,227,213,0.08)' : 'rgba(74,63,53,0.08)';
  const axisColor = t.isNight ? '#9AA8B8' : '#7A6C5D';

  const avgRows = [
    { label: 'Mo3', stat: summary.mo3 },
    { label: 'Ao5', stat: summary.ao5 },
    { label: 'Ao12', stat: summary.ao12 },
    { label: 'Ao50', stat: summary.ao50 },
    { label: 'Ao100', stat: summary.ao100 },
  ];

  return (
    <div className="space-y-5">
      {/* Notebook Header */}
      <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${t.card}`}>
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#6E8F6A]/20 border border-[#6E8F6A]/35 flex items-center justify-center text-[#6E8F6A]">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h2 className={`font-display text-xl font-bold ${t.textPrimary}`}>
              Sổ Tay Chuyên Gia Phân Tích — {session.name}
            </h2>
            <p className={`text-xs ${t.textMuted}`}>
              Đánh giá tiến độ theo thuật toán thống kê WCA, hồi quy xu hướng & phát hiện ngoại lệ
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className={`px-3 py-1 rounded-full text-xs font-bold border ${t.badgeSage}`}>
            {session.puzzle}
          </span>
          <span className={`px-3 py-1 rounded-full text-xs font-timer font-bold border ${t.badgeSky}`}>
            {summary.validCount}/{summary.totalCount} hợp lệ
          </span>
        </div>
      </div>

      {/* Insight Engine Row (3 Expert Cards) */}
      <div className="grid md:grid-cols-3 gap-4">
        {/* 1. Progress Percentage */}
        <div className={`rounded-2xl border p-4 space-y-2.5 ${t.card}`}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-bold uppercase tracking-wider ${t.textMuted}`}>
              Tiến bộ so với trước
            </span>
            {insights.progressPct !== null && insights.progressPct >= 0 ? (
              <TrendingDown className="w-4 h-4 text-[#6E8F6A]" />
            ) : (
              <TrendingUp className="w-4 h-4 text-[#E09F7D]" />
            )}
          </div>

          {insights.progressPct !== null ? (
            <>
              <div className="flex items-baseline gap-2">
                <span
                  className={`font-timer text-3xl font-bold ${
                    insights.progressPct >= 0 ? 'text-[#6E8F6A]' : 'text-[#E09F7D]'
                  }`}
                >
                  {insights.progressPct >= 0 ? '+' : ''}
                  {insights.progressPct.toFixed(1)}%
                </span>
                <span className={`text-xs font-semibold ${t.textPrimary}`}>
                  {insights.progressPct >= 0 ? 'nhanh hơn' : 'chậm hơn'}
                </span>
              </div>
              <p className={`text-xs leading-relaxed ${t.textMuted}`}>
                {insights.progressPct >= 0
                  ? `Tuyệt vời! Bạn đang nhanh hơn ${insights.progressPct.toFixed(1)}% (${insights.progressWindowLabel}).`
                  : `Nhịp giải tạm chững ${Math.abs(insights.progressPct).toFixed(1)}% (${insights.progressWindowLabel}). Hãy giữ tâm lý thư giãn nhé!`}
              </p>
            </>
          ) : (
            <p className={`text-xs ${t.textMuted}`}>
              Cần ít nhất 6 lần giải hợp lệ để so sánh tốc độ giữa hai giai đoạn.
            </p>
          )}
        </div>

        {/* 2. Consistency Score */}
        <div className={`rounded-2xl border p-4 space-y-2.5 ${t.card}`}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-bold uppercase tracking-wider ${t.textMuted}`}>
              Điểm Ổn Định (Consistency)
            </span>
            <Activity className="w-4 h-4 text-[#8FB6C4]" />
          </div>

          {insights.consistencyScore !== null ? (
            <>
              <div className="flex items-baseline gap-2">
                <span className="font-timer text-3xl font-bold text-[#8FB6C4]">
                  {insights.consistencyScore}
                </span>
                <span className={`text-xs font-timer ${t.textMuted}`}>/ 100</span>
                <span className={`ml-auto text-xs font-bold px-2 py-0.5 rounded-full border ${t.badgeSky}`}>
                  SD: {formatTime(summary.sd, precision)}s
                </span>
              </div>
              <div className={`text-xs font-bold ${t.textPrimary}`}>{insights.consistencyLabel}</div>
              <p className={`text-xs leading-relaxed ${t.textMuted}`}>{insights.consistencyAdvice}</p>
            </>
          ) : (
            <p className={`text-xs ${t.textMuted}`}>{insights.consistencyAdvice}</p>
          )}
        </div>

        {/* 3. Next Sub-X Milestone Prediction */}
        <div className={`rounded-2xl border p-4 space-y-2.5 ${t.card}`}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-bold uppercase tracking-wider ${t.textMuted}`}>
              Dự đoán Mốc Tiếp Theo
            </span>
            <Compass className="w-4 h-4 text-[#E09F7D]" />
          </div>

          {insights.nextMilestone ? (
            <>
              <div className="flex items-baseline gap-2">
                <span className="font-timer text-3xl font-bold text-[#E09F7D]">
                  Sub-{insights.nextMilestone.targetSec}
                </span>
                {insights.nextMilestone.estimatedSolvesNeeded !== null && (
                  <span className={`text-xs font-semibold ${t.textPrimary}`}>
                    (~{insights.nextMilestone.estimatedSolvesNeeded} solves)
                  </span>
                )}
              </div>
              <p className={`text-xs leading-relaxed ${t.textMuted}`}>
                {insights.nextMilestone.message}
              </p>
            </>
          ) : (
            <p className={`text-xs ${t.textMuted}`}>
              Hoàn thành thêm các lần giải để kích hoạt mô hình hồi quy tuyến tính dự báo Sub-X.
            </p>
          )}
        </div>
      </div>

      {/* WCA Metrics Table & BPA/WPA Card */}
      <div className="grid lg:grid-cols-3 gap-4">
        {/* Core WCA stats */}
        <div className={`lg:col-span-2 rounded-2xl border p-4 space-y-3 ${t.card}`}>
          <div className="flex items-center justify-between">
            <h3 className={`font-display text-sm font-bold flex items-center gap-2 ${t.textPrimary}`}>
              <Award className="w-4 h-4 text-[#6E8F6A]" />
              Bảng Chỉ Số Chuẩn WCA
            </h3>
            <div className="flex items-center gap-3 text-xs font-timer">
              <span>
                <span className={t.textMuted}>PB: </span>
                <strong className="text-[#6E8F6A]">{formatTime(summary.pb, precision)}</strong>
              </span>
              <span>
                <span className={t.textMuted}>Worst: </span>
                <strong className="text-[#E09F7D]">{formatTime(summary.worst, precision)}</strong>
              </span>
              <span>
                <span className={t.textMuted}>Mean: </span>
                <strong className={t.textPrimary}>{formatTime(summary.mean, precision)}</strong>
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className={`border-b ${t.isNight ? 'border-[#344252]' : 'border-[#E3D7C3]'} ${t.textMuted}`}>
                  <th className="text-left py-2 font-semibold">Chỉ số</th>
                  <th className="text-right py-2 font-semibold">Hiện tại (Current)</th>
                  <th className="text-right py-2 font-semibold">Kỷ lục (Best)</th>
                </tr>
              </thead>
              <tbody>
                {avgRows.map((row) => (
                  <tr
                    key={row.label}
                    className={`border-b last:border-b-0 ${t.isNight ? 'border-[#2E3A48]' : 'border-[#EDE4D3]'}`}
                  >
                    <td className={`py-2 font-bold ${t.textPrimary}`}>{row.label}</td>
                    <td className={`py-2 text-right font-timer font-semibold ${t.textPrimary}`}>
                      {formatTime(row.stat.current, precision)}
                    </td>
                    <td className="py-2 text-right font-timer font-bold text-[#6E8F6A]">
                      {formatTime(row.stat.best, precision)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* BPA & WPA */}
        <div className={`rounded-2xl border p-4 space-y-3 ${t.card}`}>
          <h3 className={`font-display text-sm font-bold flex items-center gap-2 ${t.textPrimary}`}>
            <Target className="w-4 h-4 text-[#E09F7D]" />
            Mục tiêu Phá Kỷ lục (BPA / WPA)
          </h3>

          {(['ao5', 'ao12'] as const).map((key) => {
            const item = summary.bpaWpa[key];
            const title = key === 'ao5' ? 'Chuỗi Ao5 kế tiếp' : 'Chuỗi Ao12 kế tiếp';
            return (
              <div
                key={key}
                className={`p-3 rounded-xl border space-y-1.5 ${
                  t.isNight ? 'bg-[#1A222D]/80 border-[#344252]' : 'bg-[#F6F1E7]/90 border-[#E3D7C3]'
                }`}
              >
                <div className={`text-xs font-bold ${t.textPrimary}`}>{title}</div>
                {item.bpa !== null ? (
                  <>
                    <div className="flex justify-between text-xs">
                      <span className={t.textMuted}>BPA (Tốt nhất):</span>
                      <span className="font-timer font-bold text-[#6E8F6A]">
                        {formatTime(item.bpa, precision)}
                      </span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className={t.textMuted}>WPA (Tệ nhất):</span>
                      <span className="font-timer font-bold text-[#E09F7D]">
                        {formatTime(item.wpa, precision)}
                      </span>
                    </div>
                    <div className={`text-[11px] pt-1 ${t.textMuted}`}>
                      {item.targetToBeatPb === null
                        ? 'Chưa thể phá PB ở lượt kế tiếp.'
                        : !Number.isFinite(item.targetToBeatPb)
                        ? 'Chắc chắn phá PB nếu không bị DNF!'
                        : `Cần giải dưới ${formatTime(item.targetToBeatPb, precision)}s để phá PB ${key.toUpperCase()}.`}
                    </div>
                  </>
                ) : (
                  <div className={`text-xs ${t.textMuted}`}>
                    Cần ít nhất {key === 'ao5' ? 4 : 11} lần giải.
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid lg:grid-cols-5 gap-4">
        {/* Line Chart */}
        <div className={`lg:col-span-3 rounded-2xl border p-4 space-y-3 ${t.card}`}>
          <div className="flex items-center justify-between">
            <h3 className={`font-display text-sm font-bold ${t.textPrimary}`}>
              Biểu đồ Tiến độ Thời gian & Xu hướng Ao5 / Ao12
            </h3>
            <span className={`text-[11px] ${t.textMuted}`}>Đơn vị: giây (s)</span>
          </div>

          {chartData.length > 0 ? (
            <div className="w-full h-64 sm:h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 8, right: 12, left: -14, bottom: 4 }}>
                  <CartesianGrid stroke={gridColor} strokeDasharray="4 4" />
                  <XAxis
                    dataKey="index"
                    tick={{ fill: axisColor, fontSize: 11 }}
                    axisLine={{ stroke: gridColor }}
                  />
                  <YAxis
                    tick={{ fill: axisColor, fontSize: 11 }}
                    axisLine={{ stroke: gridColor }}
                    domain={['auto', 'auto']}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: t.isNight ? '#232C38' : '#FFFDF8',
                      borderColor: t.isNight ? '#3A4858' : '#E2D8C5',
                      borderRadius: '14px',
                      color: t.isNight ? '#EAE3D5' : '#4A3F35',
                      fontSize: '12px',
                    }}
                    formatter={(val, name) => [`${val}s`, String(name)]}
                    labelFormatter={(lbl) => `Lần giải #${lbl}`}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Line
                    type="monotone"
                    dataKey="rawSec"
                    name="Thời gian"
                    stroke="#8FB6C4"
                    strokeWidth={1.8}
                    dot={{ r: 2.5, fill: '#8FB6C4' }}
                    connectNulls={false}
                    isAnimationActive={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="ao5Sec"
                    name="Ao5"
                    stroke="#6E8F6A"
                    strokeWidth={2.5}
                    dot={false}
                    isAnimationActive={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="ao12Sec"
                    name="Ao12"
                    stroke="#E09F7D"
                    strokeWidth={2.5}
                    dot={false}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className={`h-64 flex items-center justify-center text-xs ${t.textMuted}`}>
              Chưa có dữ liệu biểu đồ.
            </div>
          )}
        </div>

        {/* Histogram */}
        <div className={`lg:col-span-2 rounded-2xl border p-4 space-y-3 ${t.card}`}>
          <div className="flex items-center justify-between">
            <h3 className={`font-display text-sm font-bold ${t.textPrimary}`}>
              Phân phối Tần suất (Histogram)
            </h3>
            <span className={`text-[11px] ${t.textMuted}`}>Số lần giải</span>
          </div>

          {histogramData.length > 0 ? (
            <div className="w-full h-64 sm:h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={histogramData} margin={{ top: 8, right: 8, left: -18, bottom: 4 }}>
                  <CartesianGrid stroke={gridColor} strokeDasharray="4 4" />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: axisColor, fontSize: 10 }}
                    axisLine={{ stroke: gridColor }}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: axisColor, fontSize: 11 }}
                    axisLine={{ stroke: gridColor }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: t.isNight ? '#232C38' : '#FFFDF8',
                      borderColor: t.isNight ? '#3A4858' : '#E2D8C5',
                      borderRadius: '14px',
                      color: t.isNight ? '#EAE3D5' : '#4A3F35',
                      fontSize: '12px',
                    }}
                    formatter={(val) => [`${val} lần`, 'Số lượng']}
                  />
                  <Bar dataKey="count" radius={[8, 8, 2, 2]} isAnimationActive={false}>
                    {histogramData.map((entry, idx) => (
                      <Cell
                        key={entry.label}
                        fill={idx % 2 === 0 ? '#6E8F6A' : '#8FB6C4'}
                        fillOpacity={0.85}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className={`h-64 flex items-center justify-center text-xs ${t.textMuted}`}>
              Chưa có dữ liệu phân phối.
            </div>
          )}
        </div>
      </div>

      {/* CFOP / Multi-Phase Split Coach */}
      <div className={`rounded-2xl border p-4 space-y-4 ${t.card}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className={`font-display text-sm font-bold flex items-center gap-2 ${t.textPrimary}`}>
            <Layers className="w-4 h-4 text-[#6E8F6A]" />
            Chuyên Gia Phân Tích Từng Bước (Cross · F2L · OLL · PLL)
          </h3>
          {phaseSummary && (
            <span className={`text-xs px-2.5 py-0.5 rounded-full border ${t.badgeSage}`}>
              Tổng hợp từ {phaseSummary.sampleCount} lượt giải chia bước
            </span>
          )}
        </div>

        {!phaseSummary ? (
          <p className={`text-xs leading-relaxed ${t.textMuted}`}>
            Chưa có lượt giải chia bước nào trong phiên này. Hãy bật nút{' '}
            <strong className={t.textPrimary}>&ldquo;Chia bước: CFOP (4)&rdquo;</strong> ở màn hình Bấm giờ — mỗi khi xong Cross, F2L, OLL, PLL bạn bấm Space 1 lần để Chuyên gia xác định bước nào đang yếu nhất!
          </p>
        ) : (
          <div className="grid lg:grid-cols-5 gap-4 items-center">
            <div className="lg:col-span-3 space-y-3">
              {/* Step breakdown cards */}
              <div className={`grid ${phaseSummary.steps.length === 4 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-2'} gap-2.5`}>
                {phaseSummary.steps.map((st) => {
                  const isWeak = st.name === phaseSummary.weakestStepName && st.deltaPct > 1.5;
                  return (
                    <div
                      key={st.index}
                      className={`p-3 rounded-xl border space-y-1 ${
                        isWeak
                          ? t.badgeSunset
                          : t.isNight
                          ? 'bg-[#1A222D] border-[#344252]'
                          : 'bg-[#F6F1E7] border-[#E3D7C3]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="flex items-center gap-1.5">
                          <span
                            className="w-2.5 h-2.5 rounded-full inline-block"
                            style={{ backgroundColor: st.color }}
                          />
                          {st.name}
                        </span>
                        <span className="font-timer text-[11px]">{st.avgPct.toFixed(0)}%</span>
                      </div>
                      <div className="font-timer text-lg font-bold">
                        {formatTime(st.avgMs, precision)}s
                      </div>
                      <div className={`text-[11px] font-timer ${t.textMuted}`}>
                        Best: {formatTime(st.bestMs, precision)}s • Chuẩn ~{st.targetPct}%
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Expert coaching diagnosis */}
              <div
                className={`p-3.5 rounded-xl border space-y-1 ${
                  t.isNight ? 'bg-[#1A222D] border-[#344252]' : 'bg-[#FFFDF9] border-[#E3D7C3]'
                }`}
              >
                <div className={`text-xs font-bold ${t.textPrimary}`}>
                  🎯 {phaseSummary.coachingTitle}
                </div>
                <p className={`text-xs leading-relaxed ${t.textMuted}`}>
                  {phaseSummary.coachingAdvice}
                </p>
              </div>
            </div>

            {/* Actual vs Ideal CFOP % Bar Chart */}
            <div className="lg:col-span-2 h-52">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={phaseSummary.steps.map((s) => ({
                    name: s.name,
                    thucTe: Number(s.avgPct.toFixed(1)),
                    chuan: s.targetPct,
                  }))}
                  margin={{ top: 8, right: 8, left: -18, bottom: 2 }}
                >
                  <CartesianGrid stroke={gridColor} strokeDasharray="4 4" />
                  <XAxis dataKey="name" tick={{ fill: axisColor, fontSize: 11 }} />
                  <YAxis tick={{ fill: axisColor, fontSize: 11 }} unit="%" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: t.isNight ? '#232C38' : '#FFFDF8',
                      borderColor: t.isNight ? '#3A4858' : '#E2D8C5',
                      borderRadius: '14px',
                      color: t.isNight ? '#EAE3D5' : '#4A3F35',
                      fontSize: '12px',
                    }}
                    formatter={(val, name) => [`${val}%`, name === 'thucTe' ? 'Thực tế' : 'CFOP chuẩn']}
                  />
                  <Legend
                    wrapperStyle={{ fontSize: '11px' }}
                    formatter={(v) => (v === 'thucTe' ? '% Thực tế' : '% CFOP chuẩn')}
                  />
                  <Bar dataKey="thucTe" fill="#E09F7D" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                  <Bar dataKey="chuan" fill="#6E8F6A" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>

      {/* Outlier Detection Card */}
      <div className={`rounded-2xl border p-4 space-y-3 ${t.card}`}>
        <div className="flex items-center justify-between">
          <h3 className={`font-display text-sm font-bold flex items-center gap-2 ${t.textPrimary}`}>
            <Sparkles className="w-4 h-4 text-[#E9C46A]" />
            Phát hiện Điểm Bất Thường (Outlier Detection)
          </h3>
          <span className={`text-xs ${t.textMuted}`}>
            Tự động lọc các lần giải đột phá hoặc bị khựng (Z-score)
          </span>
        </div>

        {insights.outliers.length === 0 ? (
          <p className={`text-xs py-2 ${t.textMuted}`}>
            Phong độ các lần giải hiện tại rất đồng đều — chưa phát hiện điểm ngoại lệ rõ rệt nào!
          </p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {insights.outliers.map((item) => {
              const isFast = item.type === 'breakthrough';
              return (
                <button
                  key={item.solve.id}
                  onClick={() => onSelectSolve(item.solve, item.indexInSession)}
                  className={`text-left p-3 rounded-xl border transition cursor-pointer ${
                    t.isNight
                      ? 'bg-[#1A222D]/80 border-[#344252] hover:border-[#6E8F6A]'
                      : 'bg-[#FFFDF9]/90 border-[#E3D7C3] hover:border-[#6E8F6A]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        isFast ? t.badgeSage : t.badgeSunset
                      }`}
                    >
                      {isFast ? <Zap className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
                      {isFast ? 'Đột phá / May mắn' : 'Khựng / Lockup'}
                    </span>
                    <span className={`font-timer text-xs ${t.textMuted}`}>#{item.indexInSession}</span>
                  </div>
                  <div className={`font-timer text-lg font-bold ${isFast ? 'text-[#6E8F6A]' : 'text-[#E09F7D]'}`}>
                    {formatTime(item.effectiveMs, precision)}s
                  </div>
                  <p className={`text-[11px] mt-1 ${t.textMuted}`}>
                    {isFast
                      ? 'Nhanh vượt trội! Hãy xem lại scramble để học cách nhận diện Cross/F2L tốt như lần này.'
                      : 'Chậm hơn trung bình đáng kể — chú ý thả lỏng cổ tay và tránh nhìn quá lâu ở bước chuyển.'}
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
