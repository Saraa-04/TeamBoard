// Allowed frontend origins from CLIENT_URL (comma-separated). Never "*".
const getAllowedOrigins = () =>
  (process.env.CLIENT_URL || "http://localhost:5173")
    .split(",")
    .map((o) => o.trim().replace(/\/$/, ""))
    .filter(Boolean);

// Requests without an Origin header (curl, server-to-server, same-origin) are allowed
const corsOrigin = (origin, callback) => {
  if (!origin) return callback(null, true);
  if (getAllowedOrigins().includes(origin.replace(/\/$/, ""))) {
    return callback(null, true);
  }
  return callback(new Error("Not allowed by CORS"));
};

const corsOptions = {
  origin: corsOrigin,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"]
};

module.exports = { corsOptions, getAllowedOrigins };
