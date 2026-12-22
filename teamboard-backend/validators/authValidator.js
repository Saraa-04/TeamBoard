const Joi = require("joi");

const registerSchema = Joi.object({
  name: Joi.string().trim().min(2).max(50).required().messages({
    "string.empty": "Name is required",
    "string.min": "Name must be at least 2 characters",
    "string.max": "Name cannot exceed 50 characters",
    "any.required": "Name is required"
  }),
  email: Joi.string().trim().lowercase().email().max(254).required().messages({
    "string.email": "Please enter a valid email address",
    "string.empty": "Email is required",
    "any.required": "Email is required"
  }),
  password: Joi.string()
    .min(8)
    .max(72)
    .pattern(/[A-Za-z]/, "letter")
    .pattern(/\d/, "number")
    .required()
    .messages({
      "string.min": "Password must be at least 8 characters",
      "string.max": "Password cannot exceed 72 characters",
      "string.pattern.name": "Password must contain at least one letter and one number",
      "string.empty": "Password is required",
      "any.required": "Password is required"
    })
});

const loginSchema = Joi.object({
  email: Joi.string().trim().lowercase().email().required().messages({
    "string.email": "Please enter a valid email address",
    "string.empty": "Email is required",
    "any.required": "Email is required"
  }),
  password: Joi.string().max(72).required().messages({
    "string.empty": "Password is required",
    "any.required": "Password is required"
  })
});

module.exports = { registerSchema, loginSchema };
