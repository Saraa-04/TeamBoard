import { useCallback, useEffect, useState } from "react";
import { boardsApi } from "../services/api";
import { useSocketEvents } from "./useRealtime";

// Owner + members of a board, kept fresh when membership changes
export default function useBoardMembers(boardId, reconnects) {
  const [people, setPeople] = useState([]);
  const [loading, setLoading] = useState(!!boardId);
  const [error, setError] = useState("");

  const [shownBoardId, setShownBoardId] = useState(boardId);
  if (shownBoardId !== boardId) {
    setShownBoardId(boardId);
    setPeople([]);
    setError("");
    setLoading(!!boardId);
  }

  const load = useCallback(async () => {
    if (!boardId) return;

    try {
      const data = await boardsApi.members(boardId);
      setPeople([data.owner, ...data.members]);
      setError("");
    } catch (err) {
      setError(err.message);
      setPeople([]);
    } finally {
      setLoading(false);
    }
  }, [boardId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetch: state is only set after the request resolves
    load();
  }, [boardId, reconnects, load]);

  useSocketEvents(
    {
      "member:changed": (data) => {
        if (data?.boardId === boardId) load();
      }
    },
    [boardId, load]
  );

  return { people, loading, error, reload: load };
}
