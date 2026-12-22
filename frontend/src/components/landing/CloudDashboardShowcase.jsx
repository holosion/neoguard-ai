import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, ArrowRight, BatteryCharging, HeartPulse, ShieldCheck, Thermometer } from 'lucide-react';
import {
  Area, AreaChart, Bar, BarChart, Cell, Line, LineChart,
  ReferenceLine, ResponsiveContainer, XAxis, YAxis,
} from 'recharts';
import { CHART_COLORS } from '../charts/chartTheme';

const TABS = [
  { id: 'ward', label: 'Ward Overview (Triage)' },
  { id: 'patient', label: 'Patient Detail' },
  { id: 'admin', label: 'Admin System Overview' },
];

const WAVE_DATA = [
  { t: '12:00', hr: 124, spo2: 97, temp: 36.7 },
  { t: '12:05', hr: 128, spo2: 98, temp: 36.8 },
  { t: '12:10', hr: 132, spo2: 98, temp: 36.8 },
  { t: '12:15', hr: 126, spo2: 96, temp: 36.7 },
  { t: '12:20', hr: 129, spo2: 98, temp: 36.8 },
  { t: '12:25', hr: 127, spo2: 99, temp: 36.9 },
  { t: '12:30', hr: 128, spo2: 98, temp: 36.8 },
];

const BATTERY_DATA = [
  { device: 'NG-NIC04', pct: 92 },
  { device: 'NG-SIM03', pct: 78 },
  { device: 'NG-E15073', pct: 64 },
  { device: 'NG-SIM02', pct: 34 },
];

const TRIAGE_ROWS = [
  { id: 'SIM-NICU-01', risk: 'High', pill: 'pill-high', hr: 125, spo2: 95, temp: '36.3', device: 'NG-E15073' },
  { id: 'SIM-NICU-03', risk: 'Medium', pill: 'pill-medium', hr: 154, spo2: 95, temp: '36.7', device: 'NG-SIM03' },
  { id: 'SIM-NICU-04', risk: 'Low', pill: 'pill-low', hr: 128, spo2: 98, temp: '36.8', device: 'NG-NIC04' },
];

