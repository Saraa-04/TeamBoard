import Icon from "../ui/Icon";
import Avatar from "../ui/Avatar";
import { dueState, formatDueDate } from "../../utils/format";

export default function TaskCard({ task, editable, dragging, onOpen, onDragStart, onDragEnd }) {
  const due = dueState(task);
  const attachments = task.attachments?.length || 0;
  const comments = task.commentCount || 0;

  const handleKeyDown = (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onOpen();
    }
  };

  return (
    <article
      className={`task-card priority-${task.priority?.toLowerCase()} ${dragging ? "is-dragging" : ""}`}
      draggable={editable}
      onDragStart={(event) => onDragStart(event, task._id)}
      onDragEnd={onDragEnd}
      onClick={onOpen}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={0}
      aria-label={`${task.title}. ${task.priority} priority. ${task.status}. Press Enter to open.`}
    >
      <div className="task-card-top">
        {task.tag ? <span className="tag-chip">{task.tag}</span> : <span />}
        <span className={`priority-pill pill-${task.priority?.toLowerCase()}`}>
          <Icon name="flag" size={12} />
          {task.priority}
        </span>
      </div>

      <h4>{task.title}</h4>
      {task.description && <p className="task-desc">{task.description}</p>}

      <div className="task-card-footer">
        <div className="task-meta">
          {task.dueDate && (
            <span className={`meta due-${due}`} title={due === "overdue" ? "Overdue" : "Due date"}>
              <Icon name="calendar" size={14} />
              {formatDueDate(task.dueDate)}
            </span>
          )}
          {comments > 0 && (
            <span className="meta" title={`${comments} comment${comments === 1 ? "" : "s"}`}>
              <Icon name="message" size={14} />
              {comments}
            </span>
          )}
          {attachments > 0 && (
            <span className="meta" title={`${attachments} attachment${attachments === 1 ? "" : "s"}`}>
              <Icon name="paperclip" size={14} />
              {attachments}
            </span>
          )}
        </div>

        {task.assignedTo ? (
          <Avatar name={task.assignedTo.name} size={26} />
        ) : (
          <span className="unassigned" title="Unassigned" />
        )}
      </div>
    </article>
  );
}
