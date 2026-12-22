
const mongoose = require("mongoose");

const boardSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },

  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },

  members: [
    {
      user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
      },

      role: {
        type: String,
        enum: ["Editor", "Viewer"],
        default: "Viewer"
      }
    }
  ]

}, { timestamps: true });

boardSchema.index({ "members.user": 1 });
boardSchema.index({ owner: 1 });

module.exports = mongoose.model("Board", boardSchema);