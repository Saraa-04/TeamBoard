import { describe, expect, it } from "vitest";
import { dueState, formatDueDate, initials, timeAgo, toDateInput, formatFileSize } from "../utils/format";
import { boardStats, canEdit, filterTasks, groupMyTasks, isOwner, upsertTask } from "../utils/tasks";

const NOW = new Date("2026-12-21T10:00:00");

const task = (overrides = {}) => ({
  _id: Math.random().toString(36).slice(2),
  title: "Task",
  status: "Todo",
  priority: "Medium",
  tag: "",
  assignedTo: null,
  dueDate: null,
  ...overrides
});

describe("format helpers", () => {
  it("builds initials", () => {
    expect(initials("Sara Fatima")).toBe("SF");
    expect(initials("ayesha")).toBe("AY");
    expect(initials("")).toBe("?");
  });

  it("converts dates for inputs and display without timezone drift", () => {
    expect(toDateInput("2026-12-24T00:00:00.000Z")).toBe("2026-12-24");
    expect(toDateInput(null)).toBe("");
    expect(formatDueDate("2026-12-24T00:00:00.000Z")).toBe("Dec 24");
  });

  it("classifies due dates", () => {
    expect(dueState({ dueDate: "2026-12-19", status: "Todo" }, NOW)).toBe("overdue");
    expect(dueState({ dueDate: "2026-12-21", status: "Todo" }, NOW)).toBe("soon");
    expect(dueState({ dueDate: "2026-12-22", status: "Todo" }, NOW)).toBe("soon");
    expect(dueState({ dueDate: "2026-12-30", status: "Todo" }, NOW)).toBe("upcoming");
    expect(dueState({ dueDate: null, status: "Todo" }, NOW)).toBe("none");
  });

  it("never marks finished tasks overdue", () => {
    expect(dueState({ dueDate: "2026-12-01", status: "Done" }, NOW)).toBe("none");
  });

  it("formats relative time and file sizes", () => {
    expect(timeAgo("2026-12-21T09:59:50", NOW)).toBe("just now");
    expect(timeAgo("2026-12-21T09:30:00", NOW)).toBe("30m ago");
    expect(timeAgo("2026-12-21T07:00:00", NOW)).toBe("3h ago");
    expect(formatFileSize(512)).toBe("512 B");
    expect(formatFileSize(2048)).toBe("2 KB");
    expect(formatFileSize(3 * 1024 * 1024)).toBe("3.0 MB");
  });
});

describe("task helpers", () => {
  it("maps roles to permissions", () => {
    expect(canEdit("Owner")).toBe(true);
    expect(canEdit("Editor")).toBe(true);
    expect(canEdit("Viewer")).toBe(false);
    expect(canEdit(undefined)).toBe(false);
    expect(isOwner("Owner")).toBe(true);
    expect(isOwner("Editor")).toBe(false);
  });

  it("filters by search, priority and assignee", () => {
    const tasks = [
      task({ title: "Design landing page", tag: "Design", priority: "High", assignedTo: { _id: "u1", name: "Sara" } }),
      task({ title: "Fix login bug", tag: "Bug", priority: "Low" })
    ];

    expect(filterTasks(tasks, { search: "landing" })).toHaveLength(1);
    expect(filterTasks(tasks, { search: "bug" })).toHaveLength(1);
    expect(filterTasks(tasks, { search: "sara" })).toHaveLength(1);
    expect(filterTasks(tasks, { priority: "Low" })).toHaveLength(1);
    expect(filterTasks(tasks, { assignee: "Unassigned" })[0].title).toBe("Fix login bug");
    expect(filterTasks(tasks, { assignee: "u1" })[0].title).toBe("Design landing page");
    expect(filterTasks(tasks, {})).toHaveLength(2);
  });

  it("computes board stats", () => {
    const stats = boardStats([
      task({ status: "Done" }),
      task({ status: "Done" }),
      task({ status: "In Progress" }),
      task({ status: "Todo" })
    ]);

    expect(stats).toMatchObject({ total: 4, done: 2, inProgress: 1, todo: 1, percent: 50 });
    expect(boardStats([]).percent).toBe(0);
  });

  it("groups my tasks", () => {
    const groups = groupMyTasks([
      task({ status: "Done" }),
      task({ dueDate: "2020-01-01" }),
      task({ dueDate: "2999-01-01" }),
      task({})
    ]);

    expect(groups.done).toHaveLength(1);
    expect(groups.overdue).toHaveLength(1);
    expect(groups.upcoming).toHaveLength(1);
    expect(groups.noDate).toHaveLength(1);
  });

  it("upserts tasks without losing fields missing from the update", () => {
    const list = [task({ _id: "a", title: "Old", commentCount: 3 })];

    const updated = upsertTask(list, { _id: "a", title: "New" });
    expect(updated).toHaveLength(1);
    expect(updated[0]).toMatchObject({ title: "New", commentCount: 3 });

    expect(upsertTask(list, { _id: "b", title: "Other" })).toHaveLength(2);
  });
});
