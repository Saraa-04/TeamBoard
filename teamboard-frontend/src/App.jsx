import { useCallback, useState } from "react";
import Auth from "./components/Auth";
import Sidebar from "./components/Sidebar";
import Topbar from "./components/Topbar";
import NewBoardModal from "./components/NewBoardModal";
import EmptyState from "./components/ui/EmptyState";
import Icon from "./components/ui/Icon";
import BoardView from "./pages/BoardView";
import MyTasks from "./pages/MyTasks";
import TeamMembers from "./pages/TeamMembers";
import { useAuth } from "./context/hooks";
import useTheme from "./hooks/useTheme";
import useRealtime, { useBoardRoom } from "./hooks/useRealtime";
import useBoards from "./hooks/useBoards";
import useTasks from "./hooks/useTasks";
import useBoardMembers from "./hooks/useBoardMembers";
import useMyTasks from "./hooks/useMyTasks";

function Splash() {
  return (
    <div className="splash" role="status" aria-label="Loading">
      <span className="spinner" />
    </div>
  );
}

// Everything that needs a signed-in user lives here, so hooks never run
// without one.
function Workspace({ user, logout }) {
  const { theme, toggle } = useTheme();
  const { status, reconnects } = useRealtime(true);

  const [page, setPage] = useState("board"); // board | mine | team
  const [menuOpen, setMenuOpen] = useState(false);
  const [showNewBoard, setShowNewBoard] = useState(false);
  const [focusTaskId, setFocusTaskId] = useState(null);

  const boardsState = useBoards({ user, reconnects });
  const { boards, selectedBoard, select } = boardsState;
  const boardId = selectedBoard?._id || null;

  useBoardRoom(boardId, reconnects);
  const tasksState = useTasks(boardId, reconnects);
  const membersState = useBoardMembers(boardId, reconnects);
  const myTasksState = useMyTasks(page === "mine", reconnects);

  const navigate = (next) => {
    setPage(next);
    setMenuOpen(false);
  };

  const openTaskFromMyTasks = (taskBoardId, taskId) => {
    select(taskBoardId);
    setFocusTaskId(taskId);
    setPage("board");
  };

  const clearFocus = useCallback(() => setFocusTaskId(null), []);

  const titles = {
    board: {
      title: selectedBoard?.name || "TeamBoard",
      subtitle: selectedBoard
        ? `${selectedBoard.myRole} · ${membersState.people.length || selectedBoard.memberCount || 1} member${(membersState.people.length || selectedBoard.memberCount || 1) === 1 ? "" : "s"}`
        : "Create a board to get started"
    },
    mine: { title: "My Tasks", subtitle: "Everything assigned to you, across all boards" },
    team: { title: "Team", subtitle: selectedBoard ? `People and access for "${selectedBoard.name}"` : "" }
  };

  const noBoards = !boardsState.loading && boards.length === 0;

  let content;
  if (page === "mine") {
    content = <MyTasks state={myTasksState} onOpenTask={openTaskFromMyTasks} />;
  } else if (boardsState.loading) {
    content = <Splash />;
  } else if (boardsState.error) {
    content = (
      <div className="page-narrow">
        <div className="alert alert-error" role="alert">
          <Icon name="alert" size={18} />
          <span>{boardsState.error}</span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={boardsState.reload}>Retry</button>
        </div>
      </div>
    );
  } else if (noBoards) {
    content = (
      <div className="page-narrow">
        <EmptyState
          icon="board"
          title="Create your first board"
          action={
            <button type="button" className="btn btn-primary" onClick={() => setShowNewBoard(true)}>
              <Icon name="plus" size={18} /> New board
            </button>
          }
        >
          Boards hold your tasks. Invite teammates to collaborate in real time.
        </EmptyState>
      </div>
    );
  } else if (page === "team") {
    content = (
      <TeamMembers
        board={selectedBoard}
        membersState={membersState}
        currentUserId={user.id}
        onRename={boardsState.renameBoard}
        onDelete={boardsState.deleteBoard}
        onLeave={boardsState.leaveBoard}
      />
    );
  } else if (selectedBoard) {
    content = (
      <BoardView
        board={selectedBoard}
        tasksState={tasksState}
        people={membersState.people}
        currentUserId={user.id}
        focusTaskId={focusTaskId}
        onFocusHandled={clearFocus}
      />
    );
  }

  const { title, subtitle } = titles[page];

  return (
    <div className="app-shell">
      <Sidebar
        page={page}
        onNavigate={navigate}
        boards={boards}
        selectedId={boardId}
        onSelectBoard={(id) => {
          select(id);
          if (page === "mine") setPage("board");
          setMenuOpen(false);
        }}
        onNewBoard={() => setShowNewBoard(true)}
        user={user}
        onLogout={logout}
        theme={theme}
        onToggleTheme={toggle}
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
      />

      <div className="main">
        <Topbar
          title={title}
          subtitle={subtitle}
          realtimeStatus={status}
          onMenu={() => setMenuOpen(true)}
        />
        <main className="content" id="main-content">{content}</main>
      </div>

      {showNewBoard && (
        <NewBoardModal
          onCreate={async (name) => {
            await boardsState.createBoard(name);
            setPage("board");
          }}
          onClose={() => setShowNewBoard(false)}
        />
      )}
    </div>
  );
}

export default function App() {
  const { user, checking, logout } = useAuth();

  if (checking) return <Splash />;
  if (!user) return <Auth />;

  return <Workspace user={user} logout={logout} />;
}
