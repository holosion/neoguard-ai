export const RISK_CATEGORIES = {
  critical: { label: 'Critical', bg: 'pill-critical', text: '', rank: 0 },
  high: { label: 'High', bg: 'pill-high', text: '', rank: 1 },
  medium: { label: 'Medium', bg: 'pill-medium', text: '', rank: 2 },
  low: { label: 'Low', bg: 'pill-low', text: '', rank: 3 },
  no_data: { label: 'No data', bg: 'pill-neutral', text: '', rank: 4 },
};

export const DEVICE_STATUS = {
  online: { label: 'Online' },
  stale: { label: 'Stale' },
  offline: { label: 'Offline' },
};

// A reading older than this is shown as stale (muted, with a banner).
export const STALE_AFTER_MINUTES = 10;
export const POLL_INTERVAL_MS = 5000;

export const PARAMETER_LABELS = { hr: 'Heart rate', spo2: 'SpO₂', temp: 'Temperature', ai: 'AI trend', quality: 'Sensor quality' };

// Roles that may register patients and start or end sessions. The backend currently allows admin and clinician only.
// If nurses are allowed later, add 'nurse' here and the buttons appear for them.
export const SESSION_MANAGER_ROLES = ['admin', 'clinician'];
