import { Activity, AlertTriangle, RadioTower, RefreshCw, Zap } from 'lucide-react';
import { CHART_COLORS } from '../charts/chartTheme';

export const DASH_COLORS = {
  critical: CHART_COLORS.critical,
  high: CHART_COLORS.high,
  medium: CHART_COLORS.medium,
  low: CHART_COLORS.low,
  stable: CHART_COLORS.stable,
  neutral: CHART_COLORS.neutral,
  blue: CHART_COLORS.stable,
  purple: '#7D9C8F',
  grid: CHART_COLORS.grid,
  text: CHART_COLORS.text,
};

export function DashboardFrame({ children, className = '' }) {
  return <div className={`dashboard-page ${className}`}>{children}</div>;
}

export function DashboardPanel({ title, subtitle, action, children, className = '', elevated = false }) {
  return (
    <section className={`dashboard-panel ${elevated ? 'glass-elevated' : ''} ${className}`}>
      {(title || action) && (
        <header className="mb-4 flex flex-wrap items-start gap-3">
          <div className="mr-auto min-w-0">
            {title && <h2 className="panel-title">{title}</h2>}
            {subtitle && <p className="panel-subtitle">{subtitle}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

const ICONS = { critical: AlertTriangle, high: AlertTriangle, watch: Zap, stable: Activity, no_data: Activity, neutral: RadioTower };

export function MetricCard({ label, value, note, tone = 'blue', icon = 'neutral', onClick, active = false }) {
  const Icon = ICONS[icon] ?? Activity;
  const classes = `metric-card metric-${tone} ${active ? 'metric-selected' : ''} ${onClick ? 'metric-interactive' : ''}`;
  const content = (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="metric-label">{label}</span>
        <span className="metric-icon"><Icon size={17} strokeWidth={1.8} aria-hidden="true" /></span>
      </div>
      <div className="metric-value">{value}</div>
      <div className="metric-note">{note}</div>
    </>
  );
  return onClick ? <button type="button" onClick={onClick} aria-pressed={active} className={classes}>{content}</button> : <div className={classes}>{content}</div>;
}

export function DashboardHeading({ title, subtitle, updatedAt, onRefresh, error, eyebrow = 'NeoGuard · Live monitoring', actions = null, before = null }) {
  return (
    <div className="mb-7 flex flex-wrap items-end gap-x-4 gap-y-3">
      <div className="mr-auto min-w-0">
        {before}
        <p className="eyebrow mb-2">{eyebrow}</p>
        <h1 className="text-[1.9rem] font-bold leading-tight tracking-[-0.025em] text-ink md:text-[2.4rem]">{title}</h1>
        {subtitle && <p className="mt-1.5 text-[0.95rem] text-muted">{subtitle}</p>}
      </div>
      <div className="text-right text-xs text-muted tabular-nums">
        {updatedAt && <span>Updated {updatedAt.toLocaleTimeString()}</span>}
        {error && <span role="status" className="block font-medium text-watch-ink">Refresh failed · showing last available data</span>}
      </div>
      {onRefresh && <button onClick={onRefresh} className="dashboard-button"><RefreshCw size={15} aria-hidden="true" />Refresh data</button>}
      {actions}
    </div>
  );
}
