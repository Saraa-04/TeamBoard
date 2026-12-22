const express = require("express");
const router = express.Router();
const validateFileSignature = require("../middleware/validateFileSignature");
const protect = require("../middleware/authMiddleware");
const validate = require("../middleware/validate");
const upload = require("../middleware/uploadMiddleware");
const { requireBoardRole } = require("../utils/permissions");
const { createTaskSchema, updateTaskSchema } = require("../validators/taskValidator");

const {
  createTask,
  getTasks,
  getMyTasks,
  updateTask,
  deleteTask,
  uploadTaskAttachment,
  deleteTaskAttachment
} = require("../controllers/taskController");

router.use(protect);

router.get("/", getTasks);

// Must be defined before "/:id"
router.get("/mine", getMyTasks);

router.post(
  "/",
  validate(createTaskSchema),
  requireBoardRole("Editor", "body"),
  createTask
);

router.put(
  "/:id",
  validate(updateTaskSchema),
  requireBoardRole("Editor", "task"),
  updateTask
);

router.delete("/:id", requireBoardRole("Editor", "task"), deleteTask);

router.post(
  "/:id/attachments",
  requireBoardRole("Editor", "task"),
  upload.single("file"),
  validateFileSignature,
  uploadTaskAttachment
);

router.delete(
  "/:id/attachments/:attachmentId",
  requireBoardRole("Editor", "task"),
  deleteTaskAttachment
);

module.exports = router;
