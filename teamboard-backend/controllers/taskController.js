const Task = require("../models/Task");
const Board = require("../models/Board");
const Comment = require("../models/Comment");
const cloudinary = require("../config/cloudinary");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { emitToBoard } = require("../utils/realtime");
const { getBoardRole } = require("../utils/permissions");
const { destroyAttachments, resourceTypeFor } = require("../utils/cloudinaryCleanup");
const { presentTask, findTasks } = require("../utils/taskPresenter");

// "" and undefined-ish values from the client become null
const emptyToNull = (value) => (value === "" ? null : value);

// A task may only be assigned to the board owner or one of its members
const assertAssignable = (board, assignedTo) => {
  if (!assignedTo || !board) return;
  if (!getBoardRole(board, assignedTo)) {
    throw new ApiError(400, "Assignee must be a member of this board");
  }
};

// POST /api/tasks   (requireBoardRole("Editor", "body"))
const createTask = asyncHandler(async (req, res) => {
  const { title, description, tag, status, priority, boardId } = req.body;
  const assignedTo = emptyToNull(req.body.assignedTo);
  const dueDate = emptyToNull(req.body.dueDate);

  assertAssignable(req.board, assignedTo);

  const created = await Task.create({
    title,
    description,
    tag,
    status,
    priority,
    assignedTo,
    dueDate,
    user: req.user._id,
    board: req.board._id
  });

  const task = await presentTask(created);

  emitToBoard(req, boardId, "task:created", { boardId: boardId.toString(), task });

  res.status(201).json({ message: "Task created successfully!", task });
});

// GET /api/tasks?boardId=&page=&limit=
const getTasks = asyncHandler(async (req, res) => {
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 500, 1), 1000);
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const skip = (page - 1) * limit;

  let filter;

  if (req.query.boardId) {
    const board = await Board.findById(req.query.boardId);
    if (!board) throw new ApiError(404, "Board not found");
    if (!getBoardRole(board, req.user._id)) {
      throw new ApiError(403, "You do not have access to this board");
    }
    filter = { board: board._id };
  } else {
    const boards = await Board.find({
      $or: [{ owner: req.user._id }, { "members.user": req.user._id }]
    }).select("_id");

    filter = {
      $or: [
        { user: req.user._id, board: null },
        { board: { $in: boards.map((b) => b._id) } }
      ]
    };
  }

  const [tasks, total] = await Promise.all([
    findTasks(filter, { skip, limit }),
    Task.countDocuments(filter)
  ]);

  res.status(200).json({ count: tasks.length, total, tasks });
});

// GET /api/tasks/mine
const getMyTasks = asyncHandler(async (req, res) => {
  const tasks = await findTasks(
    {
      $or: [
        { assignedTo: req.user._id },
        { board: null, user: req.user._id }
      ]
    },
    { limit: 1000, populateBoard: true }
  );

  // Due date ascending, tasks without a due date last (stable keeps createdAt desc)
  tasks.sort((a, b) => {
    if (!a.dueDate && !b.dueDate) return 0;
    if (!a.dueDate) return 1;
    if (!b.dueDate) return -1;
    return new Date(a.dueDate) - new Date(b.dueDate);
  });

  res.status(200).json({ count: tasks.length, total: tasks.length, tasks });
});

// PUT /api/tasks/:id   (requireBoardRole("Editor", "task"))
const updateTask = asyncHandler(async (req, res) => {
  const task = req.task;
  const { title, description, tag, status, priority } = req.body;

  if (req.body.assignedTo !== undefined) {
    const assignedTo = emptyToNull(req.body.assignedTo);
    assertAssignable(req.board, assignedTo);
    task.assignedTo = assignedTo;
  }

  if (req.body.dueDate !== undefined) {
    task.dueDate = emptyToNull(req.body.dueDate);
  }

  task.title = title ?? task.title;
  task.description = description ?? task.description;
  task.tag = tag ?? task.tag;
  task.status = status ?? task.status;
  task.priority = priority ?? task.priority;

  await task.save();

  const presented = await presentTask(task);

  if (task.board) {
    emitToBoard(req, task.board, "task:updated", {
      boardId: task.board.toString(),
      task: presented
    });
  }

  res.status(200).json({ message: "Task updated successfully!", task: presented });
});

// DELETE /api/tasks/:id   (requireBoardRole("Editor", "task"))
const deleteTask = asyncHandler(async (req, res) => {
  const task = req.task;
  const boardId = task.board ? task.board.toString() : null;

  await Comment.deleteMany({ task: task._id });
  await destroyAttachments(task.attachments);
  await task.deleteOne();

  if (boardId) {
    emitToBoard(req, boardId, "task:deleted", {
      boardId,
      taskId: task._id.toString()
    });
  }

  res.status(200).json({ message: "Task deleted successfully!" });
});

// POST /api/tasks/:id/attachments   (requireBoardRole -> multer -> this)
const uploadTaskAttachment = asyncHandler(async (req, res) => {
  const task = req.task;

  if (!req.file) throw new ApiError(400, "Please select a file");

  const resourceType = resourceTypeFor(req.file.mimetype);

  const uploadResult = await new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "teamboard/attachments",
        resource_type: resourceType,
        ...(resourceType === "raw" && {
          public_id: `${Date.now()}-${req.file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_")}`
        })
      },
      (error, result) => (error ? reject(error) : resolve(result))
    );

    stream.end(req.file.buffer);
  });

  task.attachments.push({
    fileName: req.file.originalname,
    fileUrl: uploadResult.secure_url,
    publicId: uploadResult.public_id,
    fileType: req.file.mimetype,
    fileSize: req.file.size,
    uploadedBy: req.user._id
  });

  await task.save();

  const attachment = task.attachments[task.attachments.length - 1];

  if (task.board) {
    emitToBoard(req, task.board, "attachment:created", {
      boardId: task.board.toString(),
      taskId: task._id.toString(),
      attachment
    });
  }

  res.status(201).json({ message: "Attachment uploaded successfully", attachment });
});

// DELETE /api/tasks/:id/attachments/:attachmentId
const deleteTaskAttachment = asyncHandler(async (req, res) => {
  const task = req.task;
  const { attachmentId } = req.params;

  const attachment = task.attachments.id(attachmentId);
  if (!attachment) throw new ApiError(404, "Attachment not found");

  await destroyAttachments([attachment]);

  attachment.deleteOne();
  await task.save();

  if (task.board) {
    emitToBoard(req, task.board, "attachment:deleted", {
      boardId: task.board.toString(),
      taskId: task._id.toString(),
      attachmentId
    });
  }

  res.status(200).json({ message: "Attachment deleted successfully" });
});

module.exports = {
  createTask,
  getTasks,
  getMyTasks,
  updateTask,
  deleteTask,
  uploadTaskAttachment,
  deleteTaskAttachment
};
