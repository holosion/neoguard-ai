const MAP = {
  ok: ['OK', 'pill-low'],
  warn: ['Warning', 'pill-medium'],
  fail: ['Failed', 'pill-critical'],
};

export default function HealthBadge({ status }) {
  const [label, cls] = MAP[status] ?? MAP.ok;
  return <span className={`pill ${cls}`}>{label}</span>;
}
