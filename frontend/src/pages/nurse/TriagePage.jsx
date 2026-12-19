import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { adminApi } from '../../api/admin';
import { patientsApi } from '../../api/patients';
import { usePatients } from '../../hooks/usePatients';
import { useFetch } from '../../hooks/useFetch';
import { useAlertStore } from '../../store/alertStore';
import LiveVitalsGraphs from '../../components/charts/LiveVitalsGraphs';
import RiskBadge from '../../components/ui/Badge';
import Skeleton from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';
import AcknowledgeButton from '../../components/alerts/AcknowledgeButton';
import { POLL_INTERVAL_MS, RISK_CATEGORIES, STALE_AFTER_MINUTES } from '../../utils/constants';
import { minutesSince, timeAgo, clock } from '../../utils/formatters';
import { AXIS_TICK, CHART_COLORS, CURSOR, GRID_PROPS, TOOLTIP_ITEM_STYLE, TOOLTIP_LABEL_STYLE, TOOLTIP_STYLE } from '../../components/charts/chartTheme';
import { DASH_COLORS, DashboardFrame, DashboardHeading, DashboardPanel, MetricCard } from '../../components/dashboard/DashboardUI';

const TRIAGE_CARDS = [
  { key: 'critical', label: 'Critical', tone: 'critical', match: (p) => p.risk_category === 'critical' },
  { key: 'high', label: 'High risk', tone: 'high', match: (p) => p.risk_category === 'high' },
  { key: 'watch', label: 'Watch', tone: 'warning', match: (p) => p.risk_category === 'medium' },
  { key: 'stable', label: 'Stable', tone: 'stable', match: (p) => p.risk_category === 'low' },
  { key: 'no_data', label: 'Stale / no data', tone: 'neutral', match: (p) => p.risk_category === 'no_data' || p.data_status === 'stale' || p.data_status === 'empty' },
];
const RISK_COLORS = { critical: DASH_COLORS.critical, high: DASH_COLORS.high, medium: DASH_COLORS.medium, low: DASH_COLORS.low, no_data: DASH_COLORS.neutral };
const SEVERITIES = ['critical', 'high', 'medium', 'low'];
const MIX_PILL = { critical: 'pill-critical', high: 'pill-high', medium: 'pill-medium', low: 'pill-low', no_data: 'pill-neutral' };

function activityByWindow(alerts) {
  const now = Date.now();
  const windowMs = 3 * 60 * 60 * 1000;
  const first = now - 8 * windowMs;
  return Array.from({ length: 8 }, (_, index) => {
    const start = first + index * windowMs;
    const end = index === 7 ? now + 1 : start + windowMs;
    const inWindow = alerts.filter((alert) => {
      const at = new Date(alert.created_at).getTime();
      return at >= start && at < end;
    });
    return {
      time: index === 0 ? '24h ago' : new Date(start).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      critical: inWindow.filter((alert) => alert.severity === 'critical').length,
      high: inWindow.filter((alert) => alert.severity === 'high').length,
      medium: inWindow.filter((alert) => alert.severity === 'medium').length,
      low: inWindow.filter((alert) => alert.severity === 'low').length,
    };
  });
}

