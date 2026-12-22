
const mongoose = require("mongoose");

const taskSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },

  description: {
    type: String,
    default: ""
  },

  tag: {
    type: String,
    default: "GENERAL"
  },

  // Legacy free-text assignee (kept for old data; use assignedTo)
  assignee: {
    type: String,
    default: ""
  },

  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    default: null
  },

  dueDate: {
    type: Date,
    default: null
  },

  status: {
    type: String,
    enum: ["Todo", "In Progress", "In Review", "Done"],
    default: "Todo"
  },

  priority: {
    type: String,
    enum: ["Low", "Medium", "High"],
    default: "Medium"
  },

  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  
  board: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "Board",
  default: null
},
attachments: [
  {
    fileName: {
      type: String,
      required: true
    },
    fileUrl: {
      type: String,
      required: true
    },
    publicId: {
      type: String,
      required: true
    },
    fileType: {
      type: String,
      required: true
    },
    fileSize: {
      type: Number,
      required: true
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  }
]

}, { timestamps: true });

taskSchema.index({ board: 1, status: 1 });
taskSchema.index({ assignedTo: 1 });

module.exports = mongoose.model("Task", taskSchema);
