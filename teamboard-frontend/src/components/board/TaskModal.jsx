import { useState } from "react";
import Modal from "../ui/Modal";
import ConfirmDialog from "../ui/ConfirmDialog";
import Icon from "../ui/Icon";
import CommentsSection from "./CommentsSection";
import AttachmentsSection from "./AttachmentsSection";
import { useToast } from "../../context/hooks";
import { toDateInput } from "../../utils/format";
import { PRIORITIES, STATUSES, canEdit, isOwner } from "../../utils/tasks";

const formFromTask = (task, defaultStatus) => ({
  title: task?.title || "",
  description: task?.description || "",
  tag: task?.tag || "",
  status: task?.status || defaultStatus || "Todo",
  priority: task?.priority || "Medium",
  assignedTo: task?.assignedTo?._id || "",
  dueDate: toDateInput(task?.dueDate)
});

// One dialog for creating a task and for viewing / editing an existing one.
// Viewers get the same dialog with every field read-only.
export default function TaskModal({
  task,
  defaultStatus,
  people,
  tagOptions,
  role,
  currentUserId,
  onSave,
  onDelete,
  onAttachmentsChange,
  onClose
}) {
  const toast = useToast();
  const isNew = !task;
  const editable = canEdit(role);

  const [form, setForm] = useState(() => formFromTask(task, defaultStatus));
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [titleError, setTitleError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Pick up changes teammates make while this is open, unless the user has
  // started typing (we never overwrite their edits)
  const [syncedAt, setSyncedAt] = useState(task?.updatedAt);
  if (!isNew && task.updatedAt !== syncedAt) {
    setSyncedAt(task.updatedAt);
    if (!dirty) setForm(formFromTask(task));
  }

  const set = (key) => (event) => {
    setForm((current) => ({ ...current, [key]: event.target.value }));
    setDirty(true);
    if (key === "title") setTitleError("");
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!editable) return;

    const title = form.title.trim();
    if (!title) {
      setTitleError("Give the task a title.");
      return;
    }

    try {
      setSaving(true);
      await onSave({
        title,
        description: form.description.trim(),
        tag: form.tag.trim(),
        status: form.status,
        priority: form.priority,
        assignedTo: form.assignedTo || null,
        dueDate: form.dueDate || null
      });
      toast.success(isNew ? "Task created" : "Task updated");
      setDirty(false);
      onClose();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    try {
      await onDelete(task._id);
      toast.success("Task deleted");
      onClose();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const readOnly = !editable;

  return (
    <Modal
      title={isNew ? "New task" : readOnly ? "Task details" : "Edit task"}
      size="lg"
      onClose={onClose}
    >
      <form className="task-form" onSubmit={submit} noValidate>
        <div className="task-form-main">
          <div className="field">
            <label htmlFor="task-title">Title</label>
            <input
              id="task-title"
              value={form.title}
              onChange={set("title")}
              maxLength={100}
              disabled={readOnly}
              aria-invalid={!!titleError}
              aria-describedby={titleError ? "task-title-error" : undefined}
              placeholder="What needs to be done?"
            />
            {titleError && <span id="task-title-error" className="field-error">{titleError}</span>}
          </div>

          <div className="field">
            <label htmlFor="task-description">Description</label>
            <textarea
              id="task-description"
              rows={5}
              value={form.description}
              onChange={set("description")}
              maxLength={1000}
              disabled={readOnly}
              placeholder={readOnly ? "No description." : "Add more detail, links or acceptance criteria…"}
            />
          </div>
        </div>

        <div className="task-form-side">
          <div className="field">
            <label htmlFor="task-status">Status</label>
            <select id="task-status" value={form.status} onChange={set("status")} disabled={readOnly}>
              {STATUSES.map((status) => (
                <option key={status}>{status}</option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="task-priority">Priority</label>
            <select id="task-priority" value={form.priority} onChange={set("priority")} disabled={readOnly}>
              {PRIORITIES.map((priority) => (
                <option key={priority}>{priority}</option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="task-assignee">Assignee</label>
            <select id="task-assignee" value={form.assignedTo} onChange={set("assignedTo")} disabled={readOnly}>
              <option value="">Unassigned</option>
              {people.map((person) => (
                <option key={person._id} value={person._id}>
                  {person.name}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="task-due">Due date</label>
            <input id="task-due" type="date" value={form.dueDate} onChange={set("dueDate")} disabled={readOnly} />
          </div>

          <div className="field">
            <label htmlFor="task-tag">Category</label>
            <input
              id="task-tag"
              list="tag-options"
              value={form.tag}
              onChange={set("tag")}
              maxLength={50}
              disabled={readOnly}
              placeholder="e.g. Design"
            />
            <datalist id="tag-options">
              {tagOptions.map((tag) => (
                <option key={tag} value={tag} />
              ))}
            </datalist>
          </div>
        </div>

        {readOnly && (
          <p className="readonly-note">
            <Icon name="eye" size={16} /> You have view-only access to this board.
          </p>
        )}

        <div className="task-form-actions">
          {!isNew && editable ? (
            <button type="button" className="btn btn-danger-ghost" onClick={() => setConfirmDelete(true)}>
              <Icon name="trash" size={16} />
              Delete task
            </button>
          ) : (
            <span />
          )}

          <div className="row-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              {editable ? "Cancel" : "Close"}
            </button>
            {editable && (
              <button
                type="submit"
                className="btn btn-primary"
                disabled={saving || (!isNew && !dirty)}
              >
                {saving ? "Saving…" : isNew ? "Create task" : "Save changes"}
              </button>
            )}
          </div>
        </div>
      </form>

      {!isNew && (
        <div className="task-extras">
          <AttachmentsSection task={task} editable={editable} onChange={onAttachmentsChange} />
          <CommentsSection
            taskId={task._id}
            currentUserId={currentUserId}
            isBoardOwner={isOwner(role)}
          />
        </div>
      )}

      {confirmDelete && (
        <ConfirmDialog
          title="Delete this task?"
          message="The task, its comments and attachments will be permanently deleted. This cannot be undone."
          confirmLabel="Delete task"
          danger
          onConfirm={remove}
          onCancel={() => setConfirmDelete(false)}
        />
      )}
    </Modal>
  );
}
