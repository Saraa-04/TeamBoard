const Board = require("../models/Board");
const Task = require("../models/Task");
const ApiError = require("./ApiError");
const asyncHandler = require("./asyncHandler");

const ROLE_RANK = { Viewer: 1, Editor: 2, Owner: 3 };

const idOf = (value) => {
  if (!value) return "";
  if (value._id) return value._id.toString();
  return value.toString();
};

// Returns 'Owner' | 'Editor' | 'Viewer' | null
const getBoardRole = (board, userId) => {
  if (!board || !userId) return null;
  const id = idOf(userId);

  if (idOf(board.owner) === id) return "Owner";

  const member = (board.members || []).find((m) => idOf(m.user) === id);
  return member ? member.role : null;
};

const hasRole = (role, minRole) =>
  !!role && ROLE_RANK[role] >= ROLE_RANK[minRole];

// Loads the board this request is about:
//  - :taskId / :id of a task route (task.board)  -> source "task"
//  - :id of a board route                         -> source "board"
//  - body.boardId                                 -> source "body"
const resolveBoard = async (req, source) => {
  if (source === "task") {
    const task = await Task.findById(req.params.id);
    if (!task) throw new ApiError(404, "Task not found");
    req.task = task;

    if (!task.board) return null; // legacy personal task
    const board = await Board.findById(task.board);
    if (!board) throw new ApiError(404, "Board not found");
    return board;
  }

  const boardId = source === "body" ? req.body && req.body.boardId : req.params.id;
  if (!boardId) throw new ApiError(400, "Board ID is required");

  const board = await Board.findById(boardId);
  if (!board) throw new ApiError(404, "Board not found");
  return board;
};

// requireBoardRole("Editor") -> Owner/Editor pass. Sets req.board and req.boardRole.
// source: "board" (default, params.id), "task" (params.id is a task), "body" (body.boardId)
const requireBoardRole = (minRole = "Viewer", source = "board") =>
  asyncHandler(async (req, res, next) => {
    const board = await resolveBoard(req, source);

    // Legacy personal task (no board): only its creator may manage it
    if (!board) {
      if (req.task && idOf(req.task.user) === idOf(req.user._id)) {
        req.board = null;
        req.boardRole = "Owner";
        return next();
      }
      throw new ApiError(403, "You do not have permission to access this task");
    }

    const role = getBoardRole(board, req.user._id);

    if (!role) throw new ApiError(403, "You do not have access to this board");

    if (!hasRole(role, minRole)) {
      const message =
        minRole === "Owner"
          ? "Only the board owner can do this"
          : "You do not have permission to modify this board";
      throw new ApiError(403, message);
    }

    req.board = board;
    req.boardRole = role;
    next();
  });

module.exports = { getBoardRole, hasRole, requireBoardRole, idOf, ROLE_RANK };
