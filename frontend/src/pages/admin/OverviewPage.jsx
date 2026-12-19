import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { adminApi } from '../../api/admin';
import { useFetch } from '../../hooks/useFetch';
import { POLL_INTERVAL_MS } from '../../utils/constants';
import HealthBadge from '../../components/ui/HealthBadge';
import RiskBadge from '../../components/ui/Badge';
import Skeleton from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';
import { clock } from '../../utils/formatters';
import { ArrowRight } from 'lucide-react';
import { AXIS_TICK, CHART_COLORS, GRID_PROPS, TOOLTIP_ITEM_STYLE, TOOLTIP_LABEL_STYLE, TOOLTIP_STYLE } from '../../components/charts/chartTheme';
import { DASH_COLORS, DashboardFrame, DashboardHeading, DashboardPanel, MetricCard } from '../../components/dashboard/DashboardUI';

const tooltipStyle = TOOLTIP_STYLE;
const HEALTH_PILL = { Healthy: 'pill-low', 'Needs review': 'pill-medium', Failed: 'pill-critical' };
const HEALTH_COLORS = { ok: DASH_COLORS.stable, warn: DASH_COLORS.medium, fail: DASH_COLORS.critical };

export default function OverviewPage() {
  const { data, loading, error, refetch } = useFetch(() => adminApi.overview(), { interval: POLL_INTERVAL_MS });
  if (loading) return <DashboardFrame><Skeleton rows={6} /></DashboardFrame>;
  if (!data) {
    return <DashboardFrame><div role="alert" className="notice notice-error flex flex-wrap items-center gap-3">Could not load the system overview.<button onClick={refetch} className="glass-button glass-button-pill ml-auto">Try again</button></div></DashboardFrame>;
  }

  const deviceHealth = ['ok', 'warn', 'fail'].map((health) => ({
    name: health === 'ok' ? 'Healthy' : health === 'warn' ? 'Needs review' : 'Failed',
    value: data.device_health.filter((device) => device.health === health).length,
    color: HEALTH_COLORS[health],
  })).filter((item) => item.value > 0);
  const batteryRows = data.device_health.filter((device) => device.battery != null)
    .map((device) => ({ code: device.device_code, battery: Number(device.battery) }))
    .sort((a, b) => a.battery - b.battery);
  const failedComponents = data.device_health.filter((device) => device.health === 'fail').length;

  return (
    <DashboardFrame>
      <DashboardHeading eyebrow="NeoGuard · Administration" title="System overview" subtitle="Device fleet health, clinic connectivity, and staff access." onRefresh={refetch} error={error} />

      {data.attention.length > 0 && <div className="notice notice-warn mb-6">
        <div className="mb-2 font-semibold">Needs attention</div>
        <ul className="space-y-2">{data.attention.map((item, index) => <li key={index} className="flex flex-wrap items-center gap-3"><span className="mr-auto">{item.text}</span><Link to={`/admin/devices/${item.id}`} className="font-semibold text-[#6E4806] underline-offset-2 hover:underline">Open device</Link></li>)}</ul>
      </div>}

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-5">
        <MetricCard label="Devices online" value={`${data.devices_online}/${data.devices_total}`} note={`${Math.max(0, data.devices_total - data.devices_online)} not reporting`} tone={data.devices_online === data.devices_total ? 'stable' : 'warning'} icon="neutral" />
        <MetricCard label="Active sessions" value={data.active_sessions} note="Current device assignments" tone="stable" icon="stable" />
        <MetricCard label="High / critical alerts" value={data.critical_alerts} note={`${data.unacknowledged_critical} unacknowledged · 24h`} tone={data.critical_alerts ? 'critical' : 'stable'} icon="critical" />
        <MetricCard label="Sync lag" value={`${data.sync_lag_min} min`} note={data.sync_lag_min === 0 ? 'All active feeds current' : 'Latest active session delay'} tone={data.sync_lag_min > 10 ? 'warning' : 'stable'} icon="neutral" />
        <MetricCard label="Component failures" value={failedComponents} note="Devices with critical component faults" tone={failedComponents ? 'high' : 'stable'} icon="high" />
      </div>

      <div className="mb-6 grid gap-5 xl:grid-cols-[minmax(320px,0.85fr)_minmax(0,1.5fr)]">
        <DashboardPanel elevated title="Fleet health mix" subtitle={`${data.device_health.length} active devices · latest reported component state`}>
          {data.device_health.length === 0 ? <EmptyState message="No devices are registered yet." /> : (
            <>
              <div className="gauge-wrap !max-w-[260px]" role="img" aria-label="Device counts grouped by healthy, needs review, and failed status">
                <div className="gauge-halo" />
                <ResponsiveContainer>
                  <PieChart>
                    <Pie data={[{ value: 1 }]} dataKey="value" innerRadius="80%" outerRadius="83%" stroke="none" isAnimationActive={false} fill="rgba(255,255,255,0.85)" />
                    <Pie data={deviceHealth} dataKey="value" nameKey="name" innerRadius="86%" outerRadius="96%" paddingAngle={deviceHealth.length > 1 ? 4 : 0} cornerRadius={8} startAngle={90} endAngle={-270} stroke="none" isAnimationActive={false}>
                      {deviceHealth.map((item) => <Cell key={item.name} fill={item.color} />)}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} itemStyle={TOOLTIP_ITEM_STYLE} formatter={(value) => [`${value} devices`, 'Count']} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="gauge-core"><span className="text-[0.6rem] font-semibold uppercase tracking-[0.1em] text-muted">Fleet</span><span className="text-[2.6rem] font-bold leading-none tracking-[-0.04em] text-ink tabular-nums">{data.device_health.length}</span><span className="text-sm font-semibold text-ink">devices</span></div>
              </div>
              <div className="mt-5 flex flex-wrap justify-center gap-2">{deviceHealth.map((item) => <span key={item.name} className={`pill ${HEALTH_PILL[item.name] ?? 'pill-neutral'} !px-3 !py-1 !text-[0.8rem]`}><b className="tabular-nums">{item.value}</b>{item.name}</span>)}</div>
            </>
          )}
        </DashboardPanel>

        <DashboardPanel title="Latest battery by device" subtitle="Most recent stored telemetry · 20% low-battery threshold">
          {batteryRows.length === 0 ? <EmptyState message="Battery history will appear after devices send telemetry." /> : (
            <div className="dashboard-chart !h-[290px]" role="img" aria-label="Latest battery level percentages for registered devices">
              <ResponsiveContainer>
                <BarChart data={batteryRows} layout="vertical" margin={{ top: 5, right: 20, left: 2, bottom: 0 }}>
                  <defs>
                    <linearGradient id="battery-sage" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="#7CC7A5" /><stop offset="100%" stopColor={CHART_COLORS.stable} /></linearGradient>
                  </defs>
                  <CartesianGrid {...GRID_PROPS} horizontal={false} />
                  <XAxis type="number" domain={[0, 100]} unit="%" tick={AXIS_TICK} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="code" width={92} tick={{ ...AXIS_TICK, fill: CHART_COLORS.ink, fontWeight: 500 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} labelStyle={TOOLTIP_LABEL_STYLE} itemStyle={TOOLTIP_ITEM_STYLE} cursor={{ fill: 'rgba(255,255,255,0.35)' }} formatter={(value) => [`${value}%`, 'Battery']} />
                  <ReferenceLine x={20} stroke={CHART_COLORS.critical} strokeOpacity={0.75} strokeDasharray="5 5" label={{ value: '20%', position: 'top', fill: '#A8293A', fontSize: 10 }} />
                  <Bar dataKey="battery" name="Battery" radius={[0, 9999, 9999, 0]} maxBarSize={16} background={{ fill: 'rgba(22,38,33,0.05)', radius: 9999 }} isAnimationActive={false}>
                    {batteryRows.map((row) => <Cell key={row.code} fill={row.battery <= 20 ? DASH_COLORS.critical : row.battery <= 40 ? DASH_COLORS.high : 'url(#battery-sage)'} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </DashboardPanel>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(340px,0.9fr)]">
        <DashboardPanel title="Device health" subtitle="Current status and latest telemetry" action={<Link to="/admin/devices" className="link-brand text-sm">Manage devices</Link>}>
          {data.device_health.length === 0 ? <EmptyState message="No devices are registered yet." action={{ label: 'Register a device', onClick: () => { window.location.href = '/admin/devices'; } }} /> : (
            <div className="overflow-x-auto"><table className="dashboard-table w-full min-w-[650px] text-left text-sm">
              <thead><tr>{['Device', 'Health', 'Issue', 'Battery', 'WiFi'].map((heading) => <th scope="col" key={heading} className="px-3 py-3">{heading}</th>)}</tr></thead>
              <tbody>{data.device_health.map((device) => <tr key={device.id}>
                <td className="px-3 py-3"><Link to={`/admin/devices/${device.id}`} className="font-semibold text-ink hover:text-brand hover:underline">{device.device_code}</Link></td>
                <td className="px-3 py-3"><HealthBadge status={device.health} /></td>
                <td className="max-w-[240px] px-3 py-3 text-xs text-muted">{device.issue ?? '—'}</td>
                <td className="px-3 py-3">{device.battery != null ? `${device.battery}%` : '—'}</td>
                <td className="px-3 py-3">{device.wifi_dbm != null ? `${device.wifi_dbm} dBm` : '—'}</td>
              </tr>)}</tbody>
            </table></div>
          )}
        </DashboardPanel>

        <div className="space-y-5">
          <DashboardPanel title="Recent high and critical alerts" subtitle="Alerts from the last 24 hours">
            {data.recent_alerts.length === 0 ? <EmptyState message="No high or critical alerts in the last 24 hours." /> : <ul className="divide-y divide-[rgba(22,38,33,0.07)]">
              {data.recent_alerts.map((alert) => <li key={alert.id} className="flex flex-wrap items-center gap-2 py-3 text-sm">
                <time className="w-14 shrink-0 text-xs text-muted tabular-nums">{clock(alert.created_at)}</time><b className="text-ink">{alert.patient_code}</b><RiskBadge category={alert.severity} /><span className="min-w-[10rem] flex-1 text-xs text-ink/85">{alert.message}</span>
              </li>)}
            </ul>}
          </DashboardPanel>

          <DashboardPanel title="Staff access" subtitle="Pending account requests">
            {data.pending_users > 0 ? <><p className="mb-4 text-sm text-ink"><b className="tabular-nums">{data.pending_users}</b> requests need an administrator decision.</p><Link to="/admin/users" className="btn-primary">Review requests<ArrowRight size={15} aria-hidden="true" /></Link></> : <p className="text-sm text-muted">No staff requests are waiting.</p>}
          </DashboardPanel>
        </div>
      </div>
    </DashboardFrame>
  );
}