export default function CloudDashboardShowcase({ dashboardTo }) {
  const [tab, setTab] = useState('ward');

  return (
    <div className="glass-strong overflow-hidden p-5 md:p-7">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="segmented" role="tablist" aria-label="Dashboard view preview">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              aria-pressed={tab === item.id}
              onClick={() => setTab(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <Link to={dashboardTo} className="btn-primary">
          Open Live Dashboard <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>

      {tab === 'ward' && (
        <div className="grid gap-5 lg:grid-cols-[1.25fr_0.9fr]">
          <div className="glass-inner p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-[0.1em] text-muted">Patient Triage Queue</span>
              <span className="pill pill-low">3 active</span>
            </div>
            <div className="overflow-x-auto">
              <table className="dashboard-table w-full text-left text-xs md:text-sm">
                <thead>
                  <tr>
                    <th className="px-2.5 py-2">Patient</th>
                    <th className="px-2.5 py-2">Risk</th>
                    <th className="px-2.5 py-2">HR</th>
                    <th className="px-2.5 py-2">SpO₂</th>
                    <th className="px-2.5 py-2">Temp</th>
                    <th className="px-2.5 py-2">Device</th>
                  </tr>
                </thead>
                <tbody>
                  {TRIAGE_ROWS.map((row) => (
                    <tr key={row.id}>
                      <td className="px-2.5 py-2.5 font-semibold text-ink">{row.id}</td>
                      <td className="px-2.5 py-2.5"><span className={`pill ${row.pill}`}>{row.risk}</span></td>
                      <td className="px-2.5 py-2.5 tabular-nums">{row.hr}</td>
                      <td className="px-2.5 py-2.5 tabular-nums">{row.spo2}%</td>
                      <td className="px-2.5 py-2.5 tabular-nums">{row.temp}°C</td>
                      <td className="px-2.5 py-2.5 text-muted">{row.device}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
            <div className="glass-inner flex items-center justify-between p-4">
              <div>
                <div className="text-xs font-semibold uppercase tracking-[0.1em] text-muted">Ward Acuity</div>
                <div className="mt-1 text-2xl font-bold text-ink tabular-nums">4 monitored</div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <span className="pill pill-low">2 Stable</span>
                  <span className="pill pill-medium">1 Watch</span>
                  <span className="pill pill-high">1 High</span>
                </div>
              </div>
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#3A9D76]/15 text-[#23704F]">
                <Activity size={24} aria-hidden="true" />
              </span>
            </div>
            <div className="glass-inner p-4">
              <div className="mb-1 flex items-center justify-between text-xs font-semibold uppercase tracking-[0.1em] text-muted">
                <span>Alert Activity · 24h</span>
                <span className="text-[#23704F]">Rule-based</span>
              </div>
              <div className="h-[110px] w-full">
                <ResponsiveContainer>
                  <AreaChart data={WAVE_DATA} margin={{ top: 6, right: 4, bottom: 0, left: -26 }}>
                    <defs>
                      <linearGradient id="showcase-area" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={CHART_COLORS.stable} stopOpacity={0.35} />
                        <stop offset="100%" stopColor={CHART_COLORS.stable} stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="t" tick={{ fill: CHART_COLORS.text, fontSize: 10 }} axisLine={false} tickLine={false} />
                    <YAxis hide domain={[90, 100]} />
                    <Area type="monotone" dataKey="spo2" stroke={CHART_COLORS.stable} fill="url(#showcase-area)" strokeWidth={2} isAnimationActive={false} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'patient' && (
        <div className="grid gap-5 lg:grid-cols-[0.9fr_1.3fr]">
          <div className="grid gap-3">
            <div className="glass-inner flex items-center justify-between p-4">
              <div>
                <div className="text-xs font-semibold uppercase tracking-[0.09em] text-muted">Heart Rate</div>
                <div className="mt-1 text-2xl font-bold text-[#C25A28] tabular-nums">128 <span className="text-sm font-medium text-muted">bpm</span></div>
              </div>
              <HeartPulse size={22} className="text-[#E07A47]" aria-hidden="true" />
            </div>
            <div className="glass-inner flex items-center justify-between p-4">
              <div>
                <div className="text-xs font-semibold uppercase tracking-[0.09em] text-muted">Blood Oxygen (SpO₂)</div>
                <div className="mt-1 text-2xl font-bold text-[#2B8461] tabular-nums">98 <span className="text-sm font-medium text-muted">%</span></div>
              </div>
              <Activity size={22} className="text-[#3A9D76]" aria-hidden="true" />
            </div>
            <div className="glass-inner flex items-center justify-between p-4">
              <div>
                <div className="text-xs font-semibold uppercase tracking-[0.09em] text-muted">Surface Temperature</div>
                <div className="mt-1 text-2xl font-bold text-ink tabular-nums">36.8 <span className="text-sm font-medium text-muted">°C</span></div>
              </div>
              <Thermometer size={22} className="text-[#D99B26]" aria-hidden="true" />
            </div>
          </div>

          <div className="glass-inner flex flex-col justify-between p-4">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-sm font-semibold text-ink">Live 5s Waveforms &amp; 30-Min Trend</div>
                <div className="text-xs text-muted">Synchronized MAX30102 pulse &amp; SpO₂ telemetry</div>
              </div>
              <span className="pill pill-low">LIVE · 5s stream</span>
            </div>
            <div className="h-[190px] w-full">
              <ResponsiveContainer>
                <LineChart data={WAVE_DATA} margin={{ top: 8, right: 12, bottom: 0, left: -18 }}>
                  <XAxis dataKey="t" tick={{ fill: CHART_COLORS.text, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis yAxisId="hr" domain={[110, 145]} tick={{ fill: '#C25A28', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis yAxisId="spo2" orientation="right" domain={[90, 100]} tick={{ fill: '#2B8461', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Line yAxisId="hr" type="monotone" dataKey="hr" stroke={CHART_COLORS.hr} strokeWidth={2.5} dot={false} isAnimationActive={false} />
                  <Line yAxisId="spo2" type="monotone" dataKey="spo2" stroke={CHART_COLORS.spo2} strokeWidth={2.5} dot={false} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {tab === 'admin' && (
        <div className="grid gap-5 lg:grid-cols-[1.2fr_0.95fr]">
          <div className="glass-inner p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-[0.1em] text-muted">Latest Battery by Device</span>
              <span className="text-xs text-muted">20% low threshold</span>
            </div>
            <div className="h-[190px] w-full">
              <ResponsiveContainer>
                <BarChart data={BATTERY_DATA} layout="vertical" margin={{ top: 4, right: 16, bottom: 0, left: 4 }}>
                  <XAxis type="number" domain={[0, 100]} unit="%" tick={{ fill: CHART_COLORS.text, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="device" width={82} tick={{ fill: CHART_COLORS.ink, fontSize: 11, fontWeight: 600 }} axisLine={false} tickLine={false} />
                  <ReferenceLine x={20} stroke={CHART_COLORS.critical} strokeDasharray="4 4" />
                  <Bar dataKey="pct" radius={[0, 9999, 9999, 0]} maxBarSize={16} background={{ fill: 'rgba(22,38,33,0.06)', radius: 9999 }} isAnimationActive={false}>
                    {BATTERY_DATA.map((entry) => (
                      <Cell key={entry.device} fill={entry.pct <= 40 ? CHART_COLORS.high : CHART_COLORS.stable} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid gap-3">
            <div className="glass-inner flex items-center justify-between p-4">
              <div>
                <div className="text-xs font-semibold uppercase tracking-[0.09em] text-muted">Fleet Online</div>
                <div className="mt-1 text-2xl font-bold text-[#2B8461] tabular-nums">4 / 4</div>
                <div className="mt-0.5 text-xs text-muted">0 min sync lag · All feeds current</div>
              </div>
              <ShieldCheck size={24} className="text-[#3A9D76]" aria-hidden="true" />
            </div>
            <div className="glass-inner flex items-center justify-between p-4">
              <div>
                <div className="text-xs font-semibold uppercase tracking-[0.09em] text-muted">Power &amp; Telemetry</div>
                <div className="mt-1 text-sm font-semibold text-ink">MB102 + LiPo Fleet Health</div>
                <div className="mt-0.5 text-xs text-muted">Component self-checks &amp; staff access queue</div>
              </div>
              <BatteryCharging size={24} className="text-[#3A9D76]" aria-hidden="true" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
