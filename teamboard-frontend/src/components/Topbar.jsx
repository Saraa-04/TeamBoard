import Icon from "./ui/Icon";

const STATUS_LABEL = {
  online: "Live",
  connecting: "Reconnecting…",
  offline: "Offline"
};

export default function Topbar({ title, subtitle, onMenu, realtimeStatus, children }) {
  return (
    <header className="topbar">
      <button type="button" className="icon-btn menu-btn" onClick={onMenu} aria-label="Open navigation">
        <Icon name="menu" size={22} />
      </button>

      <div className="topbar-title">
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>

      <div className="topbar-actions">
        <span className={`live-pill live-${realtimeStatus}`} role="status">
          <span className="live-dot" />
          {STATUS_LABEL[realtimeStatus]}
        </span>
        {children}
      </div>
    </header>
  );
}
