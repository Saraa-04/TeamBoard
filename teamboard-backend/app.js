const express = require("express");
const cors = require("cors");
const helmet = require("helmet");

const { corsOptions } = require("./config/cors");
const { globalLimiter } = require("./middleware/rateLimiters");
const { notFound, errorHandler } = require("./middleware/errorHandler");

const authRoutes = require("./routes/authRoutes");
const taskRoutes = require("./routes/taskRoutes");
const boardRoutes = require("./routes/boardRoutes");
const commentRoutes = require("./routes/commentRoutes");

// Builds the Express app. It never connects to the DB or starts listening,
// so it can be imported by tests (Supertest) safely.
const app = express();

app.set("trust proxy", 1); // correct client IPs behind Render/Heroku proxies
app.use(helmet());
app.use(cors(corsOptions));
app.use(express.json({ limit: "1mb" }));
app.use("/api", globalLimiter);

app.get("/", (req, res) => res.send("TeamBoard API is running!"));
app.get("/api/health", (req, res) =>
  res.status(200).json({ status: "ok", uptime: process.uptime() })
);

app.use("/api/auth", authRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/boards", boardRoutes);
app.use("/api/comments", commentRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