export default function TriagePage() {
  const { patients, loading, error, lastUpdated, refetch } = usePatients();
  const { data: devices, error: devicesError, refetch: refetchDevices } = useFetch(() => adminApi.getClinicalDevices(), { interval: POLL_INTERVAL_MS });
  const { alerts, error: alertsError, refresh: refreshAlerts, acknowledge } = useAlertStore();
  const [filter, setFilter] = useState(null);
  const [selectedPatientId, setSelectedPatientId] = useState(null);

  const activePatient = useMemo(() => {
    if (!patients.length) return null;
    const explicit = patients.find((p) => p.id === Number(selectedPatientId));
    if (explicit) return explicit;
    return [...patients].sort(
      (a, b) => new Date(b.last_reading_at ?? 0) - new Date(a.last_reading_at ?? 0)
    )[0];
  }, [patients, selectedPatientId]);

  const { data: liveReadings, refetch: refetchLiveReadings } = useFetch(
    () => (activePatient ? patientsApi.getReadings(activePatient.id) : Promise.resolve({ data: [] })),
    { deps: [activePatient?.id], interval: POLL_INTERVAL_MS }
  );
  const { data: thresholdRows } = useFetch(() => adminApi.getThresholds());
  const thresholdLimits = useMemo(
    () => Object.fromEntries((thresholdRows ?? []).map((row) => [row.parameter, row.value])),
    [thresholdRows]
  );

  const recentAlerts = useMemo(() => {
    const since = Date.now() - 24 * 60 * 60 * 1000;
    return alerts.filter((alert) => new Date(alert.created_at).getTime() >= since)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }, [alerts]);
  const filteredPatients = useMemo(() => {
    const card = TRIAGE_CARDS.find((item) => item.key === filter);
    return [...patients].filter((patient) => !card || card.match(patient)).sort((a, b) =>
      (RISK_CATEGORIES[a.risk_category]?.rank ?? 9) - (RISK_CATEGORIES[b.risk_category]?.rank ?? 9) ||
      new Date(b.last_reading_at ?? 0) - new Date(a.last_reading_at ?? 0));
  }, [patients, filter]);
  const riskMix = useMemo(() => [
    { key: 'critical', name: 'Critical', color: RISK_COLORS.critical },
    { key: 'high', name: 'High risk', color: RISK_COLORS.high },
    { key: 'medium', name: 'Watch', color: RISK_COLORS.medium },
    { key: 'low', name: 'Stable', color: RISK_COLORS.low },
    { key: 'no_data', name: 'No data', color: RISK_COLORS.no_data },
  ].map((item) => ({ ...item, value: patients.filter((patient) => patient.risk_category === item.key).length })).filter((item) => item.value > 0), [patients]);
  const alertActivity = useMemo(() => activityByWindow(recentAlerts), [recentAlerts]);
  const now = Date.now();
  const offlineDevices = (devices ?? []).filter((device) => device.status === 'active' &&
    (!device.last_seen_at || now - new Date(device.last_seen_at).getTime() > STALE_AFTER_MINUTES * 60 * 1000)).length;
  const totalAlerts = recentAlerts.length;
  const refreshAll = () => { refetch(); refetchDevices(); refreshAlerts(); refetchLiveReadings(); };

  return (
    <DashboardFrame>
      <DashboardHeading title="Ward overview" subtitle="A live view of patient acuity, device connectivity, and recent alerts." updatedAt={lastUpdated} onRefresh={refreshAll} error={error || devicesError || alertsError} />

      <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-3 2xl:grid-cols-6">
        {TRIAGE_CARDS.map((card) => (
          <MetricCard key={card.key} label={card.label} value={patients.filter(card.match).length} note="Active monitoring roster" tone={card.tone} icon={card.key} onClick={() => setFilter(filter === card.key ? null : card.key)} active={filter === card.key} />
        ))}
        <MetricCard label="Offline devices" value={devices ? offlineDevices : '—'} note="Active devices quiet for 10+ minutes" tone={offlineDevices ? 'high' : 'neutral'} icon="neutral" />
      </div>

      {(error || devicesError || alertsError) && <div role="alert" className="notice notice-warn mb-5">Could not refresh all ward data. Showing the last available readings where available.</div>}

      <div className="mb-6 grid gap-5 lg:grid-cols-2 2xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)_minmax(0,1.1fr)]">
        {activePatient ? (
          <LiveVitalsGraphs
            compact
            className="lg:col-span-2 2xl:col-span-1"
            readings={liveReadings ?? []}
            thresholds={thresholdLimits}
            bench={activePatient.patient_code.startsWith('BENCH-')}
            stale={activePatient.data_status === 'stale' || minutesSince(activePatient.last_reading_at) > STALE_AFTER_MINUTES}
            patientCode={activePatient.patient_code}
            headerControls={
              <div className="flex flex-wrap items-center gap-2">
                {patients.length > 1 && (
                  <select
                    aria-label="Select monitored patient for live graph"
                    value={activePatient.id}
                    onChange={(e) => setSelectedPatientId(Number(e.target.value))}
                    className="min-h-[32px] rounded-full border border-white/80 bg-white/70 px-3 text-xs font-medium text-ink shadow-[inset_0_1px_0_#fff]"
                  >
                    {patients.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.patient_code} ({p.device_code})
                      </option>
                    ))}
                  </select>
                )}
                <Link
                  to={`/patients/${activePatient.id}`}
                  className="inline-flex min-h-[32px] items-center rounded-full border border-white/80 bg-white/70 px-3 text-xs font-semibold text-brand shadow-[inset_0_1px_0_#fff] hover:bg-white"
                >
                  Open patient →
                </Link>
              </div>
            }
          />
        ) : (
          <DashboardPanel title="Live sensor waveforms" subtitle="Real-time temperature, heart rate, and blood oxygen stream." className="lg:col-span-2 2xl:col-span-1">
            {loading ? <Skeleton rows={4} /> : <EmptyState message="No patients are currently being monitored." />}
          </DashboardPanel>
        )}

        <DashboardPanel elevated className="flex flex-col">
          <h2 className="sr-only">Ward overview patient acuity</h2>
          {loading ? <Skeleton rows={4} /> : patients.length === 0 ? <EmptyState message="No patients are currently being monitored." /> : (
            <div className="flex flex-1 flex-col items-center justify-center">
              <div className="gauge-wrap" role="img" aria-label={`Current patient distribution by alert-derived risk category: ${riskMix.map((item) => `${item.value} ${item.name}`).join(', ')}`}>
                <div className="gauge-halo" />
                <ResponsiveContainer>
                  <PieChart>
                    <Pie data={[{ value: 1 }]} dataKey="value" innerRadius="80%" outerRadius="83%" stroke="none" isAnimationActive={false} fill="rgba(255,255,255,0.85)" />
                    <Pie data={riskMix} dataKey="value" nameKey="name" innerRadius="86%" outerRadius="96%" paddingAngle={riskMix.length > 1 ? 4 : 0} cornerRadius={8} startAngle={90} endAngle={-270} stroke="none" isAnimationActive={false}>
                      {riskMix.map((item) => <Cell key={item.name} fill={item.color} />)}
                    </Pie>
                    <Tooltip contentStyle={TOOLTIP_STYLE} itemStyle={TOOLTIP_ITEM_STYLE} formatter={(value, name) => [`${value} patients`, name]} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="gauge-core">
                  <span className="text-[0.62rem] font-semibold uppercase leading-tight tracking-[0.1em] text-muted">Ward overview<br />patient acuity</span>
                  <span className="mt-1 text-[3rem] font-bold leading-none tracking-[-0.04em] text-ink tabular-nums">{patients.length}</span>
                  <span className="text-sm font-semibold text-ink">monitored</span>
                </div>
              </div>
              <p className="mt-3 text-center text-xs text-muted">{patients.length} patients on the active monitoring roster</p>
            </div>
          )}
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {riskMix.map((item) => <span key={item.name} className={`pill ${MIX_PILL[item.key] ?? 'pill-neutral'} !px-3 !py-1 !text-[0.8rem]`}><b className="tabular-nums">{item.value}</b>{item.name}</span>)}
          </div>
        </DashboardPanel>

        <DashboardPanel title="Alert activity · Last 24 hours" subtitle="Stored alerts grouped into 3-hour windows. No projected or simulated values." className="flex flex-col">
          <div className="min-h-[240px] w-full flex-1" role="img" aria-label="Stacked area chart of recorded alerts by severity over the last 24 hours">
            <ResponsiveContainer>
              <AreaChart data={alertActivity} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
                <defs>
                  {SEVERITIES.map((severity) => <linearGradient key={severity} id={`ward-${severity}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={DASH_COLORS[severity]} stopOpacity={0.42} /><stop offset="100%" stopColor={DASH_COLORS[severity]} stopOpacity={0.02} /></linearGradient>)}
                </defs>
                <CartesianGrid {...GRID_PROPS} />
                <XAxis dataKey="time" tick={AXIS_TICK} axisLine={{ stroke: CHART_COLORS.axis }} tickLine={false} minTickGap={16} />
                <YAxis allowDecimals={false} tick={AXIS_TICK} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} labelStyle={TOOLTIP_LABEL_STYLE} itemStyle={TOOLTIP_ITEM_STYLE} cursor={CURSOR} />
                {SEVERITIES.map((severity) => <Area key={severity} type="monotone" dataKey={severity} stackId="alerts" stroke={DASH_COLORS[severity]} fill={`url(#ward-${severity})`} strokeWidth={2} activeDot={{ r: 4, fill: '#fff', stroke: DASH_COLORS[severity], strokeWidth: 2 }} />)}
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted">{SEVERITIES.map((severity) => <span key={severity} className="inline-flex items-center gap-2"><i className="status-dot" style={{ backgroundColor: DASH_COLORS[severity] }} />{severity[0].toUpperCase() + severity.slice(1)}</span>)}</div>
        </DashboardPanel>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(340px,1fr)]">
        <DashboardPanel title="Patient triage" subtitle="Highest acuity first · select a patient to open their readings and trends" action={<span className="text-xs text-muted tabular-nums">{filter ? `Filtered: ${filter}` : `${patients.length} active`}</span>}>
          {loading ? <Skeleton rows={5} /> : filteredPatients.length === 0 ? <EmptyState message={filter ? 'No monitored patients match this category.' : 'No patients currently under monitoring.'} action={filter ? { label: 'Clear filter', onClick: () => setFilter(null) } : undefined} /> : (
            <div className="overflow-x-auto">
              <table className="dashboard-table w-full min-w-[710px] text-left text-sm">
                <thead><tr>{['Patient', 'Risk', 'HR · bpm', 'SpO₂ · %', 'Temp · °C', 'Device', 'Last reading'].map((heading) => <th scope="col" key={heading} className="px-3 py-3">{heading}</th>)}</tr></thead>
                <tbody>{filteredPatients.map((patient) => {
                  const stale = patient.data_status === 'stale' || minutesSince(patient.last_reading_at) > STALE_AFTER_MINUTES;
                  const reading = patient.latest_reading;
                  const tint = patient.risk_category === 'critical' ? 'row-critical' : patient.risk_category === 'high' ? 'row-high' : '';
                  return <tr key={patient.id} className={`${tint} ${stale ? 'opacity-70' : ''}`}>
                    <td className="px-3 py-3.5 font-semibold"><Link to={`/patients/${patient.id}`} className="text-ink hover:text-brand hover:underline">{patient.patient_code}</Link></td>
                    <td className="px-3 py-3.5"><RiskBadge category={patient.risk_category} /></td>
                    <td className="px-3 py-3.5 font-medium">{reading?.hr ?? '—'}</td>
                    <td className="px-3 py-3.5 font-medium">{reading?.spo2 ?? '—'}</td>
                    <td className="px-3 py-3.5 font-medium">{reading?.temp == null ? '—' : reading.temp.toFixed(1)}</td>
                    <td className="px-3 py-3.5 text-muted">{patient.device_code}</td>
                    <td className="px-3 py-3.5 text-muted">{patient.last_reading_at ? timeAgo(patient.last_reading_at) : 'No reading'}</td>
                  </tr>;
                })}</tbody>
              </table>
            </div>
          )}
        </DashboardPanel>

        <DashboardPanel title="Recent alerts" subtitle={`${totalAlerts} recorded in the last 24 hours`} action={<Link to="/alerts" className="link-brand text-sm">All alerts</Link>}>
          {recentAlerts.length === 0 ? <EmptyState message="No alerts were recorded in the last 24 hours." /> : (
            <ul className="divide-y divide-[rgba(22,38,33,0.07)]">
              {recentAlerts.slice(0, 6).map((alert) => (
                <li key={alert.id} className="flex items-start gap-3 py-3">
                  <span className="status-dot mt-1.5" style={{ backgroundColor: DASH_COLORS[alert.severity] ?? DASH_COLORS.neutral, boxShadow: `0 0 0 3px ${DASH_COLORS[alert.severity] ?? DASH_COLORS.neutral}22` }} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2"><Link to={`/patients/${alert.patient_id}`} className="font-semibold text-ink hover:text-brand">{alert.patient_code}</Link><RiskBadge category={alert.severity} /><time className="text-[11px] text-muted tabular-nums">{clock(alert.created_at)}</time></div>
                    <p className="mt-1 text-[0.82rem] leading-5 text-ink/90">{alert.message}</p>
                  </div>
                  {!alert.acknowledged_at && <div className="shrink-0 pt-0.5"><AcknowledgeButton onAcknowledge={() => acknowledge(alert.id)} /></div>}
                </li>
              ))}
            </ul>
          )}
        </DashboardPanel>
      </div>
    </DashboardFrame>
  );
}
