import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Menu } from 'lucide-react';
import Sidebar from './Sidebar';
import { useAlertStore } from '../../store/alertStore';
import { POLL_INTERVAL_MS } from '../../utils/constants';
import { tokenExpiry } from '../../utils/token';
import { useAuthStore } from '../../store/authStore';
import { dashboardPreview } from '../../utils/preview';

export default function Layout({ role }) {
  const actualRole = useAuthStore((s) => s.user?.role);
  const [open, setOpen] = useState(false);
  const [minsLeft, setMinsLeft] = useState(null);
  const refresh = useAlertStore((s) => s.refresh);

  // Keeps the alerts badge and Alerts page current while signed in.
  useEffect(() => {
    refresh();
    const t = setInterval(refresh, POLL_INTERVAL_MS);
    return () => clearInterval(t);
  }, [refresh]);

  // Warns when the sign-in is about to end, so staff are not logged out without notice.
  useEffect(() => {
    const check = () => {
      const exp = tokenExpiry();
      setMinsLeft(exp ? Math.ceil((exp - Date.now()) / 60000) : null);
    };
    check();
    const t = setInterval(check, 15000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="flex min-h-screen">
      {open && <div className="fixed inset-0 z-10 bg-[#162621]/25 backdrop-blur-sm md:hidden" onClick={() => setOpen(false)} aria-hidden="true" />}
      <Sidebar role={dashboardPreview ? role : actualRole ?? role} open={open} onClose={() => setOpen(false)} />
      <div className="min-w-0 flex-1">
        <header className="app-sidebar sticky top-0 z-[5] flex items-center gap-3 border-b border-r-0 px-4 py-3 md:hidden">
          <button onClick={() => setOpen(true)} aria-label="Open menu" className="glass-button min-h-[40px] px-2.5">
            <Menu size={20} />
          </button>
          <span className="font-bold tracking-[0.04em] text-ink">NEOGUARD</span>
        </header>
        {minsLeft !== null && minsLeft > 0 && minsLeft <= 5 && (
          <div role="status" className="notice notice-warn m-4 mb-0 md:mx-10 md:mt-6">
            Your sign-in ends in {minsLeft} min. Sign out and sign in again soon to avoid being interrupted.
          </div>
        )}
        <main className="app-main mx-auto w-full max-w-[1760px] px-4 py-5 md:px-10 md:py-9">
          {dashboardPreview && <div role="status" className="notice notice-warn mb-5">Dashboard preview — no live data is loaded. Changes are disabled.</div>}
          <Outlet />
        </main>
      </div>
    </div>
  );
}
