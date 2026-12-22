const ApiError = require("../utils/ApiError");

// Validates req.body against a Joi schema (strips unknown keys)
const validate = (schema) => (req, res, next) => {
  const { error, value } = schema.validate(req.body || {}, {
    abortEarly: false,
    stripUnknown: true
  });

  if (error) {
    return next(
      new ApiError(
        400,
        "Validation failed",
        error.details.map((detail) => detail.message)
      )
    );
  }

  req.body = value;
  next();
};

module.exports = validate;
