import { useState } from 'react';
import { motion } from 'framer-motion';
import { HARDWARE_HOTSPOTS, TONE_HEX } from './hardwareHotspots';

const FEEDBACK_OVERLAY = {
  stable: { color: '#3A9D76', label: 'IN RANGE · STABLE', pulse: false },
  watch: { color: '#D99B26', label: 'WATCH · HYPOTHERMIA TREND', pulse: true },
  critical: { color: '#D14B5A', label: 'CRITICAL · ALARM ACTIVE', pulse: true },
};

export default function StickyHardwareStage({
  chapter,
  reducedMotion = false,
  feedbackState = 'stable',
  selectedHotspot,
  onSelectHotspot,
  mouseTilt = { x: 0, y: 0 },
}) {
  const [hoveredId, setHoveredId] = useState(null);
  const cam = reducedMotion
    ? { scale: 1, x: 0, y: 0, rotateX: 0, rotateY: 0 }
    : chapter.camera;

  const tiltX = reducedMotion ? 0 : mouseTilt.y * -3.5;
  const tiltY = reducedMotion ? 0 : mouseTilt.x * 4.5;
  const activeSet = new Set(chapter.activeIds ?? []);
  const focusedId = hoveredId || selectedHotspot?.id;
  const feedbackVisual = FEEDBACK_OVERLAY[feedbackState] ?? FEEDBACK_OVERLAY.stable;
  const isFeedbackChapter = chapter.id === 'feedback';
  const isSensingChapter = chapter.id === 'sensing';

  return (
    <div
      className="relative flex h-full w-full items-center justify-center overflow-hidden select-none"
      style={{ perspective: '1200px' }}
    >
      {/* Ambient sage-mint halo behind the hardware */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-75"
        style={{
          background:
            'radial-gradient(65% 55% at 50% 50%, rgba(255,255,255,0.65) 0%, rgba(220,234,226,0.28) 55%, transparent 100%)',
        }}
      />

      {/* 3D Transformed Photographic Stage */}
      <motion.div
        className="relative w-full max-w-[1180px] will-change-transform"
        animate={{
          scale: cam.scale,
          x: `${cam.x}%`,
          y: `${cam.y}%`,
          rotateX: cam.rotateX + tiltX,
          rotateY: cam.rotateY + tiltY,
        }}
        transition={
          reducedMotion
            ? { duration: 0.15 }
            : { type: 'spring', stiffness: 68, damping: 20, mass: 0.9 }
        }
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* Photo container with soft glass frame */}
        <div className="relative overflow-hidden rounded-[26px] border border-white/80 bg-white/40 shadow-[0_28px_80px_rgba(22,38,33,0.14),inset_0_1px_0_rgba(255,255,255,0.9)]">
          <img
            src="/images/neoguard-hardware.jpg"
            alt="NeoGuard hardware prototype: MB102 breadboard power supply, ESP32-S3, RGB LED, active buzzer, ST7789 NEOGUARD display, MAX30102 pulse oximeter, and MLX90614 infrared temperature sensor"
            className="block h-auto w-full object-cover"
            draggable={false}
          />

          {/* Subtle vignette for callout legibility */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(85% 75% at 50% 50%, transparent 55%, rgba(22, 38, 33, 0.12) 100%)',
            }}
          />

          {/* Chapter 3: Pulsing clinical sensing rings over MAX30102 & MLX90614 */}
          {isSensingChapter && !reducedMotion && (
            <>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#E07A47] animate-ping"
                style={{ left: '80.5%', top: '38.5%', width: '5.5%', aspectRatio: '1/1', opacity: 0.55 }}
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#D99B26] animate-ping"
                style={{ left: '89.2%', top: '37.5%', width: '5.5%', aspectRatio: '1/1', animationDelay: '400ms', opacity: 0.55 }}
              />
            </>
          )}

          {/* Chapter 5: Simulated RGB LED glow + Buzzer pulse + Display state badge */}
          {isFeedbackChapter && (
            <>
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full ${feedbackVisual.pulse && !reducedMotion ? 'animate-pulse' : ''}`}
                style={{
                  left: '33.2%',
                  top: '71.5%',
                  width: '4.5%',
                  aspectRatio: '1/1',
                  background: `radial-gradient(circle, ${feedbackVisual.color} 0%, ${feedbackVisual.color}66 45%, transparent 75%)`,
                  boxShadow: `0 0 28px 8px ${feedbackVisual.color}88`,
                }}
              />
              {feedbackState !== 'stable' && (
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 ${!reducedMotion ? 'animate-ping' : ''}`}
                  style={{
                    left: '50.3%',
                    top: '55.5%',
                    width: '6.5%',
                    aspectRatio: '1/1',
                    borderColor: feedbackVisual.color,
                  }}
                />
              )}
              <div
                className="pointer-events-none absolute -translate-x-1/2 rounded-full border px-2.5 py-0.5 text-[10px] font-bold tracking-wider shadow-md backdrop-blur-md"
                style={{
                  left: '62.2%',
                  top: '63.5%',
                  backgroundColor: 'rgba(255,255,255,0.9)',
                  borderColor: `${feedbackVisual.color}66`,
                  color: feedbackVisual.color,
                }}
              >
                {feedbackVisual.label}
              </div>
            </>
          )}

          {/* SVG Callout Leader Lines */}
          <svg
            aria-hidden="true"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            {HARDWARE_HOTSPOTS.map((spot) => {
              const isActive = activeSet.has(spot.id) || focusedId === spot.id;
              if (!isActive) return null;
              const tx = Math.min(92, Math.max(8, spot.x + spot.calloutOffset.dx));
              const ty = Math.min(90, Math.max(10, spot.y + spot.calloutOffset.dy));
              const stroke = TONE_HEX[spot.tone] ?? '#3A9D76';
              return (
                <g key={`line-${spot.id}`} opacity={focusedId && focusedId !== spot.id ? 0.4 : 0.9}>
                  <line
                    x1={spot.x}
                    y1={spot.y}
                    x2={tx}
                    y2={ty}
                    stroke={stroke}
                    strokeWidth="0.28"
                    strokeDasharray="0.9 0.7"
                  />
                  <circle cx={spot.x} cy={spot.y} r="0.55" fill={stroke} />
                </g>
              );
            })}
          </svg>

          {/* Interactive Hotspots + Frosted Callout Labels */}
          {HARDWARE_HOTSPOTS.map((spot) => {
            const isActive = activeSet.has(spot.id) || focusedId === spot.id;
            const isFocused = focusedId === spot.id;
            const hex = TONE_HEX[spot.tone] ?? '#3A9D76';
            const labelX = Math.min(89, Math.max(11, spot.x + spot.calloutOffset.dx));
            const labelY = Math.min(89, Math.max(10, spot.y + spot.calloutOffset.dy));

            return (
              <div key={spot.id}>
                <button
                  type="button"
                  onMouseEnter={() => setHoveredId(spot.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() => onSelectHotspot?.(spot)}
                  aria-label={`${spot.label}: ${spot.sublabel}`}
                  className="group absolute -translate-x-1/2 -translate-y-1/2 focus-visible:outline-none"
                  style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
                >
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full border-2 border-white shadow-md transition-transform duration-200 group-hover:scale-125 ${
                      isActive ? 'scale-110' : 'scale-90 opacity-70'
                    }`}
                    style={{
                      backgroundColor: hex,
                      boxShadow: isActive ? `0 0 0 5px ${hex}33, 0 4px 12px rgba(22,38,33,0.25)` : undefined,
                    }}
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-white" />
                  </span>
                </button>

                {isActive && (
                  <button
                    type="button"
                    onClick={() => onSelectHotspot?.(spot)}
                    onMouseEnter={() => setHoveredId(spot.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    className={`absolute hidden -translate-x-1/2 -translate-y-1/2 rounded-full border px-2.5 py-1 text-left transition-all duration-200 md:block ${
                      isFocused
                        ? 'z-20 scale-105 border-white bg-white/90 shadow-lg'
                        : 'z-10 border-white/75 bg-white/72 shadow-sm hover:bg-white/90'
                    }`}
                    style={{
                      left: `${labelX}%`,
                      top: `${labelY}%`,
                      backdropFilter: 'blur(12px)',
                      WebkitBackdropFilter: 'blur(12px)',
                    }}
                  >
                    <div className="flex items-center gap-1.5 whitespace-nowrap">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: hex }} />
                      <span className="text-[11px] font-semibold text-ink">{spot.label}</span>
                    </div>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
}
