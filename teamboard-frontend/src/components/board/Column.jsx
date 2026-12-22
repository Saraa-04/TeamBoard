import { useState } from "react";
import Icon from "../ui/Icon";
import TaskCard from "./TaskCard";

export default function Column({
  column,
  tasks,
  editable,
  draggingId,
  onOpen,
  onAdd,
  onDragStart,
  onDragEnd,
  onDropTask
}) {
  const [isOver, setIsOver] = useState(false);

  const handleDragOver = (event) => {
    if (!editable || !draggingId) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    setIsOver(true);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsOver(false);
    if (editable) onDropTask(column.status);
  };

  return (
    <section
      className={`column status-${column.status.replace(/\s+/g, "-").toLowerCase()} ${isOver ? "is-over" : ""}`}
      onDragOver={handleDragOver}
      onDragLeave={(event) => {
        // Ignore leave events that fire when moving over a child element
        if (!event.currentTarget.contains(event.relatedTarget)) setIsOver(false);
      }}
      onDrop={handleDrop}
      aria-label={`${column.title}, ${tasks.length} tasks`}
    >
      <header className="column-header">
        <span className="status-dot" />
        <h3>{column.title}</h3>
        <span className="count-badge">{tasks.length}</span>
      </header>

      <div className="column-body">
        {tasks.length === 0 ? (
          <p className="column-empty">{column.empty}</p>
        ) : (
          tasks.map((task) => (
            <TaskCard
              key={task._id}
              task={task}
              editable={editable}
              dragging={draggingId === task._id}
              onOpen={() => onOpen(task._id)}
              onDragStart={onDragStart}
              onDragEnd={onDragEnd}
            />
          ))
        )}
      </div>

      {editable && (
        <button type="button" className="add-task-btn" onClick={() => onAdd(column.status)}>
          <Icon name="plus" size={16} />
          Add task
        </button>
      )}
    </section>
  );
}
