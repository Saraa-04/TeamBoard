require("dotenv").config();

const http = require("http");
const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");

const app = require("./app");
const connectDB = require("./config/db");
const { corsOptions } = require("./config/cors");
const User = require("./models/User");
const Board = require("./models/Board");

// Fail fast when configuration is missing
const missing = ["MONGO_URI", "JWT_SECRET"].filter((key) => !process.env[key]);
if (missing.length) {
  console.error(`Missing required environment variables: ${missing.join(", ")}`);
  process.exit(1);
}

const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: corsOptions.origin, methods: ["GET", "POST"] }
});
app.set("io", io);

// Authenticate sockets with the same JWT used by the REST API
io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error("Not authorized: no token provided"));

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select("-password");
    if (!user) return next(new Error("User not found"));

    socket.user = user;
    next();
  } catch {
    next(new Error("Not authorized: invalid token"));
  }
});

io.on("connection", (socket) => {
  const userId = socket.user._id.toString();

  // Personal room: invitations, role changes, removal from a board
  socket.join(`user:${userId}`);

  socket.on("board:join", async (boardId, callback) => {
    try {
      const board = await Board.findOne({
        _id: boardId,
        $or: [{ owner: socket.user._id }, { "members.user": socket.user._id }]
      });

      if (!board) {
        return callback?.({ success: false, message: "Board not found or access denied" });
      }

      if (socket.data.boardRoom) socket.leave(socket.data.boardRoom);

      const roomName = `board:${board._id.toString()}`;
      socket.join(roomName);
      socket.data.boardRoom = roomName;

      callback?.({ success: true, boardId: board._id.toString() });
    } catch (error) {
      console.error("Board room join error:", error.message);
      callback?.({ success: false, message: "Could not join board room" });
    }
  });
});

const PORT = process.env.PORT || 5000;

const start = async () => {
  await connectDB();
  server.listen(PORT, () => {
    console.log(`TeamBoard server running on port ${PORT}`);
  });
};

start();

module.exports = { server, io };
