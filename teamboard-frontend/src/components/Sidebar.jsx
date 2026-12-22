import Icon from "./ui/Icon";
import Avatar from "./ui/Avatar";
import { avatarHue } from "../utils/format";

const NAV = [
  { id: "board", label: "Board", icon: "board" },
  { id: "mine", label: "My Tasks", icon: "tasks" },
  { id: "team", label: "Team", icon: "users" }
];

export default function Sidebar({
  page,
  onNavigate,
  boards,
  selectedId,
  onSelectBoard,
  onNewBoard,
  user,
  onLogout,
  theme,
  onToggleTheme,
  open,
  onClose
}) {
  return (
    <>
      {open && <div className="sidebar-scrim" onClick={onClose} aria-hidden="true" />}

      <aside className={`sidebar ${open ? "is-open" : ""}`} aria-label="Main navigation">
        <div className="brand-mark">
          <span className="brand-logo">
            <Icon name="logo" size={20} />
          </span>
          TeamBoard
        </div>

        <nav>
          <p className="nav-heading">Workspace</p>
          {NAV.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-item ${page === item.id ? "active" : ""}`}
              aria-current={page === item.id ? "page" : undefined}
              onClick={() => onNavigate(item.id)}
            >
              <Icon name={item.icon} size={18} />
              {item.label}
            </button>
          ))}
        </nav>

        <div className="sidebar-boards">
          <div className="nav-heading-row">
            <p className="nav-heading">Boards</p>
            <button type="button" className="icon-btn icon-btn-dark" onClick={onNewBoard} aria-label="Create a new board">
              <Icon name="plus" size={16} />
            </button>
          </div>

          {boards.length === 0 && <p className="sidebar-empty">No boards yet.</p>}

          <ul>
            {boards.map((board) => (
              <li key={board._id}>
                <button
                  type="button"
                  className={`board-link ${board._id === selectedId ? "active" : ""}`}
                  onClick={() => onSelectBoard(board._id)}
                >
                  <span
                    className="board-dot"
                    style={{ background: `hsl(${avatarHue(board.name)} 75% 62%)` }}
                  />
                  <span className="board-link-name">{board.name}</span>
                  {board.myRole && board.myRole !== "Owner" && (
                    <span className="board-link-role">{board.myRole}</span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="sidebar-footer">
          <div className="user-chip">
            <Avatar name={user.name} size={34} />
            <div className="user-chip-text">
              <strong>{user.name}</strong>
              <span>{user.email}</span>
            </div>
          </div>

          <div className="sidebar-actions">
            <button type="button" className="icon-btn icon-btn-dark" onClick={onToggleTheme}
              aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}>
              <Icon name={theme === "dark" ? "sun" : "moon"} size={18} />
            </button>
            <button type="button" className="icon-btn icon-btn-dark" onClick={onLogout} aria-label="Log out">
              <Icon name="logout" size={18} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
