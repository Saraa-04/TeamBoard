
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

const publicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email
});

// Generate JWT token
const signToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
    algorithm: "HS256"
  });

// POST /api/auth/register
const registerUser = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  if (await User.findOne({ email })) {
    throw new ApiError(400, "User already exists");
  }

  const user = await User.create({
    name,
    email,
    password: await bcrypt.hash(password, 10)
  });

  res.status(201).json({
    message: "User registered successfully!",
    token: signToken(user._id),
    user: publicUser(user)
  });
});

// POST /api/auth/login
const loginUser = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select("+password");

  const valid =
    user && (await bcrypt.compare(password, user.password));

  if (!valid) {
    throw new ApiError(401, "Invalid email or password");
  }

  res.status(200).json({
    message: "Login successful!",
    token: signToken(user._id),
    user: publicUser(user)
  });
});

// GET /api/auth/me
const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    user: publicUser(req.user)
  });
});

module.exports = { registerUser, loginUser, getMe };
