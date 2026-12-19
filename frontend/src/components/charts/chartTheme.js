// Shared Recharts theme for the NeoGuard soft-sage glass design system.
export const CHART_COLORS = {
  critical: '#D14B5A',
  high: '#E07A47',
  medium: '#D99B26',
  low: '#3A9D76',
  stable: '#3A9D76',
  neutral: '#9AAAA3',
  temp: '#E3A83A',
  hr: '#E07A47',
  spo2: '#3A9D76',
  track: 'rgba(22, 38, 33, 0.06)',
  grid: 'rgba(22, 38, 33, 0.07)',
  axis: 'rgba(22, 38, 33, 0.12)',
  text: '#52665E',
  ink: '#162621',
};

export const TOOLTIP_STYLE = {
  background: 'rgba(255, 255, 255, 0.92)',
  border: '1px solid rgba(255, 255, 255, 0.9)',
  borderRadius: 14,
  boxShadow: '0 10px 30px rgba(28, 56, 46, 0.14)',
  color: CHART_COLORS.ink,
  fontSize: 12,
  fontVariantNumeric: 'tabular-nums',
  backdropFilter: 'blur(12px)',
};
export const TOOLTIP_LABEL_STYLE = { color: CHART_COLORS.ink, fontWeight: 600, marginBottom: 2 };
export const TOOLTIP_ITEM_STYLE = { color: CHART_COLORS.ink };

export const AXIS_TICK = { fill: CHART_COLORS.text, fontSize: 11 };
export const GRID_PROPS = { stroke: CHART_COLORS.grid, strokeDasharray: '3 6' };
export const CURSOR = { stroke: 'rgba(22, 38, 33, 0.18)', strokeWidth: 1 };
