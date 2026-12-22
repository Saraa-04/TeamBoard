const Task = require("../models/Task");
const Comment = require("../models/Comment");

const ASSIGNEE_FIELDS = "name email";

// Adds a commentCount field to plain task objects with one grouped query
const attachCommentCounts = async (tasks) => {
  if (!tasks.length) return tasks;

  const counts = await Comment.aggregate([
    { $match: { task: { $in: tasks.map((t) => t._id) } } },
    { $group: { _id: "$task", count: { $sum: 1 } } }
  ]);

  const map = new Map(counts.map((c) => [c._id.toString(), c.count]));

  return tasks.map((task) => ({
    ...task,
    commentCount: map.get(task._id.toString()) || 0
  }));
};

// Populated, plain version of a single task (with commentCount)
const presentTask = async (taskOrId, { populateBoard = false } = {}) => {
  const id = taskOrId && taskOrId._id ? taskOrId._id : taskOrId;

  let query = Task.findById(id).populate("assignedTo", ASSIGNEE_FIELDS);
  if (populateBoard) query = query.populate("board", "name");

  const task = await query.lean();
  if (!task) return null;

  const [withCount] = await attachCommentCounts([task]);
  return withCount;
};

// Finds tasks, populates assignee (+board) and adds commentCount
const findTasks = async (
  filter,
  { sort = { createdAt: -1 }, skip = 0, limit = 500, populateBoard = false } = {}
) => {
  let query = Task.find(filter)
    .sort(sort)
    .skip(skip)
    .limit(limit)
    .populate("assignedTo", ASSIGNEE_FIELDS);

  if (populateBoard) query = query.populate("board", "name");

  const tasks = await query.lean();
  return attachCommentCounts(tasks);
};

module.exports = { attachCommentCounts, presentTask, findTasks, ASSIGNEE_FIELDS };
