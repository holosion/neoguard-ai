import { timeAgo } from '../../utils/formatters';

export default function StaleIndicator({ lastReadingAt }) {
  return (
    <div role="status" className="notice notice-warn">
      <b>Data may be outdated.</b> Last reading {timeAgo(lastReadingAt)}. The device keeps its readings and sends them when it reconnects.
    </div>
  );
}
