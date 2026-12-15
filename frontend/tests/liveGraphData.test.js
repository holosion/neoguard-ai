import test from 'node:test';
import assert from 'node:assert/strict';
import { buildLiveSeries } from '../src/utils/liveGraphData.js';

test('buildLiveSeries separates partial temperature and pulse packets without zero-filling', () => {
  const now = Date.parse('2026-12-15T11:00:12Z');
  const readings = [
    { recorded_at: '2026-12-15T11:00:05Z', temp: 33.4, hr: 118, spo2: 98, quality: 'poor' },
    { recorded_at: '2026-12-15T11:00:00Z', temp: 33.1, hr: null, spo2: null, quality: 'poor' },
    { recorded_at: '2026-12-15T11:00:10Z', temp: 33.6, hr: null, spo2: null, quality: 'ok' },
  ];

  const { tempSeries, cardioSeries, summary } = buildLiveSeries(readings, { windowKey: '5m', now });
  assert.equal(tempSeries.length, 3);
  assert.deepEqual(tempSeries.map((p) => p.temp), [33.1, 33.4, 33.6]);
  assert.equal(cardioSeries.length, 1);
  assert.equal(cardioSeries[0].hr, 118);
  assert.equal(cardioSeries[0].spo2, 98);
  assert.equal(summary.latestTemp, 33.6);
  assert.equal(summary.latestHr, 118);
  assert.equal(summary.latestSpo2, 98);
  assert.equal(summary.tempMin, 33.1);
  assert.equal(summary.tempMax, 33.6);
  assert.equal(summary.isLive, true);
  assert.equal(summary.hasEstimates, true);
});

test('buildLiveSeries respects selected time window and ignores malformed entries', () => {
  const now = Date.parse('2026-12-15T11:20:00Z');
  const readings = [
    { recorded_at: 'invalid-date', temp: 35.0, hr: 120, spo2: 97 },
    { recorded_at: '2026-12-15T11:00:00Z', temp: 34.0, hr: 115, spo2: 96, quality: 'ok' },
    { recorded_at: '2026-12-15T11:18:00Z', temp: 34.8, hr: 122, spo2: 98, quality: 'ok' },
    { recorded_at: '2026-12-15T11:19:55Z', temp: 35.1, hr: 124, spo2: 99, quality: 'ok' },
  ];

  const fiveMin = buildLiveSeries(readings, { windowKey: '5m', now });
  assert.equal(fiveMin.tempSeries.length, 2);
  assert.equal(fiveMin.cardioSeries.length, 2);
  assert.equal(fiveMin.summary.hasEstimates, false);

  const thirtyMin = buildLiveSeries(readings, { windowKey: '30m', now });
  assert.equal(thirtyMin.tempSeries.length, 3);
  assert.equal(thirtyMin.cardioSeries.length, 3);
});

test('buildLiveSeries handles empty readings cleanly', () => {
  const empty = buildLiveSeries([]);
  assert.deepEqual(empty.tempSeries, []);
  assert.deepEqual(empty.cardioSeries, []);
  assert.equal(empty.summary.latestTemp, null);
  assert.equal(empty.summary.isLive, false);
});
