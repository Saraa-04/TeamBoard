const Joi = require("joi");

const createBoardSchema = Joi.object({
  name: Joi.string().trim().min(1).max(100).required()
});

const updateBoardSchema = Joi.object({
  name: Joi.string().trim().min(1).max(100).required()
});

const addBoardMemberSchema = Joi.object({
  email: Joi.string().trim().email().lowercase().required(),
  role: Joi.string().valid("Editor", "Viewer").required()
});

const updateMemberRoleSchema = Joi.object({
  role: Joi.string().valid("Editor", "Viewer").required()
});

module.exports = {
  createBoardSchema,
  updateBoardSchema,
  addBoardMemberSchema,
  updateMemberRoleSchema
};
