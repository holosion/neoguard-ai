#include "heart_rate_filter.h"
#include <cassert>
#include <cmath>
#include <iostream>

int main() {
  HeartRateBeatFilter filter;

  // 1. Simulate a 64 BPM heartbeat (937 ms period) with a strong dicrotic notch
  //    260 ms after every systolic peak. Without the 330 ms refractory period,
  //    this would double-count as ~128 BPM.
  uint32_t t = 1000;
  for (int i = 0; i < 8; ++i) {
    filter.recordBeat(t);
    // Dicrotic notch 260 ms after the systolic beat must be ignored.
    assert(!filter.recordBeat(t + 260));
    t += 937;
  }
  assert(filter.ready(t));
  assert(filter.bufferedBeats() == 7);
  assert(std::fabs(filter.medianBpm() - 64.0f) < 0.5f);

  // 2. Single-beat jump >25% from median (e.g., 130 BPM spike -> 462 ms interval)
  //    must be rejected without shifting the 64 BPM median.
  uint32_t spikeTime = t - 937 + 462; // 462 ms after last beat (~130 BPM)
  assert(!filter.recordBeat(spikeTime));
  assert(std::fabs(filter.medianBpm() - 64.0f) < 0.5f);

  // 3. Safeguard: 3 consecutive rejected beats at a genuine new HR (~110 BPM, 545 ms)
  //    must reset and adapt the buffer so the filter never gets permanently stuck.
  uint32_t newT = spikeTime;
  assert(!filter.recordBeat(newT + 545)); // reject #2
  assert(filter.recordBeat(newT + 1090)); // reject #3 -> adapts!
  assert(filter.bufferedBeats() == 1);
  assert(std::fabs(filter.medianBpm() - 110.1f) < 1.0f);

  // 4. Out-of-range physiological BPM (<40 BPM or >180 BPM) must be discarded.
  filter.reset();
  filter.recordBeat(1000);
  assert(!filter.recordBeat(1331)); // 331 ms -> 181.3 BPM (>180) rejected
  assert(!filter.recordBeat(3000)); // 2000 ms -> 30 BPM (<40) rejected, re-anchors to 3000
  assert(filter.recordBeat(3937));  // 937 ms -> 64 BPM accepted cleanly after re-anchor
  assert(std::fabs(filter.medianBpm() - 64.0f) < 0.5f);

  // 5. Finger-off reset clears buffer and reports 0 / not ready.
  filter.reset();
  assert(!filter.ready(4000));
  assert(filter.bufferedBeats() == 0);
  assert(filter.medianBpm() == 0.0f);

  // 6. Synthetic 25 Hz PPG IR waveform at 64 BPM with a prominent dicrotic notch
  //    at +260 ms after each systolic dip: verify observeSample() reports ~64 BPM, not ~128 BPM.
  const double periodMs = 60000.0 / 64.0;
  for (uint32_t ms = 0; ms < 10000; ms += 40) {
    double phase = std::fmod(static_cast<double>(ms), periodMs);
    double systolic = 800.0 * std::exp(-std::pow((phase - 120.0) / 45.0, 2.0));
    double dicrotic = 420.0 * std::exp(-std::pow((phase - 380.0) / 55.0, 2.0));
    uint32_t ir = static_cast<uint32_t>(110000.0 - systolic - dicrotic);
    filter.observeSample(ms, ir);
  }
  assert(filter.ready(10000));
  assert(std::fabs(filter.medianBpm() - 64.0f) < 3.0f);

  std::cout << "HeartRateBeatFilter (330ms refractory, dicrotic rejection, 25% outlier safeguard, 7-beat median, finger-off reset): PASS\n";
}
