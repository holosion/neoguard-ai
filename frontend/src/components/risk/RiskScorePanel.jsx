const STATUS_TEXT = {
  unmonitored: 'This patient has no active monitoring session.',
  insufficient_data: 'Not enough recent readings to estimate a score yet. The model needs about two minutes of continuous readings.',
  stale: 'The latest reading is too old to estimate a score.',
  model_unavailable: 'The risk model is not available. Threshold alerts still work.',
  disabled: 'The risk model is turned off. Threshold alerts still work.',
  threshold_configuration_mismatch: 'The risk model does not match the current alert thresholds, so it is paused. Threshold alerts still work.',
};

export default function RiskScorePanel({ risk }) {
  const notice = risk?.notice ?? 'Experimental score. It does not replace clinical judgement or the alerts.';
  if (!risk || risk.score == null) {
    return (
      <div className="dashboard-panel h-full">
        <h2 className="panel-title mb-2">Experimental risk score</h2>
        <p className="text-sm text-muted">{STATUS_TEXT[risk?.status] ?? 'No score available.'}</p>
        <p className="mt-3 text-xs text-muted">{notice}</p>
      </div>
    );
  }
  return (
    <div className="dashboard-panel h-full">
      <h2 className="panel-title mb-3 flex flex-wrap items-center gap-2">
        Experimental risk score <span className="tabular-nums">{risk.score.toFixed(2)}</span>
        <span className={`pill ${risk.warning ? 'pill-high' : 'pill-low'}`}>
          {risk.warning ? 'Warning' : 'No warning'}
        </span>
      </h2>
      {risk.factors.length > 0 && (
        <>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.08em] text-muted">What raised this score</p>
          <ul className="divide-y divide-[rgba(22,38,33,0.07)] text-sm">
            {risk.factors.map((f) => (
              <li key={f.label} className="flex justify-between py-1.5">
                <span>{f.label}</span>
                <span className="font-semibold tabular-nums text-ink">+{f.contribution.toFixed(2)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-muted">Contribution in log-odds. A larger number means more influence on the score.</p>
        </>
      )}
      <p className="mt-3 text-xs text-muted">{notice}</p>
    </div>
  );
}
