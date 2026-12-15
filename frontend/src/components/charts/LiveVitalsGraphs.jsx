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

const TOOLTIP_STYLE = {
  background: '#0f1928',
  border: '1px solid #34465f',
  borderRadius: 10,
  color: '#eef4fb',
  fontSize: 12,
};

function LiveStatusPill({ isLive, stale, lastRecordedAt }) {
  if (isLive && !stale) {
    return (
      <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
        <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
        LIVE · 5s stream
      </span>
    );
  }
  if (!lastRecordedAt) {
    return (
      <span className="inline-flex items-center gap-2 rounded-full border border-slate-600/60 bg-slate-800/60 px-3 py-1 text-xs font-medium text-slate-300">
        <span className="h-2 w-2 rounded-full bg-slate-400" />
        Waiting for readings
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-200">
      <span className="h-2 w-2 rounded-full bg-amber-400" />
      Last packet {timeAgo(lastRecordedAt)}
    </span>
  );
}

export default function LiveVitalsGraphs({
  readings = [],
  thresholds = {},
  bench = false,
  stale = false,
  patientCode = '',
  headerControls = null,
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

  return (
    <section className="dashboard-panel">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="mr-auto">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-base font-semibold text-white">
              Live sensor waveforms {patientCode ? `· ${patientCode}` : ''}
            </h2>
            <LiveStatusPill isLive={summary.isLive} stale={stale} lastRecordedAt={summary.lastRecordedAt} />
          </div>
          <p className="mt-1 text-xs text-slate-400">
            {bench
              ? 'Real-time MLX90614 surface temperature and MAX30102 pulse/SpO₂ stream (auto-updates every 5 seconds).'
              : 'Real-time temperature, heart rate, and blood oxygen stream with configured safety thresholds.'}
          </p>
        </div>

        {headerControls}

        <div className="inline-flex rounded-lg border border-slate-700/80 bg-slate-900/70 p-0.5" role="group" aria-label="Live graph time window">
          {Object.entries(LIVE_WINDOWS).map(([key, cfg]) => (
            <button
              key={key}
              type="button"
              onClick={() => setWindowKey(key)}
              aria-pressed={windowKey === key}
              className={`min-h-[32px] rounded-md px-3 text-xs font-semibold transition ${
                windowKey === key
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {cfg.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* 1. Live Temperature Graph */}
        <div className="rounded-xl border border-slate-800/90 bg-slate-950/45 p-4">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <span className="text-xs font-semibold uppercase tracking-[0.1em] text-amber-300">
                {bench ? 'Live Surface Temperature' : 'Live Temperature'}
              </span>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-2xl font-bold text-white">
                  {summary.latestTemp != null ? `${summary.latestTemp.toFixed(2)} °C` : '—'}
                </span>
                {summary.tempMin != null && summary.tempMax != null && (
                  <span className="text-xs text-slate-400">
                    range {summary.tempMin.toFixed(1)}–{summary.tempMax.toFixed(1)} °C
                  </span>
                )}
              </div>
            </div>
            <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-200">
              {bench ? `Low limit ${tempLowLimit.toFixed(1)} °C` : `Hypothermia < ${tempLowLimit.toFixed(1)} °C`}
            </span>
          </div>

          {tempSeries.length === 0 ? (
            <div className="flex h-[230px] items-center justify-center rounded-lg border border-dashed border-slate-800 text-xs text-slate-400">
              No temperature packets in this window yet.
            </div>
          ) : tempSeries.length === 1 ? (
            <div className="flex h-[230px] flex-col items-center justify-center rounded-lg border border-dashed border-slate-800 text-center text-xs text-slate-300">
              <span className="text-lg font-bold text-amber-300">{tempSeries[0].temp.toFixed(2)} °C</span>
              <span className="mt-1 text-slate-400">
                First packet received at {clockWithSeconds(new Date(tempSeries[0].t).toISOString())} · waiting for next 5s packet to draw curve…
              </span>
            </div>
          ) : (
            <div style={{ width: '100%', height: 230 }} role="img" aria-label="Live temperature time-series graph">
              <ResponsiveContainer>
                <AreaChart data={tempSeries} margin={{ top: 8, right: 14, bottom: 0, left: -8 }}>
                  <defs>
                    <linearGradient id="live-temp-fill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.38} />
                      <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#1e2b3e" strokeDasharray="3 5" vertical={false} />
                  <XAxis
                    dataKey="t"
                    type="number"
                    domain={['dataMin', 'dataMax']}
                    tickFormatter={tickTime}
                    tick={{ fill: '#94a3b8', fontSize: 11 }}
                    axisLine={{ stroke: '#2b3b52' }}
                    tickLine={false}
                  />
                  <YAxis
                    domain={tempDomain}
                    unit="°"
                    width={46}
                    tick={{ fill: '#94a3b8', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    labelFormatter={(t) => clockWithSeconds(new Date(t).toISOString())}
                    formatter={(value, _name, item) => [
                      `${Number(value).toFixed(2)} °C (${item?.payload?.quality === 'ok' ? 'verified' : 'live estimate'})`,
                      bench ? 'Surface temp' : 'Temperature',
                    ]}
                  />
                  <ReferenceLine
                    y={tempLowLimit}
                    stroke="#ef4444"
                    strokeDasharray="5 4"
                    label={{ value: `${tempLowLimit}°C min`, position: 'insideBottomRight', fill: '#fca5a5', fontSize: 10 }}
                  />
                  {tempModerateLimit != null && (
                    <ReferenceLine y={tempModerateLimit} stroke="#f97316" strokeDasharray="3 4" />
                  )}
                  <Area
                    type="monotone"
                    dataKey="temp"
                    stroke="#fbbf24"
                    fill="url(#live-temp-fill)"
                    strokeWidth={2.5}
                    dot={{ r: 2.5, fill: '#fbbf24', strokeWidth: 0 }}
                    activeDot={{ r: 5, fill: '#fde68a' }}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* 2. Live Heart Rate & Blood Oxygen (SpO2) Graph */}
        <div className="rounded-xl border border-slate-800/90 bg-slate-950/45 p-4">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <span className="text-xs font-semibold uppercase tracking-[0.1em] text-sky-300">
                Live Pulse &amp; Blood Oxygen (MAX30102)
              </span>
              <div className="mt-1 flex flex-wrap items-baseline gap-4">
                <span className="text-2xl font-bold text-rose-300">
                  {summary.latestHr != null ? `${summary.latestHr} bpm` : '— bpm'}
                </span>
                <span className="text-2xl font-bold text-emerald-300">
                  {summary.latestSpo2 != null ? `${summary.latestSpo2}% SpO₂` : '—% SpO₂'}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <i className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                HR ({hrLow}–{hrHigh})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <i className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                SpO₂ (≥{spo2Low}%)
              </span>
            </div>
          </div>

          {cardioSeries.length === 0 ? (
            <div className="flex h-[230px] flex-col items-center justify-center rounded-lg border border-dashed border-slate-800 px-4 text-center text-xs text-slate-400">
              <span>No pulse / SpO₂ packets in this window yet.</span>
              <span className="mt-1 text-[11px] text-slate-500">
                Hold a finger steadily on the MAX30102 optical sensor to stream live heart rate and blood oxygen.
              </span>
            </div>
          ) : cardioSeries.length === 1 ? (
            <div className="flex h-[230px] flex-col items-center justify-center rounded-lg border border-dashed border-slate-800 text-center text-xs text-slate-300">
              <div className="flex gap-4 text-lg font-bold">
                {cardioSeries[0].hr != null && <span className="text-rose-300">{cardioSeries[0].hr} bpm</span>}
                {cardioSeries[0].spo2 != null && <span className="text-emerald-300">{cardioSeries[0].spo2}% SpO₂</span>}
              </div>
              <span className="mt-1 text-slate-400">
                First pulse packet received at {clockWithSeconds(new Date(cardioSeries[0].t).toISOString())} · waiting for next 5s packet…
              </span>
            </div>
          ) : (
            <div style={{ width: '100%', height: 230 }} role="img" aria-label="Live heart rate and blood oxygen time-series graph">
              <ResponsiveContainer>
                <LineChart data={cardioSeries} margin={{ top: 8, right: 8, bottom: 0, left: -8 }}>
                  <CartesianGrid stroke="#1e2b3e" strokeDasharray="3 5" vertical={false} />
                  <XAxis
                    dataKey="t"
                    type="number"
                    domain={['dataMin', 'dataMax']}
                    tickFormatter={tickTime}
                    tick={{ fill: '#94a3b8', fontSize: 11 }}
                    axisLine={{ stroke: '#2b3b52' }}
                    tickLine={false}
                  />
                  <YAxis
                    yAxisId="hr"
                    domain={hrDomain}
                    unit=" bpm"
                    width={58}
                    tick={{ fill: '#fda4af', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    yAxisId="spo2"
                    orientation="right"
                    domain={spo2Domain}
                    unit="%"
                    width={44}
                    tick={{ fill: '#6ee7b7', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    labelFormatter={(t) => clockWithSeconds(new Date(t).toISOString())}
                    formatter={(value, name) => [
                      name === 'hr' ? `${value} bpm` : `${value}%`,
                      name === 'hr' ? 'Heart rate' : 'Blood oxygen (SpO₂)',
                    ]}
                  />
                  <ReferenceLine yAxisId="hr" y={hrLow} stroke="#fb7185" strokeDasharray="4 4" strokeOpacity={0.55} />
                  <ReferenceLine yAxisId="hr" y={hrHigh} stroke="#fb7185" strokeDasharray="4 4" strokeOpacity={0.55} />
                  <ReferenceLine yAxisId="spo2" y={spo2Low} stroke="#34d399" strokeDasharray="5 4" strokeOpacity={0.65} />
                  <Line
                    yAxisId="hr"
                    type="monotone"
                    dataKey="hr"
                    stroke="#fb7185"
                    strokeWidth={2.5}
                    connectNulls
                    dot={{ r: 2.5, fill: '#fb7185', strokeWidth: 0 }}
                    activeDot={{ r: 5, fill: '#fecdd3' }}
                    isAnimationActive={false}
                  />
                  <Line
                    yAxisId="spo2"
                    type="monotone"
                    dataKey="spo2"
                    stroke="#34d399"
                    strokeWidth={2.5}
                    connectNulls
                    dot={{ r: 2.5, fill: '#34d399', strokeWidth: 0 }}
                    activeDot={{ r: 5, fill: '#a7f3d0' }}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {summary.hasEstimates && (
        <p className="mt-3 text-[11px] text-slate-400">
          Includes live 5-second sensor estimates while the 60-second stability gate is in progress; clinical threshold alerts remain evaluated server-side.
        </p>
      )}
    </section>
  );
}
