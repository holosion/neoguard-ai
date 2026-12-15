export const LIVE_WINDOWS = {
  '5m': { label: '5 min', ms: 5 * 60 * 1000 },
  '15m': { label: '15 min', ms: 15 * 60 * 1000 },
  '30m': { label: '30 min', ms: 30 * 60 * 1000 },
};

// Transforms stored/streamed readings into chronological series for the live
// Temperature and Heart Rate + SpO2 charts without zero-filling missing sensors.
export function buildLiveSeries(readings = [], { windowKey = '15m', now = Date.now() } = {}) {
  const windowMs = (LIVE_WINDOWS[windowKey] ?? LIVE_WINDOWS['15m']).ms;

  const parsed = readings
    .map((r) => {
      const t = new Date(r?.recorded_at).getTime();
      if (!Number.isFinite(t)) return null;
      const temp = Number.isFinite(r.temp) ? r.temp : null;
      const hr = Number.isFinite(r.hr) ? r.hr : null;
      const spo2 = Number.isFinite(r.spo2) ? r.spo2 : null;
      if (temp === null && hr === null && spo2 === null) return null;
      return {
        t,
        recorded_at: r.recorded_at,
        temp,
        hr,
        spo2,
        quality: r.quality ?? 'ok',
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.t - b.t);

  if (parsed.length === 0) {
    return {
      tempSeries: [],
      cardioSeries: [],
      summary: {
        latestTemp: null,
        latestTempQuality: null,
        tempMin: null,
        tempMax: null,
        latestHr: null,
        latestHrQuality: null,
        latestSpo2: null,
        latestSpo2Quality: null,
        lastRecordedAt: null,
        isLive: false,
        hasEstimates: false,
      },
    };
  }

  const latestTimestamp = parsed[parsed.length - 1].t;
  const cutoff = latestTimestamp - windowMs;
  const windowed = parsed.filter((p) => p.t >= cutoff);

  const tempSeries = windowed
    .filter((p) => p.temp !== null)
    .map((p) => ({
      t: p.t,
      temp: p.temp,
      quality: p.quality,
    }));

  const cardioSeries = windowed
    .filter((p) => p.hr !== null || p.spo2 !== null)
    .map((p) => ({
      t: p.t,
      hr: p.hr,
      spo2: p.spo2,
      quality: p.quality,
    }));

  const findLatest = (key) => {
    for (let i = windowed.length - 1; i >= 0; i -= 1) {
      if (windowed[i][key] !== null) return windowed[i];
    }
    return null;
  };

  const lastTempPoint = findLatest('temp');
  const lastHrPoint = findLatest('hr');
  const lastSpo2Point = findLatest('spo2');
  const temps = tempSeries.map((p) => p.temp);

  const ageFromNow = now - latestTimestamp;
  const isLive = ageFromNow >= -10000 && ageFromNow <= 20000;
  const hasEstimates = windowed.some((p) => p.quality !== 'ok');

  return {
    tempSeries,
    cardioSeries,
    summary: {
      latestTemp: lastTempPoint ? lastTempPoint.temp : null,
      latestTempQuality: lastTempPoint ? lastTempPoint.quality : null,
      tempMin: temps.length ? Math.min(...temps) : null,
      tempMax: temps.length ? Math.max(...temps) : null,
      latestHr: lastHrPoint ? lastHrPoint.hr : null,
      latestHrQuality: lastHrPoint ? lastHrPoint.quality : null,
      latestSpo2: lastSpo2Point ? lastSpo2Point.spo2 : null,
      latestSpo2Quality: lastSpo2Point ? lastSpo2Point.quality : null,
      lastRecordedAt: parsed[parsed.length - 1].recorded_at,
      isLive,
      hasEstimates,
    },
  };
}
