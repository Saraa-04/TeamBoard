
// Idempotent demo data: npm run seed
require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const User = require("../models/User");
const Board = require("../models/Board");
const Task = require("../models/Task");

const PASSWORD = "Demo@1234";
const BOARD_NAME = "Website Redesign";

const USERS = [
  { name: "Sara", email: "sara.test@example.com" },
  { name: "Alex", email: "alex.test@example.com" },
  { name: "Visitor Test", email: "viewer.test@example.com" }
];

const run = async () => {
  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is not set (see .env.example)");
  }

  await mongoose.connect(process.env.MONGO_URI);

  const hash = await bcrypt.hash(PASSWORD, 10);

  const users = await Promise.all(
    USERS.map((user) =>
      User.findOneAndUpdate(
        { email: user.email },
        {
          $setOnInsert: {
            name: user.name,
            email: user.email,
            password: hash
          }
        },
        {
          upsert: true,
          returnDocument: "after"
        }
      )
    )
  );

  const [sara, alex, visitor] = users;

  // Find Sara's existing board instead of deleting it.
  let board = await Board.findOne({
    name: BOARD_NAME,
    owner: sara._id
  });

  if (!board) {
    board = await Board.create({
      name: BOARD_NAME,
      owner: sara._id,
      members: [
        { user: alex._id, role: "Editor" },
        { user: visitor._id, role: "Viewer" }
      ]
    });
  } else {
    // Add missing members without changing existing tasks or comments.
    const alexExists = board.members.some(
      (member) => member.user.toString() === alex._id.toString()
    );

    const visitorExists = board.members.some(
      (member) => member.user.toString() === visitor._id.toString()
    );

    if (!alexExists) {
      board.members.push({
        user: alex._id,
        role: "Editor"
      });
    }

    if (!visitorExists) {
      board.members.push({
        user: visitor._id,
        role: "Viewer"
      });
    }

    await board.save();
  }

  const taskCount = await Task.countDocuments({
    board: board._id
  });

  console.log("\nSeed complete.");
  console.log("Demo accounts:");

  USERS.forEach((user, index) => {
    console.log(`  ${user.name}: ${user.email}`);
  });

  console.log(`\nPassword for newly created accounts: ${PASSWORD}`);
  console.log(`Existing account passwords were preserved.`);
  console.log(`\nBoard: "${BOARD_NAME}"`);
  console.log(`Tasks preserved: ${taskCount}\n`);

  await mongoose.disconnect();
};

run().catch(async (error) => {
  console.error("Seed failed:", error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
