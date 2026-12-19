import { NavLink } from 'react-router-dom';
import {
  Activity, Bell, CalendarClock, LayoutDashboard, LogOut, Monitor, Settings, User, UserCog, Users,
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { dashboardPreview } from '../../utils/preview';
import { useAlertStore, selectUnacknowledged } from '../../store/alertStore';

const NURSE_NAV = [
  { to: '/', label: 'Triage', end: true, icon: Activity },
  { to: '/patients', label: 'Patients', icon: Users },
  { to: '/alerts', label: 'Alerts', badge: true, icon: Bell },
  { to: '/devices', label: 'Devices', icon: Monitor },
  { to: '/profile', label: 'Profile', icon: User },
];
const ADMIN_NAV = [
  { to: '/admin', label: 'Overview', end: true, icon: LayoutDashboard },
  { to: '/admin/devices', label: 'Devices', icon: Monitor },
  { to: '/admin/patients', label: 'Patients', icon: Users },
  { to: '/admin/sessions', label: 'Sessions', icon: CalendarClock },
  { to: '/admin/alerts', label: 'Alerts', icon: Bell },
  { to: '/admin/users', label: 'Users', icon: UserCog },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

const initials = (name = '') => name.split(/[\s._-]+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('') || 'NG';

export default function Sidebar({ role, open, onClose }) {
  const { user, logout } = useAuthStore();
  const unack = useAlertStore(selectUnacknowledged);
  const items = role === 'admin' ? ADMIN_NAV : NURSE_NAV;
  const displayName = user?.username ?? user?.name ?? 'Signed in';
  return (
    <aside className={`${open ? 'flex' : 'hidden'} app-sidebar fixed inset-y-0 left-0 z-20 w-64 flex-col px-4 pb-5 pt-6 md:sticky md:top-0 md:flex md:h-screen md:shrink-0`}>
      <div className="flex items-center gap-3 px-2 pb-6">
        <span className="logo-badge" aria-hidden="true"><Activity size={20} strokeWidth={2.4} /></span>
        <div className="min-w-0 leading-tight">
          <div className="text-[1.05rem] font-bold tracking-[0.04em] text-ink">NEOGUARD</div>
          <div className="text-[0.68rem] font-medium uppercase tracking-[0.12em] text-muted">{role === 'admin' ? 'Administration' : 'Neonatal monitor'}</div>
        </div>
      </div>
      <div className="mx-2 mb-4 h-px bg-[rgba(22,38,33,0.07)]" aria-hidden="true" />
      <nav aria-label="Main" className="flex flex-col gap-1.5">
        {items.map((i) => {
          const Icon = i.icon;
          return (
            <NavLink
              key={i.to}
              to={i.to}
              end={i.end}
              onClick={onClose}
              className={({ isActive }) => `nav-item ${isActive ? 'nav-item-active' : ''}`}
            >
              <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
              <span>{i.label}</span>
              {i.badge && unack > 0 ? <span className="nav-badge"><span aria-hidden="true">{unack}</span><span className="sr-only">{unack} unacknowledged alerts</span></span> : null}
            </NavLink>
          );
        })}
      </nav>
      <div className="mt-auto border-t border-[rgba(22,38,33,0.07)] pt-4 text-sm">
        {dashboardPreview ? (
          <NavLink to={role === 'admin' ? '/' : '/admin'} onClick={onClose} className="glass-button w-full">
            {role === 'admin' ? 'View ward dashboard' : 'View admin dashboard'}
          </NavLink>
        ) : (
          <>
            <div className="flex items-center gap-3 px-1">
              <span className="avatar" aria-hidden="true">{initials(displayName)}</span>
              <div className="min-w-0">
                <div className="truncate font-semibold text-ink">{displayName}</div>
                <div className="text-xs text-muted">{role === 'admin' ? 'Administrator' : role === 'clinician' ? 'Clinical officer' : 'Nurse'}</div>
              </div>
            </div>
            <button onClick={logout} className="glass-button mt-3 w-full">
              <LogOut size={15} aria-hidden="true" /> Sign out
            </button>
          </>
        )}
      </div>
    </aside>
  );
}
