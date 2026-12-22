const Joi = require("joi");

const objectId = Joi.string().hex().length(24);

const fields = {
  title: Joi.string().trim().min(1).max(100),
  description: Joi.string().allow("").max(1000),
  tag: Joi.string().trim().max(50).allow(""),
  status: Joi.string().valid("Todo", "In Progress", "In Review", "Done"),
  priority: Joi.string().valid("Low", "Medium", "High"),
  assignedTo: objectId.allow(null, ""),
  dueDate: Joi.date().iso().allow(null, "")
};

const createTaskSchema = Joi.object({
  title: fields.title.required(),
  description: fields.description.optional(),
  tag: fields.tag.optional(),
  status: fields.status.optional(),
  priority: fields.priority.optional(),
  assignedTo: fields.assignedTo.optional(),
  dueDate: fields.dueDate.optional(),
  boardId: objectId.required()
});

const updateTaskSchema = Joi.object({
  title: fields.title.optional(),
  description: fields.description.optional(),
  tag: fields.tag.optional(),
  status: fields.status.optional(),
  priority: fields.priority.optional(),
  assignedTo: fields.assignedTo.optional(),
  dueDate: fields.dueDate.optional()
}).min(1);

module.exports = { createTaskSchema, updateTaskSchema };
