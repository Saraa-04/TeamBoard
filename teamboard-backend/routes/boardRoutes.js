const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const validate = require("../middleware/validate");
const { requireBoardRole } = require("../utils/permissions");

const {
  createBoardSchema,
  updateBoardSchema,
  addBoardMemberSchema,
  updateMemberRoleSchema
} = require("../validators/boardValidator");

const {
  createBoard,
  getBoards,
  updateBoard,
  getBoardMembers,
  addBoardMember,
  updateMemberRole,
  removeBoardMember,
  deleteBoard
} = require("../controllers/boardController");

router.use(protect);

router.post("/", validate(createBoardSchema), createBoard);
router.get("/", getBoards);

router.patch("/:id", validate(updateBoardSchema), requireBoardRole("Owner"), updateBoard);
router.delete("/:id", requireBoardRole("Owner"), deleteBoard);

router.get("/:id/members", requireBoardRole("Viewer"), getBoardMembers);
router.post(
  "/:id/members",
  validate(addBoardMemberSchema),
  requireBoardRole("Owner"),
  addBoardMember
);
router.patch(
  "/:id/members/:userId",
  validate(updateMemberRoleSchema),
  requireBoardRole("Owner"),
  updateMemberRole
);
// Owner removes anyone; any member may remove themselves (checked in controller)
router.delete("/:id/members/:userId", requireBoardRole("Viewer"), removeBoardMember);

module.exports = router;
