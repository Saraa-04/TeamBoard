import { useCallback, useEffect, useState } from "react";
import { tasksApi } from "../services/api";
import { useSocketEvents } from "./useRealtime";

// Tasks assigned to the current user, across every board
export default function useMyTasks(enabled, reconnects) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const data = await tasksApi.mine();
      setTasks(data.tasks || []);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetch: state is only set after the request resolves
    if (enabled) load();
  }, [enabled, reconnects, load]);

  // The list is cross-board, so refresh on any task change we hear about
  useSocketEvents(
    {
      "task:created": () => enabled && load(),
      "task:updated": () => enabled && load(),
      "task:deleted": () => enabled && load()
    },
    [enabled, load]
  );

  const setStatus = useCallback(async (id, status) => {
    const previous = tasks.find((task) => task._id === id)?.status;

    setTasks((current) =>
      current.map((task) => (task._id === id ? { ...task, status } : task))
    );

    try {
      await tasksApi.update(id, { status });
    } catch (err) {
      setTasks((current) =>
        current.map((task) => (task._id === id ? { ...task, status: previous } : task))
      );
      throw err;
    }
  }, [tasks]);

  return { tasks, loading, error, reload: load, setStatus };
}
