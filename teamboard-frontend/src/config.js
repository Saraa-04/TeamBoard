// Server origin (no trailing slash and no "/api"). Set VITE_API_URL in .env
export const SERVER_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

export const API_URL = `${SERVER_URL}/api`;

// Shows a "Use demo account" button on the login screen when set to "true"
export const SHOW_DEMO = import.meta.env.VITE_SHOW_DEMO === "true";

export const DEMO_ACCOUNT = {
  email: "sara@teamboard.dev",
  password: "Demo@1234"
};

export const TOKEN_KEY = "token";
