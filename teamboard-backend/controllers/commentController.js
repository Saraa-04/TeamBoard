const Comment = require("../models/Comment");
const Task = require("../models/Task");
const Board = require("../models/Board");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { getBoardRole, idOf } = require("../utils/permissions");
const { emitToBoard } = require("../utils/realtime");

// Loads a board task and checks that the user belongs to its board
const loadTaskWithAccess = async (taskId, userId) => {
  const task = await Task.findById(taskId);
  if (!task) throw new ApiError(404, "Task not found");
  if (!task.board) throw new ApiError(400, "Comments require a board task");

  const board = await Board.findById(task.board);
  if (!board) throw new ApiError(404, "Board not found");

  const role = getBoardRole(board, userId);
  if (!role) throw new ApiError(403, "You do not have access to this board");

  return { task, board, role };
};

// Loads a comment and the board role of the user
const loadCommentWithAccess = async (commentId, userId) => {
  const comment = await Comment.findById(commentId);
  if (!comment) throw new ApiError(404, "Comment not found");

  const board = await Board.findById(comment.board);
  if (!board) throw new ApiError(404, "Board not found");

  const role = getBoardRole(board, userId);
  if (!role) throw new ApiError(403, "You do not have access to this board");

  return { comment, board, role };
};

// GET /api/comments/:taskId
const getTaskComments = asyncHandler(async (req, res) => {
  const { task, board } = await loadTaskWithAccess(req.params.taskId, req.user._id);

  const comments = await Comment.find({ task: task._id, board: board._id })
    .populate("user", "name email")
    .sort({ createdAt: 1 });

  res.status(200).json(comments);
});

// POST /api/comments/:taskId
const addTaskComment = asyncHandler(async (req, res) => {
  const { task, board } = await loadTaskWithAccess(req.params.taskId, req.user._id);

  const comment = await Comment.create({
    task: task._id,
    board: board._id,
    user: req.user._id,
    text: req.body.text
  });

  await comment.populate("user", "name email");

  emitToBoard(req, board._id, "comment:created", {
    boardId: board._id.toString(),
    taskId: task._id.toString(),
    comment
  });

  res.status(201).json(comment);
});

// PUT /api/comments/edit/:commentId   (author only)
const updateTaskComment = asyncHandler(async (req, res) => {
  const { comment, board } = await loadCommentWithAccess(
    req.params.commentId,
    req.user._id
  );

  if (idOf(comment.user) !== idOf(req.user._id)) {
    throw new ApiError(403, "You can only edit your own comments");
  }

  comment.text = req.body.text;
  await comment.save();
  await comment.populate("user", "name email");

  emitToBoard(req, board._id, "comment:updated", {
    boardId: board._id.toString(),
    taskId: comment.task.toString(),
    comment
  });

  res.status(200).json(comment);
});

// DELETE /api/comments/delete/:commentId   (author or board owner)
const deleteTaskComment = asyncHandler(async (req, res) => {
  const { comment, board, role } = await loadCommentWithAccess(
    req.params.commentId,
    req.user._id
  );

  const isAuthor = idOf(comment.user) === idOf(req.user._id);
  if (!isAuthor && role !== "Owner") {
    throw new ApiError(403, "You can only delete your own comments");
  }

  const taskId = comment.task.toString();
  const commentId = comment._id.toString();

  await comment.deleteOne();

  emitToBoard(req, board._id, "comment:deleted", {
    boardId: board._id.toString(),
    taskId,
    commentId
  });

  res.status(200).json({ message: "Comment deleted successfully" });
});

module.exports = {
  getTaskComments,
  addTaskComment,
  updateTaskComment,
  deleteTaskComment
};
