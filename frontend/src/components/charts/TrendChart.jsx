import { CartesianGrid, Line, LineChart, ReferenceArea, ReferenceDot, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { clock } from '../../utils/formatters';
import { AXIS_TICK, CHART_COLORS, CURSOR, GRID_PROPS, TOOLTIP_ITEM_STYLE, TOOLTIP_LABEL_STYLE, TOOLTIP_STYLE } from './chartTheme';

const BAND_HIGH = 'rgba(224, 122, 71, 0.12)';
const BAND_CRIT = 'rgba(209, 75, 90, 0.11)';
const BAND_WATCH = 'rgba(217, 155, 38, 0.13)';
const METRIC_STROKE = { hr: CHART_COLORS.hr, spo2: CHART_COLORS.spo2, temp: CHART_COLORS.temp };

export const metricsFor = (t, bench = false) => ({
  hr: { label: 'Heart rate', unit: 'bpm', domain: bench ? [40, 220] : [80, 180], bands: [{ y1: bench ? 40 : 80, y2: t.hr_low, c: BAND_HIGH }, { y1: t.hr_high, y2: bench ? 220 : 180, c: BAND_HIGH }] },
  spo2: { label: 'SpO₂', unit: '%', domain: bench ? [50, 100] : [80, 100], bands: [{ y1: bench ? 50 : 80, y2: t.spo2_low, c: BAND_CRIT }] },
  temp: bench
    ? { label: 'Surface temperature', unit: '°C', domain: [30, 42], bands: [{ y1: 30, y2: 32, c: BAND_CRIT }] }
    : { label: 'Temperature', unit: '°C', domain: [35, 38], bands: [{ y1: t.temp_moderate_low, y2: t.temp_low, c: BAND_WATCH }, { y1: 35, y2: t.temp_moderate_low, c: BAND_CRIT }] },
});

const SEVERITY_COLOR = { critical: CHART_COLORS.critical, high: CHART_COLORS.high, medium: CHART_COLORS.medium, low: CHART_COLORS.low };

export default function TrendChart({ readings, metric, alerts = [], thresholds, bench = false }) {
  const m = metricsFor(thresholds, bench)[metric];
  const data = readings.filter((r) => (r.quality === 'ok' || (bench && r.quality === 'poor')) && r[metric] != null)
    .map((r) => ({ t: new Date(r.recorded_at).getTime(), hr: r.hr, spo2: r.spo2, temp: r.temp,
      stable: r.quality === 'ok' ? r[metric] : null, estimate: r.quality === 'poor' ? r[metric] : null }));
  if (data.length < 3) return <p className="py-10 text-center text-sm text-muted">Not enough readings to show a trend ({data.length} of 3 required).</p>;

  // Place each alert on the nearest reading for this metric (AI trend alerts show on every chart).
  const markers = alerts
    .filter((a) => a.parameter === metric || a.parameter === 'ai')
    .map((a) => {
      const ts = new Date(a.created_at).getTime();
      if (ts < data[0].t || ts > data[data.length - 1].t) return null;
      const near = data.reduce((best, d) => (Math.abs(d.t - ts) < Math.abs(best.t - ts) ? d : best));
      return { id: a.id, x: near.t, y: near[metric], color: SEVERITY_COLOR[a.severity] ?? CHART_COLORS.critical };
    })
    .filter(Boolean);

  return (
    <div style={{ width: '100%', height: 260 }} role="img" aria-label={`${m.label} over the selected time range, with shaded out-of-range bands and alert markers`}>
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 10, right: 16, bottom: 0, left: 0 }}>
          {m.bands.map((b, i) => <ReferenceArea key={i} y1={b.y1} y2={b.y2} fill={b.c} ifOverflow="hidden" />)}
          <CartesianGrid {...GRID_PROPS} vertical={false} />
          <XAxis dataKey="t" type="number" domain={['dataMin', 'dataMax']} tickFormatter={(t) => clock(new Date(t).toISOString())} tick={AXIS_TICK} axisLine={{ stroke: CHART_COLORS.axis }} tickLine={false} minTickGap={24} />
          <YAxis domain={m.domain} unit={` ${m.unit}`} width={70} tick={AXIS_TICK} axisLine={false} tickLine={false} />
          <Tooltip contentStyle={TOOLTIP_STYLE} labelStyle={TOOLTIP_LABEL_STYLE} itemStyle={TOOLTIP_ITEM_STYLE} cursor={CURSOR} labelFormatter={(t) => clock(new Date(t).toISOString())} formatter={(v, name) => [`${v} ${m.unit}`, name === 'estimate' ? `${m.label} estimate` : m.label]} />
          <Line type="monotone" dataKey={bench ? 'stable' : metric} stroke={METRIC_STROKE[metric] ?? CHART_COLORS.stable} strokeWidth={2.75} dot={false} isAnimationActive={false} />
          {bench && <Line type="monotone" dataKey="estimate" stroke={CHART_COLORS.medium} strokeDasharray="5 4" strokeWidth={2} dot={false} isAnimationActive={false} />}
          {markers.map((k) => (
            <ReferenceDot key={k.id} x={k.x} y={k.y} ifOverflow="visible"
              shape={({ cx, cy }) => <polygon points={`${cx},${cy - 12} ${cx - 7},${cy} ${cx + 7},${cy}`} fill={k.color} stroke="#fff" strokeWidth={1.5} />} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
