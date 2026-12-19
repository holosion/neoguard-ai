import { vitalStatus, trendArrow } from '../../utils/vitals';
import { latestMetricReading } from '../../utils/readingDisplay';

import { Droplet, HeartPulse, Thermometer } from 'lucide-react';

const META = { hr: ['Heart rate', 'bpm'], spo2: ['SpO₂', '%'], temp: ['Temperature', '°C'] };
const ICON = { hr: HeartPulse, spo2: Droplet, temp: Thermometer };
const ACCENT = { hr: '#E07A47', spo2: '#3A9D76', temp: '#D99B26' };

export default function VitalsCard({ metric, readings, stale, thresholds, bench = false }) {
  const [defaultLabel, unit] = META[metric];
  const label = bench && metric === 'temp' ? 'Surface temperature' : defaultLabel;
  const reading = bench ? latestMetricReading(readings, metric) : readings[readings.length - 1];
  const value = reading?.[metric] ?? null;
  const estimate = value != null && reading.quality !== 'ok';
  const trendReadings = bench ? readings.filter((item) => item[metric] != null) : readings;
  const status = estimate && metric !== 'temp' ? { ok: true, text: 'Live estimate — hold still' } : vitalStatus(metric, value, thresholds);
  const bad = !status.ok && !stale;
  const Icon = ICON[metric];
  return (
    <div className={`glass-strong vital-tile ${bad ? 'vital-tile-alert' : ''} ${stale ? 'opacity-75' : ''}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[0.78rem] font-semibold uppercase tracking-[0.1em] text-muted">{label}</span>
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/70 shadow-[inset_0_1px_0_#fff]" style={{ color: bad ? '#C25A28' : ACCENT[metric] }}><Icon size={16} strokeWidth={2} aria-hidden="true" /></span>
      </div>
      <div className={`mt-2 text-[2.4rem] font-bold leading-none tracking-[-0.03em] tabular-nums ${bad ? 'text-[#A4471C]' : 'text-ink'}`}>
        {value ?? '—'} <span className="text-base font-medium text-muted">{value != null && unit}</span>
      </div>
      <div className={`mt-3 text-sm font-medium ${bad ? 'text-[#A4471C]' : 'text-muted'}`}>
        {value != null ? `${trendArrow(trendReadings, metric)}. ${status.text}` : 'No reading'}
      </div>
      {estimate && <p className="mt-2 text-xs font-medium text-watch-ink">Estimate · signal check not yet passed</p>}
    </div>
  );
}
