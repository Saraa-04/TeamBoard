import { useCallback, useEffect, useRef, useState } from "react";
import { tasksApi } from "../services/api";
import { useSocketEvents } from "./useRealtime";
import { upsertTask } from "../utils/tasks";

// Tasks of one board. Handles optimistic drag-and-drop moves (rolled back if
// the server refuses) and applies other people's changes as they happen.
export default function useTasks(boardId, reconnects) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(!!boardId);
  const [error, setError] = useState("");
  const requestId = useRef(0);

  // Switching boards: reset right away (adjusting state while rendering is
  // the pattern React recommends over doing it in an effect)
  const [shownBoardId, setShownBoardId] = useState(boardId);
  if (shownBoardId !== boardId) {
    setShownBoardId(boardId);
    setTasks([]);
    setError("");
    setLoading(!!boardId);
  }

  const load = useCallback(async () => {
    if (!boardId) return;

    const current = ++requestId.current;

    try {
      const data = await tasksApi.list({ boardId });
      // Ignore a slow response if the user already switched boards
      if (current === requestId.current) {
        setTasks(data.tasks || []);
        setError("");
      }
    } catch (err) {
      if (current === requestId.current) setError(err.message);
    } finally {
      if (current === requestId.current) setLoading(false);
    }
  }, [boardId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetch: state is only set after the request resolves
    load();
  }, [load]);

  // Quietly catch up after a dropped connection
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetch: state is only set after the request resolves
    if (reconnects > 0) load();
  }, [reconnects, load]);

  // ----- actions -----

  const createTask = useCallback(
    async (data) => {
      const response = await tasksApi.create({ ...data, boardId });
      setTasks((current) => upsertTask(current, response.task));
      return response.task;
    },
    [boardId]
  );

  const updateTask = useCallback(async (id, changes) => {
    const response = await tasksApi.update(id, changes);
    setTasks((current) => upsertTask(current, response.task));
    return response.task;
  }, []);

  // Optimistic: move the card now, undo if the request fails
  const moveTask = useCallback(async (id, status) => {
    let previous;

    setTasks((current) =>
      current.map((task) => {
        if (task._id !== id) return task;
        previous = task.status;
        return { ...task, status };
      })
    );

    if (previous === undefined || previous === status) return;

    try {
      await tasksApi.update(id, { status });
    } catch (err) {
      setTasks((current) =>
        current.map((task) => (task._id === id ? { ...task, status: previous } : task))
      );
      throw err;
    }
  }, []);

  const deleteTask = useCallback(async (id) => {
    await tasksApi.remove(id);
    setTasks((current) => current.filter((task) => task._id !== id));
  }, []);

  const patchTask = useCallback((id, patch) => {
    setTasks((current) =>
      current.map((task) => (task._id === id ? { ...task, ...patch } : task))
    );
  }, []);

  // ----- real-time -----

  const forThisBoard = (handler) => (data) => {
    if (data?.boardId === boardId) handler(data);
  };

  const bump = (taskId, amount) =>
    setTasks((current) =>
      current.map((task) =>
        task._id === taskId
          ? { ...task, commentCount: Math.max(0, (task.commentCount || 0) + amount) }
          : task
      )
    );

  useSocketEvents(
    {
      "task:created": forThisBoard(({ task }) =>
        setTasks((current) => upsertTask(current, task))
      ),
      "task:updated": forThisBoard(({ task }) =>
        setTasks((current) => upsertTask(current, task))
      ),
      "task:deleted": forThisBoard(({ taskId }) =>
        setTasks((current) => current.filter((task) => task._id !== taskId))
      ),
      "attachment:created": forThisBoard(({ taskId, attachment }) =>
        setTasks((current) =>
          current.map((task) =>
            task._id === taskId &&
            !(task.attachments || []).some((item) => item._id === attachment._id)
              ? { ...task, attachments: [...(task.attachments || []), attachment] }
              : task
          )
        )
      ),
      "attachment:deleted": forThisBoard(({ taskId, attachmentId }) =>
        setTasks((current) =>
          current.map((task) =>
            task._id === taskId
              ? {
                  ...task,
                  attachments: (task.attachments || []).filter(
                    (item) => item._id !== attachmentId
                  )
                }
              : task
          )
        )
      ),
      "comment:created": forThisBoard(({ taskId }) => bump(taskId, 1)),
      "comment:deleted": forThisBoard(({ taskId }) => bump(taskId, -1))
    },
    [boardId]
  );

  return { tasks, loading, error, reload: load, createTask, updateTask, moveTask, deleteTask, patchTask };
}
