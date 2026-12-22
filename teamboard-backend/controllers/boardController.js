const Board = require("../models/Board");
const User = require("../models/User");
const Task = require("../models/Task");
const Comment = require("../models/Comment");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { getBoardRole, idOf } = require("../utils/permissions");
const {
  emitToBoard,
  emitToUser,
  removeUserFromBoardRoom
} = require("../utils/realtime");
const { destroyAttachments } = require("../utils/cloudinaryCleanup");
const { presentTask } = require("../utils/taskPresenter");

// Plain board object plus the viewer's role and member count
const presentBoard = (board, userId, extra = {}) => {
  const plain = board.toObject ? board.toObject() : board;
  return {
    ...plain,
    myRole: getBoardRole(plain, userId),
    memberCount: (plain.members || []).length + 1, // + owner
    ...extra
  };
};

// POST /api/boards
const createBoard = asyncHandler(async (req, res) => {
  const board = await Board.create({
    name: req.body.name,
    owner: req.user._id
  });

  res.status(201).json({
    message: "Board created successfully",
    board: presentBoard(board, req.user._id, { taskCount: 0 })
  });
});

// GET /api/boards
const getBoards = asyncHandler(async (req, res) => {
  const boards = await Board.find({
    $or: [{ owner: req.user._id }, { "members.user": req.user._id }]
  })
    .sort({ createdAt: -1 })
    .lean();

  const counts = await Task.aggregate([
    { $match: { board: { $in: boards.map((b) => b._id) } } },
    { $group: { _id: "$board", count: { $sum: 1 } } }
  ]);
  const countMap = new Map(counts.map((c) => [c._id.toString(), c.count]));

  res.status(200).json({
    count: boards.length,
    boards: boards.map((board) =>
      presentBoard(board, req.user._id, {
        taskCount: countMap.get(board._id.toString()) || 0
      })
    )
  });
});

// PATCH /api/boards/:id   (owner)
const updateBoard = asyncHandler(async (req, res) => {
  req.board.name = req.body.name;
  await req.board.save();

  const board = presentBoard(req.board, req.user._id);

  emitToBoard(req, req.board._id, "board:updated", { board });

  res.status(200).json({ message: "Board updated successfully", board });
});

// GET /api/boards/:id/members   (any member)
const getBoardMembers = asyncHandler(async (req, res) => {
  const board = await Board.findById(req.board._id)
    .populate("owner", "name email")
    .populate("members.user", "name email");

  // Skip members whose account no longer exists
  const members = board.members.filter((m) => m.user);

  res.status(200).json({
    boardName: board.name,
    owner: {
      _id: board.owner._id,
      name: board.owner.name,
      email: board.owner.email,
      role: "Owner"
    },
    members: members.map((m) => ({
      _id: m.user._id,
      name: m.user.name,
      email: m.user.email,
      role: m.role
    }))
  });
});

// POST /api/boards/:id/members   (owner)
const addBoardMember = asyncHandler(async (req, res) => {
  const { email, role } = req.body;
  const board = req.board;

  const member = await User.findOne({ email });
  if (!member) throw new ApiError(404, "User with this email does not exist");

  if (idOf(member._id) === idOf(board.owner)) {
    throw new ApiError(400, "The board owner is already a member");
  }

  if (board.members.some((m) => idOf(m.user) === idOf(member._id))) {
    throw new ApiError(400, "User is already a board member");
  }

  board.members.push({ user: member._id, role });
  await board.save();

  emitToUser(req, member._id, "board:invited", {
    board: presentBoard(board, member._id)
  });
  emitToBoard(req, board._id, "member:changed", { boardId: board._id.toString() });

  res.status(200).json({
    message: "Member added successfully",
    board: presentBoard(board, req.user._id)
  });
});

// PATCH /api/boards/:id/members/:userId   (owner)
const updateMemberRole = asyncHandler(async (req, res) => {
  const { role } = req.body;
  const board = req.board;

  const member = board.members.find((m) => idOf(m.user) === req.params.userId);
  if (!member) throw new ApiError(404, "Member not found on this board");

  member.role = role;
  await board.save();

  emitToUser(req, req.params.userId, "board:role-changed", {
    boardId: board._id.toString(),
    role
  });
  emitToBoard(req, board._id, "member:changed", { boardId: board._id.toString() });

  res.status(200).json({
    message: "Member role updated successfully",
    board: presentBoard(board, req.user._id)
  });
});

// DELETE /api/boards/:id/members/:userId
// Owner can remove anyone; a member can remove themselves (leave).
const removeBoardMember = asyncHandler(async (req, res) => {
  const board = req.board;
  const targetId = req.params.userId;
  const isSelf = targetId === idOf(req.user._id);

  if (targetId === idOf(board.owner)) {
    throw new ApiError(400, "The board owner cannot be removed");
  }

  if (!isSelf && req.boardRole !== "Owner") {
    throw new ApiError(403, "Only the board owner can remove other members");
  }

  const index = board.members.findIndex((m) => idOf(m.user) === targetId);
  if (index === -1) throw new ApiError(404, "Member not found on this board");

  board.members.splice(index, 1);
  await board.save();

  // Unassign their tasks on this board and tell everyone about the change
  const affected = await Task.find({ board: board._id, assignedTo: targetId }).select("_id");
  if (affected.length) {
    await Task.updateMany(
      { _id: { $in: affected.map((t) => t._id) } },
      { $set: { assignedTo: null } }
    );

    for (const { _id } of affected) {
      const task = await presentTask(_id);
      if (task) {
        emitToBoard(req, board._id, "task:updated", {
          boardId: board._id.toString(),
          task
        });
      }
    }
  }

  removeUserFromBoardRoom(req, targetId, board._id);

  emitToUser(req, targetId, "board:removed", { boardId: board._id.toString() });
  emitToBoard(req, board._id, "member:changed", { boardId: board._id.toString() });

  res.status(200).json({
    message: isSelf ? "You left the board" : "Member removed successfully"
  });
});

// DELETE /api/boards/:id   (owner)
const deleteBoard = asyncHandler(async (req, res) => {
  const board = req.board;

  const tasks = await Task.find({ board: board._id }).select("attachments");
  await destroyAttachments(tasks.flatMap((t) => t.attachments));

  await Comment.deleteMany({ board: board._id });
  await Task.deleteMany({ board: board._id });
  await Board.findByIdAndDelete(board._id);

  emitToBoard(req, board._id, "board:deleted", { boardId: board._id.toString() });

  res.status(200).json({
    message: "Board and its associated tasks and comments deleted successfully"
  });
});

module.exports = {
  createBoard,
  getBoards,
  updateBoard,
  getBoardMembers,
  addBoardMember,
  updateMemberRole,
  removeBoardMember,
  deleteBoard,
  presentBoard
};
