const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const validate = require("../middleware/validate");
const {
  createCommentSchema,
  updateCommentSchema
} = require("../validators/commentValidator");

const {
  getTaskComments,
  addTaskComment,
  updateTaskComment,
  deleteTaskComment
} = require("../controllers/commentController");

router.use(protect);

router.get("/:taskId", getTaskComments);
router.post("/:taskId", validate(createCommentSchema), addTaskComment);
router.put("/edit/:commentId", validate(updateCommentSchema), updateTaskComment);
router.delete("/delete/:commentId", deleteTaskComment);

module.exports = router;
