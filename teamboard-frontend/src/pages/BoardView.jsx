import { useMemo, useRef, useState } from "react";
import Column from "../components/board/Column";
import TaskModal from "../components/board/TaskModal";
import Icon from "../components/ui/Icon";
import EmptyState, { BoardSkeleton } from "../components/ui/EmptyState";
import { AvatarStack } from "../components/ui/Avatar";
import { useToast } from "../context/hooks";
import { COLUMNS, PRIORITIES, boardStats, canEdit, filterTasks } from "../utils/tasks";

export default function BoardView({
  board,
  tasksState,
  people,
  currentUserId,
  focusTaskId,
  onFocusHandled
}) {
  const toast = useToast();
  const { tasks, loading, error, reload, createTask, updateTask, moveTask, deleteTask, patchTask } = tasksState;
  const role = board.myRole;
  const editable = canEdit(role);

  const [filters, setFilters] = useState({ search: "", priority: "All", assignee: "All" });
  // modal = null | { mode: "create", status } | { mode: "edit", id }
  const [modal, setModal] = useState(null);
  const [draggingId, setDraggingId] = useState(null);
  const draggingRef = useRef(null);

  // Reset filters and any open dialog when switching boards
  const [shownBoardId, setShownBoardId] = useState(board._id);
  if (shownBoardId !== board._id) {
    setShownBoardId(board._id);
    setFilters({ search: "", priority: "All", assignee: "All" });
    setModal(null);
  }

  // A task requested from the "My Tasks" page opens once it has loaded
  const focusedTask = focusTaskId ? tasks.find((task) => task._id === focusTaskId) : null;
  const activeModal = modal || (focusedTask ? { mode: "edit", id: focusedTask._id } : null);

  const openTask =
    activeModal?.mode === "edit" ? tasks.find((task) => task._id === activeModal.id) : null;

  const closeModal = () => {
    setModal(null);
    onFocusHandled();
  };

  // The task was deleted by a teammate while its dialog was open
  if (modal?.mode === "edit" && !loading && !openTask) setModal(null);

  const stats = useMemo(() => boardStats(tasks), [tasks]);
  const visible = useMemo(() => filterTasks(tasks, filters), [tasks, filters]);
  const tagOptions = useMemo(
    () => [...new Set(tasks.map((task) => task.tag).filter(Boolean))].sort(),
    [tasks]
  );
  const filtersActive =
    filters.search || filters.priority !== "All" || filters.assignee !== "All";

  const setFilter = (key) => (event) =>
    setFilters((current) => ({ ...current, [key]: event.target.value }));

  // ----- drag and drop -----

  const handleDragStart = (event, id) => {
    draggingRef.current = id;
    setDraggingId(id);
    event.dataTransfer.setData("text/plain", id);
    event.dataTransfer.effectAllowed = "move";
  };

  const handleDragEnd = () => {
    draggingRef.current = null;
    setDraggingId(null);
  };

  const handleDrop = (status) => {
    const id = draggingRef.current;
    handleDragEnd();
    if (!id) return;

    moveTask(id, status).catch((err) => toast.error(err.message));
  };

  const saveTask = (data) =>
    activeModal.mode === "create" ? createTask(data) : updateTask(activeModal.id, data);

  return (
    <div className="board-view">
      <div className="toolbar">
        <div className="search-box">
          <Icon name="search" size={18} />
          <input
            type="search"
            value={filters.search}
            onChange={setFilter("search")}
            placeholder="Search tasks, categories or people"
            aria-label="Search tasks"
          />
        </div>

        <select value={filters.priority} onChange={setFilter("priority")} aria-label="Filter by priority">
          <option value="All">All priorities</option>
          {PRIORITIES.map((priority) => (
            <option key={priority} value={priority}>{priority} priority</option>
          ))}
        </select>

        <select value={filters.assignee} onChange={setFilter("assignee")} aria-label="Filter by assignee">
          <option value="All">Everyone</option>
          <option value="Unassigned">Unassigned</option>
          {people.map((person) => (
            <option key={person._id} value={person._id}>{person.name}</option>
          ))}
        </select>

        {filtersActive && (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setFilters({ search: "", priority: "All", assignee: "All" })}
          >
            Clear filters
          </button>
        )}

        <div className="toolbar-spacer" />

        <AvatarStack people={people} />

        {editable && (
          <button type="button" className="btn btn-primary" onClick={() => setModal({ mode: "create", status: "Todo" })}>
            <Icon name="plus" size={18} />
            New task
          </button>
        )}
      </div>

      <section className="stats" aria-label="Board progress">
        <div className="progress-card">
          <div className="progress-text">
            <span>Progress</span>
            <strong>{stats.percent}%</strong>
          </div>
          <div className="progress-track" role="progressbar" aria-valuenow={stats.percent} aria-valuemin={0} aria-valuemax={100} aria-label="Tasks completed">
            <div className="progress-fill" style={{ width: `${stats.percent}%` }} />
          </div>
          <span className="muted">{stats.done} of {stats.total} tasks done</span>
        </div>

        <div className="stat"><span>To do</span><strong>{stats.todo}</strong></div>
        <div className="stat"><span>In progress</span><strong>{stats.inProgress}</strong></div>
        <div className="stat"><span>In review</span><strong>{stats.inReview}</strong></div>
        <div className={`stat ${stats.overdue ? "stat-alert" : ""}`}>
          <span>Overdue</span><strong>{stats.overdue}</strong>
        </div>
      </section>

      {error && (
        <div className="alert alert-error" role="alert">
          <Icon name="alert" size={18} />
          <span>{error}</span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={reload}>Retry</button>
        </div>
      )}

      {loading ? (
        <BoardSkeleton />
      ) : tasks.length === 0 && !error ? (
        <EmptyState
          icon="tasks"
          title="This board is empty"
          action={
            editable && (
              <button type="button" className="btn btn-primary" onClick={() => setModal({ mode: "create", status: "Todo" })}>
                <Icon name="plus" size={18} /> Create the first task
              </button>
            )
          }
        >
          {editable
            ? "Add a task to start planning. Teammates see it the moment you save."
            : "The owner hasn't added any tasks yet."}
        </EmptyState>
      ) : (
        <div className="board">
          {COLUMNS.map((column) => (
            <Column
              key={column.status}
              column={column}
              tasks={visible.filter((task) => task.status === column.status)}
              editable={editable}
              draggingId={draggingId}
              onOpen={(id) => setModal({ mode: "edit", id })}
              onAdd={(status) => setModal({ mode: "create", status })}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
              onDropTask={handleDrop}
            />
          ))}
        </div>
      )}

      {activeModal && (activeModal.mode === "create" || openTask) && (
        <TaskModal
          key={activeModal.mode === "create" ? "new" : activeModal.id}
          task={activeModal.mode === "edit" ? openTask : null}
          defaultStatus={activeModal.status}
          people={people}
          tagOptions={tagOptions}
          role={role}
          currentUserId={currentUserId}
          onSave={saveTask}
          onDelete={deleteTask}
          onAttachmentsChange={(attachments) => patchTask(activeModal.id, { attachments })}
          onClose={closeModal}
        />
      )}
    </div>
  );
}
