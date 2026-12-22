const { rateLimit } = require("express-rate-limit");

const isTest = () => process.env.NODE_ENV === "test";

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  skip: isTest,
  message: { message: "Too many attempts. Please try again in 15 minutes." }
});

const globalLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 300,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  skip: isTest,
  message: { message: "Too many requests. Please slow down." }
});

module.exports = { authLimiter, globalLimiter };
