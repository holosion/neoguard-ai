import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { clock } from '../../utils/formatters';
import { AXIS_TICK, CHART_COLORS, CURSOR, GRID_PROPS, TOOLTIP_ITEM_STYLE, TOOLTIP_LABEL_STYLE, TOOLTIP_STYLE } from './chartTheme';

export default function TelemetryChart({ data, label, unit, domain, threshold }) {
  if (data.length < 2) {
    return (
      <p className="py-10 text-center text-sm text-muted">
        {data.length === 1 ? `Latest ${label.toLowerCase()}: ${data[0].v} ${unit}. ` : 'No readings yet. '}History is not available because the backend stores only the latest value.
      </p>
    );
  }
  return (
    <div style={{ width: '100%', height: 200 }} role="img" aria-label={`${label} over the last 24 hours`}>
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
          <CartesianGrid {...GRID_PROPS} vertical={false} />
          <XAxis dataKey="t" type="number" domain={['dataMin', 'dataMax']} tickFormatter={(t) => clock(new Date(t).toISOString())} tick={AXIS_TICK} axisLine={{ stroke: CHART_COLORS.axis }} tickLine={false} minTickGap={24} />
          <YAxis domain={domain} unit={` ${unit}`} width={70} tick={AXIS_TICK} axisLine={false} tickLine={false} />
          <Tooltip contentStyle={TOOLTIP_STYLE} labelStyle={TOOLTIP_LABEL_STYLE} itemStyle={TOOLTIP_ITEM_STYLE} cursor={CURSOR} labelFormatter={(t) => clock(new Date(t).toISOString())} formatter={(v) => [`${v} ${unit}`, label]} />
          {threshold != null && <ReferenceLine y={threshold} stroke={CHART_COLORS.critical} strokeOpacity={0.7} strokeDasharray="5 4" />}
          <Line type="monotone" dataKey="v" stroke={CHART_COLORS.stable} strokeWidth={2.5} dot={false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
