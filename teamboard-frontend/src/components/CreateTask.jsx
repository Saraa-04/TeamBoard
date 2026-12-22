function CreateTask({ onAddTask, editingTask, onUpdateTask }) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()

        const taskData = {
          title: e.target.title.value,
          description: e.target.description.value,
          tag: e.target.tag.value,
          assignee: e.target.assignee.value,
          priority: e.target.priority.value,
        }

        if (editingTask) {
          onUpdateTask(editingTask.id, taskData)
        } else {
          onAddTask({ ...taskData, status: "Todo" })
        }

        e.target.reset()
      }}
    >
      <input name="title" placeholder="Task title" defaultValue={editingTask?.title || ""} required />
      <input name="description" placeholder="Task description" defaultValue={editingTask?.description || ""} required />
      <input name="tag" placeholder="Category" defaultValue={editingTask?.tag || ""} required />
      <input name="assignee" placeholder="Assigned to" defaultValue={editingTask?.assignee || ""} required />

<select name="priority" defaultValue={editingTask?.priority || "Medium"}>
  <option value="Low">Low Priority</option>
  <option value="Medium">Medium Priority</option>
  <option value="High">High Priority</option>
</select>
      <button type="submit">
        {editingTask ? "Save Changes" : "Add Task"}
      </button>
    </form>
  )
}

export default CreateTask