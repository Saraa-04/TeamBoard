import { io } from "socket.io-client";
import { SERVER_URL } from "./config";

// One shared connection, opened only while a user is signed in
const socket = io(SERVER_URL, {
  autoConnect: false,
  reconnectionDelayMax: 5000
});

export default socket;
