
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

// Protects routes: verifies the Bearer token and attaches req.user
const protect = asyncHandler(async (req, res, next) => {
  // Check JWT configuration
  if (!process.env.JWT_SECRET) {
    throw new ApiError(500, "Server authentication configuration error");
  }

  const header = req.headers.authorization;

  if (!header || !header.startsWith("Bearer ")) {
    throw new ApiError(401, "Not authorized, no token provided");
  }

  const token = header.split(" ")[1];

  let decoded;

  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"]
    });
  } catch {
    throw new ApiError(401, "Not authorized, token is invalid");
  }

  const user = await User.findById(decoded.id).select("-password");

  if (!user) {
    throw new ApiError(401, "User not found");
  }

  req.user = user;
  next();
});

module.exports = protect;
