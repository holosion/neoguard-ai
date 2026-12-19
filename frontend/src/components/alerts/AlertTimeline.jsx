import RiskBadge from '../ui/Badge';
import AcknowledgeButton from './AcknowledgeButton';
import { clock } from '../../utils/formatters';

export default function AlertTimeline({ alerts, onAcknowledge }) {
  const sorted = [...alerts].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  return (
    <div className="dashboard-panel h-full">
      <h2 className="panel-title mb-3">Alerts timeline</h2>
      {sorted.length === 0 ? (
        <p className="text-sm text-muted">No alerts for this patient.</p>
      ) : (
        <ul className="divide-y divide-[rgba(22,38,33,0.07)]">
          {sorted.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3 text-sm">
              <span className="w-14 text-xs text-muted tabular-nums">{clock(a.created_at)}</span>
              <RiskBadge category={a.severity} />
              <span className="min-w-[12rem] flex-1 text-ink">{a.message}</span>
              {a.acknowledged_at ? (
                <span className="text-xs text-muted">Acknowledged by {a.acknowledged_by}, {clock(a.acknowledged_at)}</span>
              ) : (
                <AcknowledgeButton onAcknowledge={() => onAcknowledge(a.id)} />
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
