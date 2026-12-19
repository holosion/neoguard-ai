import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { usePatientDetail } from '../../hooks/usePatientDetail';
import { useFetch } from '../../hooks/useFetch';
import { adminApi } from '../../api/admin';
import { useAlertStore } from '../../store/alertStore';
import RiskBadge from '../../components/ui/Badge';
import Skeleton from '../../components/ui/Skeleton';
import VitalsCard from '../../components/vitals/VitalsCard';
import StaleIndicator from '../../components/vitals/StaleIndicator';
import TrendChart, { metricsFor } from '../../components/charts/TrendChart';
import LiveVitalsGraphs from '../../components/charts/LiveVitalsGraphs';
import RiskScorePanel from '../../components/risk/RiskScorePanel';
import AlertTimeline from '../../components/alerts/AlertTimeline';
import { downloadCsv } from '../../utils/csv';
import { recoveredSync } from '../../utils/sync';
import { STALE_AFTER_MINUTES } from '../../utils/constants';
import { clock, minutesSince, timeAgo } from '../../utils/formatters';
import { ArrowLeft, Download } from 'lucide-react';
import { DashboardFrame, DashboardHeading } from '../../components/dashboard/DashboardUI';

export default function PatientDetailPage() {
  const { id } = useParams();
  const { patient, readings, risk, loading, error, refetch } = usePatientDetail(id);
  const { data: thresholdRows } = useFetch(() => adminApi.getThresholds());
  const alerts = useAlertStore((s) => s.alerts).filter((a) => a.patient_id === Number(id));
  const acknowledge = useAlertStore((s) => s.acknowledge);
  const [metric, setMetric] = useState('temp');

  if (loading) return <DashboardFrame><Skeleton rows={6} /></DashboardFrame>;
  if (!patient) {
    return (
      <DashboardFrame><div role="alert" className="notice notice-error flex flex-wrap items-center gap-3">
        Could not load this patient. Check your connection.
        <button onClick={refetch} className="glass-button glass-button-pill ml-auto">Try again</button>
      </div></DashboardFrame>
    );
  }

  const limits = Object.fromEntries((thresholdRows ?? []).map((row) => [row.parameter, row.value]));
  const bench = patient.patient_code.startsWith('BENCH-');
  const thresholdReady = ['hr_low', 'hr_high', 'spo2_low', 'temp_low', 'temp_moderate_low', 'temp_severe_low'].every((key) => limits[key] !== undefined);
  const stale = patient.data_status ? patient.data_status === 'stale' : minutesSince(patient.last_reading_at) > STALE_AFTER_MINUTES;
  const sync = patient.sync ?? recoveredSync(readings);

  return (
    <DashboardFrame className="space-y-5">
      <DashboardHeading
        before={<Link to="/" className="glass-button glass-button-pill mb-5 min-h-[34px] px-3.5 text-[0.8rem]"><ArrowLeft size={15} aria-hidden="true" />Back to triage</Link>}
        eyebrow="NeoGuard · Patient detail"
        title={patient.patient_code}
        subtitle={`${patient.device_code} · ${patient.session_started_at ? `Session started ${clock(patient.session_started_at)}` : 'No active session'} · Last reading ${timeAgo(patient.last_reading_at)}`}
        updatedAt={patient.last_reading_at ? new Date(patient.last_reading_at) : null}
        onRefresh={refetch}
        error={error}
        actions={
          <button onClick={() => downloadCsv(`${patient.patient_code}-readings.csv`, readings)} className="dashboard-button">
            <Download size={15} aria-hidden="true" />Export CSV
          </button>
        }
      />

      <div className="glass flex flex-wrap items-center gap-3 px-5 py-3.5">
        <RiskBadge category={patient.risk_category} />
        <span className="text-sm text-muted">{bench ? 'Bench test: live estimates refresh every 5 seconds. The 60-second signal check is shown separately; this is not a patient measurement.' : 'Live data refreshes every 5 seconds. The device publishes after a 60-second signal check; unstable readings are withheld.'}</span>
      </div>

      {error && <p role="alert" className="notice notice-warn">Could not refresh. Showing the last data received.</p>}
      {stale && <StaleIndicator lastReadingAt={patient.last_reading_at} />}
      {sync && sync.lost_count !== undefined && !(sync.lost_count > 0) && (
        <div className="notice notice-ok">
          <b>History recovered:</b> {sync.recovered_count} readings recorded offline ({clock(sync.period_start)} to {clock(sync.period_end)}) were saved on the device and synced later.{sync.lost_count === 0 ? ' 0 lost.' : ''}
        </div>
      )}
      {sync && sync.lost_count > 0 && (
        <div role="alert" className="notice notice-warn">
          <b>Gap in history:</b> {sync.lost_count} readings between {clock(sync.period_start)} and {clock(sync.period_end)} could not be recovered. The device storage was full.
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-3">
        {thresholdReady ? ['hr', 'spo2', 'temp'].map((m) => <VitalsCard key={m} metric={m} readings={readings} stale={stale} bench={bench} thresholds={{ hr: { low: limits.hr_low, high: limits.hr_high }, spo2: { low: limits.spo2_low }, temp: { low: bench ? 32 : limits.temp_low, moderate_low: limits.temp_moderate_low, severe_low: limits.temp_severe_low, surface: bench } }} />) : <p className="glass col-span-3 py-6 text-center text-sm text-muted">Loading server threshold configuration…</p>}
      </div>

      <LiveVitalsGraphs
        readings={readings}
        thresholds={limits}
        bench={bench}
        stale={stale}
        patientCode={patient.patient_code}
      />

      <section className="dashboard-panel">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="mr-auto">
            <h2 className="panel-title">Trend, last 30 min</h2>
            <p className="panel-subtitle">Server-stored readings with configured out-of-range bands.</p>
          </div>
          {thresholdReady && (
            <div className="segmented" role="group" aria-label="Trend metric">
              {Object.entries(metricsFor(limits, bench)).map(([k, v]) => (
                <button key={k} type="button" onClick={() => setMetric(k)} aria-pressed={metric === k}>
                  {v.label}
                </button>
              ))}
            </div>
          )}
        </div>
        {thresholdReady ? <TrendChart readings={readings} metric={metric} alerts={alerts} thresholds={limits} bench={bench} /> : <p className="py-10 text-center text-sm text-muted">Loading server threshold configuration…</p>}
        {thresholdReady && <p className="mt-3 text-xs text-muted">{bench ? 'Dashed amber lines are live bench estimates. The surface low-temperature limit is 32°C; clinical threshold settings are unchanged.' : 'Shaded bands show server configured out-of-range values. Triangles mark alerts.'}</p>}
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <RiskScorePanel risk={risk} />
        <AlertTimeline alerts={alerts} onAcknowledge={acknowledge} />
      </div>
    </DashboardFrame>
  );
}
