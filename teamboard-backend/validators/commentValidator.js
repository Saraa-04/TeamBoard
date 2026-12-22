
const Joi = require("joi");

// Validation when adding a comment
const createCommentSchema = Joi.object({
  text: Joi.string()
    .trim()
    .min(1)
    .max(1000)
    .required()
    .messages({
      "string.empty": "Comment text is required",
      "string.max": "Comment cannot exceed 1000 characters",
      "any.required": "Comment text is required"
    })
});

// Validation when editing a comment
const updateCommentSchema = Joi.object({
  text: Joi.string()
    .trim()
    .min(1)
    .max(1000)
    .required()
    .messages({
      "string.empty": "Comment text is required",
      "string.max": "Comment cannot exceed 1000 characters",
      "any.required": "Comment text is required"
    })
});

module.exports = {
  createCommentSchema,
  updateCommentSchema
};
