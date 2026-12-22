import { useEffect, useState } from "react";
import socket from "../socket";
import { TOKEN_KEY } from "../config";

// Keeps the Socket.IO connection open while signed in.
// `reconnects` goes up each time the connection comes back after a drop so
// data hooks can refetch whatever they missed while offline.
export default function useRealtime(enabled) {
  const [status, setStatus] = useState("connecting"); // online | connecting | offline
  const [reconnects, setReconnects] = useState(0);

  useEffect(() => {
    if (!enabled) {
      socket.disconnect();
      return;
    }

    let hasConnectedBefore = false;

    const onConnect = () => {
      setStatus("online");
      if (hasConnectedBefore) setReconnects((count) => count + 1);
      hasConnectedBefore = true;
    };
    const onDisconnect = () => setStatus("connecting");
    const onError = () => setStatus("connecting");

    socket.auth = { token: localStorage.getItem(TOKEN_KEY) };
    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("connect_error", onError);
    socket.connect();

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("connect_error", onError);
      socket.disconnect();
    };
  }, [enabled]);

  return { status, reconnects };
}

// Subscribe to a list of socket events for as long as the component lives
export function useSocketEvents(handlers, deps) {
  useEffect(() => {
    const entries = Object.entries(handlers);
    entries.forEach(([event, handler]) => socket.on(event, handler));
    return () => entries.forEach(([event, handler]) => socket.off(event, handler));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

// Join the realtime room of the open board (and rejoin after a reconnect)
export function useBoardRoom(boardId, connectionKey) {
  useEffect(() => {
    if (!boardId) return;

    const join = () => socket.emit("board:join", boardId);

    if (socket.connected) join();
    socket.on("connect", join);

    return () => socket.off("connect", join);
  }, [boardId, connectionKey]);
}
