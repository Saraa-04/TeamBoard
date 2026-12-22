// Null-safe Socket.IO helpers. Controllers keep working when io is not set (e.g. tests).
const getIo = (req) => (req && req.app && req.app.get ? req.app.get("io") : null);

const emitToBoard = (req, boardId, event, payload) => {
  const io = getIo(req);
  if (!io || !boardId) return;
  io.to(`board:${boardId.toString()}`).emit(event, payload);
};

const emitToUser = (req, userId, event, payload) => {
  const io = getIo(req);
  if (!io || !userId) return;
  io.to(`user:${userId.toString()}`).emit(event, payload);
};

const removeUserFromBoardRoom = (req, userId, boardId) => {
  const io = getIo(req);
  if (!io) return;
  io.in(`user:${userId.toString()}`).socketsLeave(`board:${boardId.toString()}`);
};

module.exports = { getIo, emitToBoard, emitToUser, removeUserFromBoardRoom };
