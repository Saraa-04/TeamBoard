const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");

const newId = () => new mongoose.Types.ObjectId();

const tokenFor = (userId) =>
  jwt.sign({ id: userId.toString() }, process.env.JWT_SECRET, { expiresIn: "1h" });

// Plain-object board with an owner, an Editor and a Viewer
const makeBoard = () => {
  const owner = newId();
  const editor = newId();
  const viewer = newId();
  const outsider = newId();

  return {
    owner,
    editor,
    viewer,
    outsider,
    board: {
      _id: newId(),
      name: "Test board",
      owner,
      members: [
        { user: editor, role: "Editor" },
        { user: viewer, role: "Viewer" }
      ]
    }
  };
};

// Runs an Express-style middleware and resolves with what happened
const runMiddleware = (middleware, req) =>
  new Promise((resolve) => {
    middleware(req, {}, (err) => resolve({ err, req }));
  });

module.exports = { newId, tokenFor, makeBoard, runMiddleware };
