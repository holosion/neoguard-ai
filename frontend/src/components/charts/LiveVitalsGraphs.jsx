import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { clock, clockWithSeconds, timeAgo } from '../../utils/formatters';
import { buildLiveSeries, LIVE_WINDOWS } from '../../utils/liveGraphData';
import { AXIS_TICK, CHART_COLORS, CURSOR, GRID_PROPS, TOOLTIP_ITEM_STYLE, TOOLTIP_LABEL_STYLE, TOOLTIP_STYLE } from './chartTheme';

const HR_TICK = { ...AXIS_TICK, fill: '#B5532A' };
const SPO2_TICK = { ...AXIS_TICK, fill: '#2B7A5B' };

function LiveStatusPill({ isLive, stale, lastRecordedAt }) {
  if (isLive && !stale) {
    return (
      <span className="pill pill-low">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-sage motion-reduce:animate-none" />
        LIVE · 5s stream
      </span>
    );
  }
  if (!lastRecordedAt) {
    return (
      <span className="pill pill-neutral">
        <span className="h-1.5 w-1.5 rounded-full bg-muted" />
        Waiting for readings
      </span>
    );
  }
  return (
    <span className="pill pill-medium">
      <span className="h-1.5 w-1.5 rounded-full bg-watch" />
      Last packet {timeAgo(lastRecordedAt)}
    </span>
  );
}

function EmptyWave({ height, children }) {
  return (
    <div className="glass-inner flex flex-col items-center justify-center border-dashed px-4 text-center text-xs text-muted" style={{ height }}>
      {children}
    </div>
  );
}

