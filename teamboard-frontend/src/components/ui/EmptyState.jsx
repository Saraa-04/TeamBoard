import Icon from "./Icon";

export default function EmptyState({ icon = "inbox", title, children, action }) {
  return (
    <div className="empty-state">
      <span className="empty-icon">
        <Icon name={icon} size={28} />
      </span>
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

export function BoardSkeleton() {
  return (
    <div className="board" aria-busy="true" aria-label="Loading tasks">
      {[3, 2, 2, 1].map((cards, column) => (
        <div className="column" key={column}>
          <div className="skeleton skeleton-title" />
          {Array.from({ length: cards }).map((_, index) => (
            <div className="skeleton skeleton-card" key={index} />
          ))}
        </div>
      ))}
    </div>
  );
}
