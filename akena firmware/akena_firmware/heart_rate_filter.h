#pragma once
#include <algorithm>
#include <cmath>
#include <cstdint>

// Beat-to-beat PPG heart rate filter with dicrotic-notch refractory dead time,
// physiological range & 25% jump rejection (with 3-reject adaptation safeguard),
// 7-beat rolling median, and immediate finger-off reset.
class HeartRateBeatFilter {
public:
  static constexpr unsigned WINDOW_BEATS = 7;
  static constexpr uint32_t REFRACTORY_MS = 330;
  static constexpr float MIN_BPM = 40.0f;
  static constexpr float MAX_BPM = 180.0f;
  static constexpr float MAX_DEVIATION_RATIO = 0.25f;
  static constexpr unsigned MAX_CONSECUTIVE_REJECTS = 3;
  static constexpr float MIN_PEAK_THRESHOLD = 25.0f;

  void reset() {
    for (unsigned i = 0; i < WINDOW_BEATS; ++i) beats_[i] = 0.0f;
    head_ = 0;
    count_ = 0;
    consecutiveRejects_ = 0;
    hasLastBeat_ = false;
    lastBeatMs_ = 0;
    lastAcceptedMs_ = 0;
    dcInit_ = false;
    dc_ = 0.0f;
    prevRawAc_ = 0.0f;
    prevAc_ = 0.0f;
    prevPrevAc_ = 0.0f;
    prevSampleMs_ = 0;
    peakEnv_ = 0.0f;
    sampleCount_ = 0;
  }

  // Feed one 25 Hz raw IR sample while finger contact is active.
  // Returns true whenever a new beat updates the rolling median buffer.
  bool observeSample(uint32_t nowMs, uint32_t ir) {
    if (!dcInit_) {
      dc_ = static_cast<float>(ir);
      dcInit_ = true;
      prevRawAc_ = 0.0f;
      prevAc_ = 0.0f;
      prevPrevAc_ = 0.0f;
      prevSampleMs_ = nowMs;
      peakEnv_ = 0.0f;
      sampleCount_ = 1;
      return false;
    }

    // Remove DC baseline; systolic blood influx increases IR absorption (IR dips),
    // so (dc - ir) peaks cleanly on each primary systolic pulse.
    dc_ += (static_cast<float>(ir) - dc_) * 0.08f;
    const float rawAc = dc_ - static_cast<float>(ir);
    const float ac = 0.5f * (rawAc + prevRawAc_);
    prevRawAc_ = rawAc;

    if (ac > peakEnv_) peakEnv_ = ac;
    else peakEnv_ *= 0.985f;

    bool accepted = false;
    if (sampleCount_ >= 3) {
      const float threshold = std::max(MIN_PEAK_THRESHOLD, peakEnv_ * 0.45f);
      if (prevAc_ > prevPrevAc_ && prevAc_ >= ac && prevAc_ >= threshold) {
        accepted = recordBeat(prevSampleMs_);
      }
    }

    prevPrevAc_ = prevAc_;
    prevAc_ = ac;
    prevSampleMs_ = nowMs;
    if (sampleCount_ < 10) ++sampleCount_;
    return accepted;
  }

  // Process a candidate beat timestamp through the 330 ms refractory period,
  // 40-180 BPM range check, 25% median jump rejection (3-reject safeguard),
  // and 7-beat circular buffer.
  bool recordBeat(uint32_t beatMs) {
    if (!hasLastBeat_) {
      hasLastBeat_ = true;
      lastBeatMs_ = beatMs;
      return false;
    }

    const uint32_t deltaMs = beatMs - lastBeatMs_;
    // 1. 330 ms refractory dead time rejects dicrotic notch double-counting.
    if (deltaMs < REFRACTORY_MS) {
      return false;
    }

    const float instBpm = 60000.0f / static_cast<float>(deltaMs);
    // 2a. Discard non-physiological BPM outside 40-180 BPM.
    if (!std::isfinite(instBpm) || instBpm < MIN_BPM || instBpm > MAX_BPM) {
      // Re-anchor after a long pause (>1.5 s / <40 BPM) so the next real beat recovers cleanly.
      if (deltaMs > 1500U) {
        lastBeatMs_ = beatMs;
      }
      return false;
    }

    lastBeatMs_ = beatMs;

    // 2b. Once >=3 valid beats are buffered, reject single-beat jumps >25% from median,
    // with a 3-consecutive-reject safeguard to adapt to genuine HR transitions.
    if (count_ >= 3) {
      const float med = medianBpm();
      if (std::fabs(instBpm - med) > MAX_DEVIATION_RATIO * med) {
        ++consecutiveRejects_;
        if (consecutiveRejects_ >= MAX_CONSECUTIVE_REJECTS) {
          head_ = 0;
          count_ = 0;
          consecutiveRejects_ = 0;
          pushBeat(instBpm, beatMs);
          return true;
        }
        return false;
      }
    }

    consecutiveRejects_ = 0;
    pushBeat(instBpm, beatMs);
    return true;
  }

  bool ready(uint32_t nowMs) const {
    return count_ >= 1 && (nowMs - lastAcceptedMs_ <= 3500U);
  }

  unsigned bufferedBeats() const { return count_; }

  float medianBpm() const {
    if (count_ == 0) return 0.0f;
    float sorted[WINDOW_BEATS];
    for (unsigned i = 0; i < count_; ++i) sorted[i] = beats_[i];
    std::sort(sorted, sorted + count_);
    if (count_ % 2 == 1) return sorted[count_ / 2];
    return 0.5f * (sorted[count_ / 2 - 1] + sorted[count_ / 2]);
  }

private:
  void pushBeat(float bpm, uint32_t beatMs) {
    beats_[head_] = bpm;
    head_ = (head_ + 1) % WINDOW_BEATS;
    if (count_ < WINDOW_BEATS) ++count_;
    lastAcceptedMs_ = beatMs;
  }

  float beats_[WINDOW_BEATS]{};
  unsigned head_ = 0;
  unsigned count_ = 0;
  unsigned consecutiveRejects_ = 0;
  bool hasLastBeat_ = false;
  uint32_t lastBeatMs_ = 0;
  uint32_t lastAcceptedMs_ = 0;
  bool dcInit_ = false;
  float dc_ = 0.0f;
  float prevRawAc_ = 0.0f;
  float prevAc_ = 0.0f;
  float prevPrevAc_ = 0.0f;
  uint32_t prevSampleMs_ = 0;
  float peakEnv_ = 0.0f;
  unsigned sampleCount_ = 0;
};
