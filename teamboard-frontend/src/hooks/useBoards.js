import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { boardsApi } from "../services/api";
import { useSocketEvents } from "./useRealtime";
import { useToast } from "../context/hooks";

const SELECTED_KEY = "selectedBoardId";

// Boards the user owns or was invited to, the selected one, and the
// real-time events that change them (invites, removals, renames, deletes).
export default function useBoards({ user, reconnects }) {
  const toast = useToast();
  const [boards, setBoards] = useState([]);
  const [selectedId, setSelectedId] = useState(
    () => localStorage.getItem(SELECTED_KEY) || null
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const selectedIdRef = useRef(selectedId);
  useEffect(() => {
    selectedIdRef.current = selectedId;
  }, [selectedId]);

  const select = useCallback((id) => {
    setSelectedId(id);
    if (id) localStorage.setItem(SELECTED_KEY, id);
    else localStorage.removeItem(SELECTED_KEY);
  }, []);

  const load = useCallback(async () => {
    try {
      const data = await boardsApi.list();
      const list = data.boards || [];

      setError("");
      setBoards(list);

      // Keep the current selection if it still exists, else fall back
      const keep = list.find((board) => board._id === selectedIdRef.current);
      select(keep ? keep._id : list[0]?._id || null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [select]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetch: state is only set after the request resolves
    if (user) load();
  }, [user, reconnects, load]);

  const removeLocally = useCallback(
    (boardId) => {
      setBoards((current) => {
        const remaining = current.filter((board) => board._id !== boardId);
        if (selectedIdRef.current === boardId) select(remaining[0]?._id || null);
        return remaining;
      });
    },
    [select]
  );

  // ----- actions -----

  const createBoard = useCallback(
    async (name) => {
      const data = await boardsApi.create(name);
      setBoards((current) => [data.board, ...current]);
      select(data.board._id);
      toast.success(`Board "${data.board.name}" created`);
      return data.board;
    },
    [select, toast]
  );

  const renameBoard = useCallback(
    async (id, name) => {
      const data = await boardsApi.rename(id, name);
      setBoards((current) =>
        current.map((board) => (board._id === id ? { ...board, ...data.board } : board))
      );
      toast.success("Board renamed");
    },
    [toast]
  );

  const deleteBoard = useCallback(
    async (id) => {
      await boardsApi.remove(id);
      removeLocally(id);
      toast.success("Board deleted");
    },
    [removeLocally, toast]
  );

  const leaveBoard = useCallback(
    async (id) => {
      await boardsApi.removeMember(id, user.id);
      removeLocally(id);
      toast.success("You left the board");
    },
    [removeLocally, toast, user]
  );

  // ----- real-time -----

  useSocketEvents(
    {
      "board:invited": ({ board }) => {
        setBoards((current) =>
          current.some((item) => item._id === board._id) ? current : [board, ...current]
        );
        toast.info(`You were added to "${board.name}"`);
      },
      "board:updated": ({ board }) => {
        // The broadcast has no per-user role, so keep ours
        setBoards((current) =>
          current.map((item) =>
            item._id === board._id ? { ...item, ...board, myRole: item.myRole } : item
          )
        );
      },
      "board:role-changed": ({ boardId, role }) => {
        setBoards((current) =>
          current.map((item) => (item._id === boardId ? { ...item, myRole: role } : item))
        );
        toast.info(`Your role on this board is now ${role}`);
      },
      "board:removed": ({ boardId }) => {
        removeLocally(boardId);
        toast.info("You were removed from a board");
      },
      "board:deleted": ({ boardId }) => {
        removeLocally(boardId);
        toast.info("A board was deleted by its owner");
      }
    },
    [removeLocally, toast]
  );

  const selectedBoard = useMemo(
    () => boards.find((board) => board._id === selectedId) || null,
    [boards, selectedId]
  );

  return {
    boards,
    selectedBoard,
    select,
    loading,
    error,
    reload: load,
    createBoard,
    renameBoard,
    deleteBoard,
    leaveBoard
  };
}
