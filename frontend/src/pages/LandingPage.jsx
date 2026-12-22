import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useReducedMotion } from 'framer-motion';
import {
  Activity, ArrowDown, ArrowRight, BellRing, Cpu, Database,
  HardDrive, HeartPulse, Radio, ShieldCheck, Thermometer, Volume2, X, Zap,
} from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { CHAPTERS, TONE_HEX } from '../components/landing/hardwareHotspots';
import StickyHardwareStage from '../components/landing/StickyHardwareStage';
import ScrollProgressRail from '../components/landing/ScrollProgressRail';
import CloudDashboardShowcase from '../components/landing/CloudDashboardShowcase';

const FEEDBACK_MODES = [
  { id: 'stable', label: 'Stable', pill: 'pill-low', desc: 'Green LED steady · Silent buzzer · Normal 5s telemetry sync' },
  { id: 'watch', label: 'Watch', pill: 'pill-medium', desc: 'Amber LED pulse · Hypothermia trend warning on ST7789' },
  { id: 'critical', label: 'Critical', pill: 'pill-critical', desc: 'Crimson LED strobe · Active buzzer alert · Immediate nurse escalation' },
];

export default function LandingPage() {
  const prefersReduced = useReducedMotion();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const userRole = useAuthStore((s) => s.user?.role);
  const dashboardTo = isAuthenticated ? (userRole === 'admin' ? '/admin' : '/') : '/login';

  const [activeIndex, setActiveIndex] = useState(0);
  const [feedbackState, setFeedbackState] = useState('stable');
  const [selectedHotspot, setSelectedHotspot] = useState(null);
  const [mouseTilt, setMouseTilt] = useState({ x: 0, y: 0 });
  const sectionRefs = useRef({});

  // Track which chapter is centered in the viewport
  useEffect(() => {
    const observers = [];
    CHAPTERS.forEach((ch, idx) => {
      const el = sectionRefs.current[ch.id];
      if (!el) return;
      const obs = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) setActiveIndex(idx);
        },
        { rootMargin: '-38% 0px -38% 0px', threshold: 0.05 }
      );
      obs.observe(el);
      observers.push(obs);
    });
    return () => observers.forEach((o) => o.disconnect());
  }, []);

  const scrollToChapter = useCallback((id) => {
    const el = sectionRefs.current[id];
    if (el) el.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
  }, [prefersReduced]);

  const handleMouseMove = (e) => {
    if (prefersReduced) return;
    const nx = (e.clientX / window.innerWidth) * 2 - 1;
    const ny = (e.clientY / window.innerHeight) * 2 - 1;
    setMouseTilt({ x: nx, y: ny });
  };

  const activeChapter = CHAPTERS[activeIndex] ?? CHAPTERS[0];
  const currentFeedback = FEEDBACK_MODES.find((m) => m.id === feedbackState) ?? FEEDBACK_MODES[0];

  return (
    <div
      onMouseMove={handleMouseMove}
      className="relative min-h-screen text-ink selection:bg-[#3A9D76]/20"
    >
      {/* Top Frosted Header */}
      <header className="sticky top-0 z-40 px-4 pt-3 md:px-8">
        <div className="glass-strong mx-auto flex max-w-[1440px] items-center justify-between gap-4 rounded-full px-4 py-2.5 md:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="logo-badge !h-9 !w-9" aria-hidden="true">
              <Activity size={18} strokeWidth={2.4} />
            </span>
            <div className="leading-tight">
              <span className="block text-sm font-bold tracking-[0.06em] text-ink">NEOGUARD</span>
              <span className="hidden text-[10px] font-semibold uppercase tracking-[0.12em] text-muted sm:block">
                Neonatal ICU Monitor
              </span>
            </div>
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-6 text-xs font-semibold text-muted md:flex">
            {CHAPTERS.slice(1).map((ch) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => scrollToChapter(ch.id)}
                className="transition-colors hover:text-ink"
              >
                {ch.short}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => scrollToChapter('power')}
              className="glass-button glass-button-pill hidden min-h-[36px] px-4 text-xs sm:inline-flex"
            >
              Explore Hardware
            </button>
            <Link to={dashboardTo} className="btn-primary min-h-[36px] px-4 text-xs">
              Open Live Dashboard <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <ScrollProgressRail activeIndex={activeIndex} onNavigate={scrollToChapter} />

      {/* Main Scroll-Telling Stage + Chapters 1–5 */}
      <div className="relative mx-auto max-w-[1520px] px-4 md:px-8">
        <div className="relative lg:grid lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-8">
          {/* Left Column: Chapters 1–5 */}
          <div className="relative z-10 space-y-12 pb-16 pt-6 lg:space-y-0 lg:pb-24 lg:pt-0">
            {/* Chapter 1: Hero */}
            <section
              ref={(el) => { sectionRefs.current.hero = el; }}
              id="hero"
              className="flex flex-col justify-center py-6 lg:min-h-[92vh] lg:py-16"
            >
              <div className="glass-strong p-6 md:p-8">
                <p className="eyebrow mb-3 flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-[#3A9D76]" />
                  NICU Hardware + Cloud Platform
                </p>
                <h1 className="text-[2.1rem] font-bold leading-[1.08] tracking-[-0.03em] text-ink md:text-[3rem]">
                  Every heartbeat. Every breath. Zero blind spots.
                </h1>
                <p className="mt-4 text-[0.98rem] leading-relaxed text-muted">
                  NeoGuard pairs an ESP32-S3 bedside sensor unit and dual-rail breadboard power architecture with real-time clinical triage, offline SD recovery, and AI-assisted risk scoring.
                </p>

                {/* Live-style vital badges */}
                <div className="mt-6 flex flex-wrap gap-2.5 tabular-nums">
                  <span className="pill pill-medium !px-3.5 !py-1.5 !text-xs">
                    <Thermometer size={14} aria-hidden="true" /> 36.8°C
                  </span>
                  <span className="pill pill-high !px-3.5 !py-1.5 !text-xs">
                    <HeartPulse size={14} aria-hidden="true" /> 128 bpm
                  </span>
                  <span className="pill pill-low !px-3.5 !py-1.5 !text-xs">
                    <Activity size={14} aria-hidden="true" /> 98% SpO₂
                  </span>
                </div>

                {/* CTAs */}
                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => scrollToChapter('power')}
                    className="btn-primary"
                  >
                    Explore the Hardware <ArrowDown size={15} aria-hidden="true" />
                  </button>
                  <Link to={dashboardTo} className="glass-button glass-button-pill">
                    Open Live Dashboard <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </section>

            {/* Mobile Hardware Preview */}
            <div className="lg:hidden">
              <StickyHardwareStage
                chapter={activeChapter}
                reducedMotion={prefersReduced}
                feedbackState={feedbackState}
                selectedHotspot={selectedHotspot}
                onSelectHotspot={setSelectedHotspot}
              />
            </div>

            {/* Chapter 2: Power & Core */}
            <section
              ref={(el) => { sectionRefs.current.power = el; }}
              id="power"
              className="flex flex-col justify-center lg:min-h-[85vh]"
            >
              <div className="glass-strong p-6 md:p-8">
                <div className="mb-3 flex items-center gap-2.5">
                  <span className="pill pill-low">02 · Power &amp; Core</span>
                  <span className="text-xs font-medium text-muted">Left / Center Stage</span>
                </div>
                <h2 className="text-2xl font-bold tracking-[-0.02em] text-ink md:text-[1.85rem]">
                  MB102 Dual-Rail 3.3V/5V &amp; ESP32-S3 Hub
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-muted">
                  Clean, noise-free power is essential for optical and infrared sensors. The MB102 breadboard supply regulates independent 3.3V and 5V rails with jumper selectors and 100µF + 100nF decoupling capacitors feeding the ESP32-S3.
                </p>
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <div className="glass-inner p-3.5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-ink">
                      <Zap size={15} className="text-[#3A9D76]" aria-hidden="true" /> MB102 Dual-Rail Supply
                    </div>
                    <p className="mt-1 text-xs text-muted">DC barrel / USB input, jumper-selectable 3.3V/5V rails, common ground bus.</p>
                  </div>
                  <div className="glass-inner p-3.5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-ink">
                      <Cpu size={15} className="text-[#3A9D76]" aria-hidden="true" /> ESP32-S3 Microcontroller
                    </div>
                    <p className="mt-1 text-xs text-muted">2.4 GHz Wi-Fi, 5s sensor polling, 60s stability check, and HTTPS batch sync.</p>
                  </div>
                </div>
              </div>
            </section>

            {/* Chapter 3: Clinical Sensing */}
            <section
              ref={(el) => { sectionRefs.current.sensing = el; }}
              id="sensing"
              className="flex flex-col justify-center lg:min-h-[85vh]"
            >
              <div className="glass-strong p-6 md:p-8">
                <div className="mb-3 flex items-center gap-2.5">
                  <span className="pill pill-high">03 · Clinical Sensing</span>
                  <span className="text-xs font-medium text-muted">Shared I2C Bus (GPIO 4/5)</span>
                </div>
                <h2 className="text-2xl font-bold tracking-[-0.02em] text-ink md:text-[1.85rem]">
                  MAX30102 Pulse Oximetry &amp; MLX90614 IR Temp
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-muted">
                  Two medical-grade I2C sensors capture continuous neonatal vitals without invasive probes. Unstable motion readings are flagged as estimates while verified packets trigger server-side clinical thresholds.
                </p>
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <div className="glass-inner p-3.5">
                    <div className="flex items-center justify-between text-xs font-semibold text-ink">
                      <span className="flex items-center gap-1.5"><HeartPulse size={15} className="text-[#E07A47]" aria-hidden="true" /> MAX30102</span>
                      <span className="font-mono text-[11px] text-muted">0x57</span>
                    </div>
                    <p className="mt-1 text-xs text-muted">Red &amp; IR optical PPG for Heart Rate (bpm) and Blood Oxygen (SpO₂ %).</p>
                  </div>
                  <div className="glass-inner p-3.5">
                    <div className="flex items-center justify-between text-xs font-semibold text-ink">
                      <span className="flex items-center gap-1.5"><Thermometer size={15} className="text-[#D99B26]" aria-hidden="true" /> MLX90614</span>
                      <span className="font-mono text-[11px] text-muted">0x5A</span>
                    </div>
                    <p className="mt-1 text-xs text-muted">Non-contact infrared thermopile for early hypothermia detection (°C).</p>
                  </div>
                </div>
              </div>
            </section>

            {/* Chapter 4: Offline Resilience */}
            <section
              ref={(el) => { sectionRefs.current.offline = el; }}
              id="offline"
              className="flex flex-col justify-center lg:min-h-[85vh]"
            >
              <div className="glass-strong p-6 md:p-8">
                <div className="mb-3 flex items-center gap-2.5">
                  <span className="pill pill-medium">04 · Offline Resilience</span>
                  <span className="text-xs font-medium text-muted">Zero Lost History</span>
                </div>
                <h2 className="text-2xl font-bold tracking-[-0.02em] text-ink md:text-[1.85rem]">
                  DS1302 RTC &amp; SPI microSD Buffering
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-muted">
                  When clinic Wi-Fi drops, NeoGuard never stops recording. Every reading is stamped with the DS1302 battery-backed real-time clock (<code className="rounded bg-white/70 px-1.5 py-0.5 text-xs">measured_at</code>) and logged to FAT32 microSD storage.
                </p>
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <div className="glass-inner p-3.5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-ink">
                      <HardDrive size={15} className="text-[#3A9D76]" aria-hidden="true" /> FAT32 microSD Queue
                    </div>
                    <p className="mt-1 text-xs text-muted">SPI storage buffers offline packets and deduplicates via device event IDs.</p>
                  </div>
                  <div className="glass-inner p-3.5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-ink">
                      <Database size={15} className="text-[#3A9D76]" aria-hidden="true" /> FastAPI + PostgreSQL Sync
                    </div>
                    <p className="mt-1 text-xs text-muted">Automatically backfills recovered history to the exact patient session.</p>
                  </div>
                </div>
              </div>
            </section>

            {/* Chapter 5: Bedside Feedback + Interactive Toggle */}
            <section
              ref={(el) => { sectionRefs.current.feedback = el; }}
              id="feedback"
              className="flex flex-col justify-center lg:min-h-[85vh]"
            >
              <div className="glass-strong p-6 md:p-8">
                <div className="mb-3 flex items-center gap-2.5">
                  <span className="pill pill-low">05 · Bedside Feedback</span>
                  <span className="text-xs font-medium text-muted">Interactive Simulation</span>
                </div>
                <h2 className="text-2xl font-bold tracking-[-0.02em] text-ink md:text-[1.85rem]">
                  ST7789 Display, RGB LED &amp; Active Buzzer
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-muted">
                  Nurses see vitals immediately on the 240×280 ST7789 SPI display. When thresholds breach, the common-cathode RGB LED and PN2222A-driven active buzzer alert staff right at the incubator.
                </p>

                {/* Interactive Stable / Watch / Critical Toggle */}
                <div className="glass-inner mt-5 p-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-[0.1em] text-muted">
                      Test Bedside Acuity State
                    </span>
                    <span className={`pill ${currentFeedback.pill}`}>{currentFeedback.label}</span>
                  </div>
                  <div className="segmented" role="group" aria-label="Simulate bedside feedback state">
                    {FEEDBACK_MODES.map((mode) => (
                      <button
                        key={mode.id}
                        type="button"
                        aria-pressed={feedbackState === mode.id}
                        onClick={() => setFeedbackState(mode.id)}
                      >
                        {mode.label}
                      </button>
                    ))}
                  </div>
                  <p className="mt-3 flex items-center gap-2 text-xs text-ink">
                    {feedbackState === 'critical' ? (
                      <BellRing size={14} className="shrink-0 text-[#D14B5A]" aria-hidden="true" />
                    ) : feedbackState === 'watch' ? (
                      <Radio size={14} className="shrink-0 text-[#D99B26]" aria-hidden="true" />
                    ) : (
                      <Volume2 size={14} className="shrink-0 text-[#3A9D76]" aria-hidden="true" />
                    )}
                    {currentFeedback.desc}
                  </p>
                </div>
              </div>
            </section>
          </div>

          {/* Right Column: Sticky 100vh Photographic 3D Scroll Stage */}
          <div className="hidden lg:block">
            <div className="sticky top-0 flex h-screen flex-col justify-center py-16">
              <StickyHardwareStage
                chapter={activeChapter}
                reducedMotion={prefersReduced}
                feedbackState={feedbackState}
                selectedHotspot={selectedHotspot}
                onSelectHotspot={setSelectedHotspot}
                mouseTilt={mouseTilt}
              />

              {/* Selected hotspot detail toast */}
              {selectedHotspot && (
                <div className="glass-strong mx-auto mt-3 flex max-w-xl items-start gap-3 px-4 py-3 text-xs">
                  <span
                    className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: TONE_HEX[selectedHotspot.tone] ?? '#3A9D76' }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-ink">
                      {selectedHotspot.label} <span className="font-normal text-muted">· {selectedHotspot.sublabel}</span>
                    </div>
                    <p className="mt-0.5 text-muted">{selectedHotspot.detail}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedHotspot(null)}
                    aria-label="Close component details"
                    className="rounded-full p-1 text-muted hover:bg-white/70 hover:text-ink"
                  >
                    <X size={14} />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Chapter 6: Cloud & Ward Triage */}
      <section
        ref={(el) => { sectionRefs.current.cloud = el; }}
        id="cloud"
        className="mx-auto max-w-[1440px] px-4 pb-20 pt-10 md:px-8"
      >
        <div className="mb-8 max-w-2xl">
          <span className="pill pill-low mb-3">06 · Cloud &amp; Ward Triage</span>
          <h2 className="text-3xl font-bold tracking-[-0.025em] text-ink md:text-[2.35rem]">
            From cribside hardware to ward-wide clinical clarity.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted md:text-base">
            Explore the three live workspaces inside the NeoGuard web platform: prioritize high-acuity infants, inspect live 5-second waveforms, and monitor device fleet health.
          </p>
        </div>

        <CloudDashboardShowcase dashboardTo={dashboardTo} />
      </section>

      {/* Footer */}
      <footer className="border-t border-[rgba(22,38,33,0.08)] bg-white/35 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-4 py-6 text-xs text-muted md:px-8">
          <div className="flex items-center gap-2 font-semibold text-ink">
            <ShieldCheck size={16} className="text-[#3A9D76]" aria-hidden="true" />
            NeoGuard Neonatal Monitor · ESP32-S3 + FastAPI + React
          </div>
          <div className="flex items-center gap-4">
            <Link to={dashboardTo} className="link-brand">Open Live Dashboard</Link>
            <Link to="/register" className="hover:text-ink">Request Staff Access</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
