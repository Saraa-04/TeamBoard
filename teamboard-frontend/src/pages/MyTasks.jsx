import { useMemo } from "react";
import EmptyState from "../components/ui/EmptyState";
import Icon from "../components/ui/Icon";
import { useToast } from "../context/hooks";
import { dueState, formatDueDate } from "../utils/format";
import { STATUSES, groupMyTasks } from "../utils/tasks";

const SECTIONS = [
  { key: "overdue", title: "Overdue" },
  { key: "upcoming", title: "Upcoming" },
  { key: "noDate", title: "No due date" },
  { key: "done", title: "Completed" }
];

export default function MyTasks({ state, onOpenTask }) {
  const toast = useToast();
  const { tasks, loading, error, reload, setStatus } = state;
  const groups = useMemo(() => groupMyTasks(tasks), [tasks]);

  const changeStatus = (id, status) =>
    setStatus(id, status).catch((err) => toast.error(err.message));

  if (loading && tasks.length === 0) {
    return (
      <div className="page-narrow" aria-busy="true">
        {[1, 2, 3].map((n) => <div key={n} className="skeleton skeleton-row" />)}
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-narrow">
        <div className="alert alert-error" role="alert">
          <Icon name="alert" size={18} />
          <span>{error}</span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={reload}>Retry</button>
        </div>
      </div>
    );
  }

  if (tasks.length === 0) {
    return (
      <div className="page-narrow">
        <EmptyState icon="tasks" title="Nothing assigned to you">
          When a teammate assigns you a task, it will show up here with its due date.
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="page-narrow">
      {SECTIONS.filter(({ key }) => groups[key].length > 0).map(({ key, title }) => (
        <section key={key} className="task-group" aria-labelledby={`group-${key}`}>
          <h2 id={`group-${key}`} className={key === "overdue" ? "text-danger" : ""}>
            {title} <span className="count-badge">{groups[key].length}</span>
          </h2>

          <ul className="task-rows">
            {groups[key].map((task) => {
              const due = dueState(task);
              const boardId = task.board?._id;

              return (
                <li key={task._id} className="task-row">
                  <button
                    type="button"
                    className="task-row-main"
                    onClick={() => boardId && onOpenTask(boardId, task._id)}
                  >
                    <span className={`priority-dot dot-${task.priority?.toLowerCase()}`} title={`${task.priority} priority`} />
                    <span className="task-row-title">{task.title}</span>
                    {task.board?.name && <span className="tag-chip">{task.board.name}</span>}
                  </button>

                  {task.dueDate && (
                    <span className={`meta due-${due}`}>
                      <Icon name="calendar" size={14} />
                      {formatDueDate(task.dueDate)}
                    </span>
                  )}

                  <select
                    value={task.status}
                    onChange={(event) => changeStatus(task._id, event.target.value)}
                    aria-label={`Status of ${task.title}`}
                  >
                    {STATUSES.map((status) => <option key={status}>{status}</option>)}
                  </select>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
