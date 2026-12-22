import { dueState } from "./format";

export const COLUMNS = [
  { status: "Todo", title: "To Do", empty: "Nothing waiting. Add a task to get started." },
  { status: "In Progress", title: "In Progress", empty: "Drag a task here when you start it." },
  { status: "In Review", title: "In Review", empty: "Tasks ready for a second pair of eyes." },
  { status: "Done", title: "Done", empty: "Finished tasks land here." }
];

export const STATUSES = COLUMNS.map((column) => column.status);
export const PRIORITIES = ["High", "Medium", "Low"];

const PRIORITY_RANK = { High: 0, Medium: 1, Low: 2 };

// Role helpers. The API returns myRole as Owner | Editor | Viewer.
export const canEdit = (role) => role === "Owner" || role === "Editor";
export const isOwner = (role) => role === "Owner";

export function filterTasks(tasks, { search = "", priority = "All", assignee = "All" }) {
  const term = search.trim().toLowerCase();

  return tasks.filter((task) => {
    const matchesSearch =
      !term ||
      (task.title || "").toLowerCase().includes(term) ||
      (task.tag || "").toLowerCase().includes(term) ||
      (task.assignedTo?.name || "").toLowerCase().includes(term);

    const matchesPriority = priority === "All" || task.priority === priority;

    const matchesAssignee =
      assignee === "All" ||
      (assignee === "Unassigned" && !task.assignedTo) ||
      task.assignedTo?._id === assignee;

    return matchesSearch && matchesPriority && matchesAssignee;
  });
}

export function boardStats(tasks) {
  const count = (status) => tasks.filter((task) => task.status === status).length;
  const total = tasks.length;
  const done = count("Done");

  return {
    total,
    todo: count("Todo"),
    inProgress: count("In Progress"),
    inReview: count("In Review"),
    done,
    overdue: tasks.filter((task) => dueState(task) === "overdue").length,
    percent: total === 0 ? 0 : Math.round((done / total) * 100)
  };
}

// Sections for the "My Tasks" page
export function groupMyTasks(tasks) {
  const groups = { overdue: [], upcoming: [], noDate: [], done: [] };

  tasks.forEach((task) => {
    if (task.status === "Done") groups.done.push(task);
    else if (dueState(task) === "overdue") groups.overdue.push(task);
    else if (task.dueDate) groups.upcoming.push(task);
    else groups.noDate.push(task);
  });

  const byDueThenPriority = (a, b) =>
    new Date(a.dueDate || 0) - new Date(b.dueDate || 0) ||
    PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];

  groups.overdue.sort(byDueThenPriority);
  groups.upcoming.sort(byDueThenPriority);
  groups.noDate.sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]);

  return groups;
}

// Merge a task coming from the server into local state without losing
// fields the payload may not carry (such as commentCount)
export const mergeTask = (existing, incoming) => ({ ...existing, ...incoming });

export const upsertTask = (list, task) =>
  list.some((item) => item._id === task._id)
    ? list.map((item) => (item._id === task._id ? mergeTask(item, task) : item))
    : [task, ...list];
