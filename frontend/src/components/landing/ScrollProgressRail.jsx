import { CHAPTERS } from './hardwareHotspots';

export default function ScrollProgressRail({ activeIndex, onNavigate }) {
  return (
    <nav
      aria-label="Story chapters"
      className="fixed right-4 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-end gap-2.5 lg:flex"
    >
      <div className="glass-strong flex flex-col gap-2 rounded-full border border-white/75 px-2.5 py-3.5">
        {CHAPTERS.map((ch, idx) => {
          const active = idx === activeIndex;
          return (
            <button
              key={ch.id}
              type="button"
              onClick={() => onNavigate(ch.id)}
              aria-current={active ? 'step' : undefined}
              aria-label={`Jump to ${ch.short}`}
              className="group flex items-center justify-end gap-2 text-right focus-visible:outline-none"
            >
              <span
                className={`pointer-events-none rounded-full border border-white/80 bg-white/90 px-2.5 py-0.5 text-[11px] font-semibold text-ink shadow-sm transition-all duration-150 ${
                  active
                    ? 'opacity-100 translate-x-0'
                    : 'opacity-0 translate-x-2 group-hover:opacity-100 group-hover:translate-x-0'
                }`}
              >
                {ch.num} · {ch.short}
              </span>
              <span
                className={`block rounded-full transition-all duration-200 ${
                  active
                    ? 'h-3 w-3 bg-[#3A9D76] ring-4 ring-[#3A9D76]/20'
                    : 'h-2 w-2 bg-[#52665E]/35 group-hover:bg-[#3A9D76]/75'
                }`}
              />
            </button>
          );
        })}
      </div>
    </nav>
  );
}