export default function LiveVitalsGraphs({
  readings = [],
  thresholds = {},
  bench = false,
  stale = false,
  patientCode = '',
  headerControls = null,
  compact = false,
  className = '',
}) {
  const [windowKey, setWindowKey] = useState('5m');
  const { tempSeries, cardioSeries, summary } = useMemo(
    () => buildLiveSeries(readings, { windowKey }),
    [readings, windowKey]
  );

  const tickTime = (ts) => {
    const iso = new Date(ts).toISOString();
    return windowKey === '5m' ? clockWithSeconds(iso) : clock(iso);
  };

  const tempLowLimit = bench ? 32.0 : (thresholds.temp_low ?? 36.5);
  const tempModerateLimit = bench ? null : (thresholds.temp_moderate_low ?? 36.0);
  const hrLow = thresholds.hr_low ?? 100;
  const hrHigh = thresholds.hr_high ?? 160;
  const spo2Low = thresholds.spo2_low ?? 90;

  const tempDomain = bench ? [29, 40] : [34.5, 38.5];
  const hrDomain = bench ? [40, 200] : [70, 190];
  const spo2Domain = bench ? [50, 100] : [80, 100];

  const chartHeight = compact ? 200 : 240;
  const valueSize = compact ? 'text-[1.55rem]' : 'text-[1.85rem]';

  const windowToggle = (
    <div className="segmented" role="group" aria-label="Live graph time window">
      {Object.entries(LIVE_WINDOWS).map(([key, cfg]) => (
        <button key={key} type="button" onClick={() => setWindowKey(key)} aria-pressed={windowKey === key}>
          {cfg.label}
        </button>
      ))}
    </div>
  );

  return (
    <section className={`dashboard-panel ${className}`}>
      <div className="mb-4 flex flex-wrap items-start gap-3">
        <div className="mr-auto min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="panel-title">
              Live sensor waveforms {patientCode ? `· ${patientCode}` : ''}
            </h2>
            <LiveStatusPill isLive={summary.isLive} stale={stale} lastRecordedAt={summary.lastRecordedAt} />
          </div>
          <p className="panel-subtitle">
            {bench
              ? 'Real-time MLX90614 surface temperature and MAX30102 pulse/SpO₂ stream (auto-updates every 5 seconds).'
              : 'Real-time temperature, heart rate, and blood oxygen stream with configured safety thresholds.'}
          </p>
        </div>
        {!compact && headerControls}
        {!compact && windowToggle}
      </div>

      {compact && (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {windowToggle}
          <div className="ml-auto">{headerControls}</div>
        </div>
      )}

      <div className={`grid gap-5 ${compact ? 'sm:grid-cols-2' : 'lg:grid-cols-2'}`}>
        {/* 1. Live Temperature Graph */}
        <div className={`min-w-0 ${compact ? '' : 'glass-inner p-4'}`}>
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <div className="min-w-0">
              <span className="text-[0.8rem] font-semibold text-ink">
                {bench ? 'Surface temperature' : 'Temperature'}
              </span>
              <div className="mt-0.5 flex flex-wrap items-baseline gap-2">
                <span className={`${valueSize} font-bold tracking-[-0.02em] text-ink tabular-nums`}>
                  {summary.latestTemp != null ? `${summary.latestTemp.toFixed(2)} °C` : '—'}
                </span>
                {summary.tempMin != null && summary.tempMax != null && (
                  <span className="text-[11px] text-muted tabular-nums">
                    range {summary.tempMin.toFixed(1)}–{summary.tempMax.toFixed(1)} °C
                  </span>
                )}
              </div>
            </div>
            <span className="pill pill-medium text-[10.5px]">
              {bench ? `Low limit ${tempLowLimit.toFixed(1)} °C` : `Hypothermia < ${tempLowLimit.toFixed(1)} °C`}
            </span>
          </div>

          {tempSeries.length === 0 ? (
            <EmptyWave height={chartHeight}>No temperature packets in this window yet.</EmptyWave>
          ) : tempSeries.length === 1 ? (
            <EmptyWave height={chartHeight}>
              <span className="text-lg font-bold text-watch-ink tabular-nums">{tempSeries[0].temp.toFixed(2)} °C</span>
              <span className="mt-1">
                First packet received at {clockWithSeconds(new Date(tempSeries[0].t).toISOString())} · waiting for next 5s packet to draw curve…
              </span>
            </EmptyWave>
          ) : (
            <div style={{ width: '100%', height: chartHeight }} role="img" aria-label="Live temperature time-series graph">
              <ResponsiveContainer>
                <AreaChart data={tempSeries} margin={{ top: 8, right: 10, bottom: 0, left: -12 }}>
                  <defs>
                    <linearGradient id="live-temp-fill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={CHART_COLORS.temp} stopOpacity={0.32} />
                      <stop offset="100%" stopColor={CHART_COLORS.temp} stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid {...GRID_PROPS} vertical={false} />
                  <XAxis
                    dataKey="t"
                    type="number"
                    domain={['dataMin', 'dataMax']}
                    tickFormatter={tickTime}
                    tick={AXIS_TICK}
                    minTickGap={28}
                    axisLine={{ stroke: CHART_COLORS.axis }}
                    tickLine={false}
                  />
                  <YAxis
                    domain={tempDomain}
                    unit="°"
                    width={46}
                    tick={AXIS_TICK}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    labelStyle={TOOLTIP_LABEL_STYLE}
                    itemStyle={TOOLTIP_ITEM_STYLE}
                    cursor={CURSOR}
                    labelFormatter={(t) => clockWithSeconds(new Date(t).toISOString())}
                    formatter={(value, _name, item) => [
                      `${Number(value).toFixed(2)} °C (${item?.payload?.quality === 'ok' ? 'verified' : 'live estimate'})`,
                      bench ? 'Surface temp' : 'Temperature',
                    ]}
                  />
                  <ReferenceLine
                    y={tempLowLimit}
                    stroke={CHART_COLORS.critical}
                    strokeOpacity={0.7}
                    strokeDasharray="5 4"
                    label={{ value: `${tempLowLimit}°C min`, position: 'insideBottomRight', fill: '#A8293A', fontSize: 10 }}
                  />
                  {tempModerateLimit != null && (
                    <ReferenceLine y={tempModerateLimit} stroke={CHART_COLORS.high} strokeOpacity={0.6} strokeDasharray="3 4" />
                  )}
                  <Area
                    type="monotone"
                    dataKey="temp"
                    stroke={CHART_COLORS.temp}
                    fill="url(#live-temp-fill)"
                    strokeWidth={2.25}
                    dot={false}
                    activeDot={{ r: 4.5, fill: '#fff', stroke: CHART_COLORS.temp, strokeWidth: 2 }}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* 2. Live Heart Rate & Blood Oxygen (SpO2) Graph */}
        <div className={`min-w-0 ${compact ? '' : 'glass-inner p-4'}`}>
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <div className="min-w-0">
              <span className="text-[0.8rem] font-semibold text-ink">
                {compact ? 'Live pulse & SpO₂' : 'Live pulse & blood oxygen (MAX30102)'}
              </span>
              <div className="mt-0.5 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <span className={`${valueSize} font-bold tracking-[-0.02em] text-[#C25A28] tabular-nums`}>
                  {summary.latestHr != null ? `${summary.latestHr} bpm` : '— bpm'}
                </span>
                <span className={`${valueSize} font-bold tracking-[-0.02em] text-[#2B8461] tabular-nums`}>
                  {summary.latestSpo2 != null ? `${summary.latestSpo2}% SpO₂` : '—% SpO₂'}
                </span>
              </div>
            </div>
            {!compact && (
              <div className="flex items-center gap-3 text-[11px] text-muted tabular-nums">
                <span className="inline-flex items-center gap-1.5">
                  <i className="status-dot" style={{ background: CHART_COLORS.hr }} />
                  HR ({hrLow}–{hrHigh})
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <i className="status-dot" style={{ background: CHART_COLORS.spo2 }} />
                  SpO₂ (≥{spo2Low}%)
                </span>
              </div>
            )}
          </div>

          {cardioSeries.length === 0 ? (
            <EmptyWave height={chartHeight}>
              <span>No pulse / SpO₂ packets in this window yet.</span>
              <span className="mt-1 text-[11px]">
                Hold a finger steadily on the MAX30102 optical sensor to stream live heart rate and blood oxygen.
              </span>
            </EmptyWave>
          ) : cardioSeries.length === 1 ? (
            <EmptyWave height={chartHeight}>
              <div className="flex gap-4 text-lg font-bold tabular-nums">
                {cardioSeries[0].hr != null && <span className="text-coral-ink">{cardioSeries[0].hr} bpm</span>}
                {cardioSeries[0].spo2 != null && <span className="text-sage-ink">{cardioSeries[0].spo2}% SpO₂</span>}
              </div>
              <span className="mt-1">
                First pulse packet received at {clockWithSeconds(new Date(cardioSeries[0].t).toISOString())} · waiting for next 5s packet…
              </span>
            </EmptyWave>
          ) : (
            <div style={{ width: '100%', height: chartHeight }} role="img" aria-label="Live heart rate and blood oxygen time-series graph">
              <ResponsiveContainer>
                <LineChart data={cardioSeries} margin={{ top: 8, right: 4, bottom: 0, left: -12 }}>
                  <CartesianGrid {...GRID_PROPS} vertical={false} />
                  <XAxis
                    dataKey="t"
                    type="number"
                    domain={['dataMin', 'dataMax']}
                    tickFormatter={tickTime}
                    tick={AXIS_TICK}
                    minTickGap={28}
                    axisLine={{ stroke: CHART_COLORS.axis }}
                    tickLine={false}
                  />
                  <YAxis
                    yAxisId="hr"
                    domain={hrDomain}
                    unit=" bpm"
                    width={60}
                    tick={HR_TICK}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    yAxisId="spo2"
                    orientation="right"
                    domain={spo2Domain}
                    unit="%"
                    width={42}
                    tick={SPO2_TICK}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    labelStyle={TOOLTIP_LABEL_STYLE}
                    itemStyle={TOOLTIP_ITEM_STYLE}
                    cursor={CURSOR}
                    labelFormatter={(t) => clockWithSeconds(new Date(t).toISOString())}
                    formatter={(value, name) => [
                      name === 'hr' ? `${value} bpm` : `${value}%`,
                      name === 'hr' ? 'Heart rate' : 'Blood oxygen (SpO₂)',
                    ]}
                  />
                  <ReferenceLine yAxisId="hr" y={hrLow} stroke={CHART_COLORS.hr} strokeDasharray="4 4" strokeOpacity={0.45} />
                  <ReferenceLine yAxisId="hr" y={hrHigh} stroke={CHART_COLORS.hr} strokeDasharray="4 4" strokeOpacity={0.45} />
                  <ReferenceLine yAxisId="spo2" y={spo2Low} stroke={CHART_COLORS.spo2} strokeDasharray="5 4" strokeOpacity={0.5} />
                  <Line
                    yAxisId="hr"
                    type="monotone"
                    dataKey="hr"
                    stroke={CHART_COLORS.hr}
                    strokeWidth={2.25}
                    connectNulls
                    dot={false}
                    activeDot={{ r: 4.5, fill: '#fff', stroke: CHART_COLORS.hr, strokeWidth: 2 }}
                    isAnimationActive={false}
                  />
                  <Line
                    yAxisId="spo2"
                    type="monotone"
                    dataKey="spo2"
                    stroke={CHART_COLORS.spo2}
                    strokeWidth={2.25}
                    connectNulls
                    dot={false}
                    activeDot={{ r: 4.5, fill: '#fff', stroke: CHART_COLORS.spo2, strokeWidth: 2 }}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {summary.hasEstimates && (
        <p className="mt-3 text-[11px] text-muted">
          Includes live 5-second sensor estimates while the 60-second stability gate is in progress; clinical threshold alerts remain evaluated server-side.
        </p>
      )}
    </section>
  );
}
