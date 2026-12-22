
/**
 * DB-backed integration suite (real MongoDB via mongodb-memory-server).
 *
 * Run with:
 * $env:MONGOMS_VERSION="7.0.14"
 * $env:RUN_DB_TESTS="1"
 * npm.cmd test
 */

const request = require("supertest");

jest.mock("../config/cloudinary", () => ({
  uploader: {
    destroy: jest.fn().mockResolvedValue({ result: "ok" }),
    upload_stream: jest.fn()
  }
}));

const describeDb = process.env.RUN_DB_TESTS ? describe : describe.skip;

describeDb("TeamBoard API (real MongoDB)", () => {
  let mongod;
  let mongoose;
  let app;
  let Task;
  let Comment;
  let Board;

  const users = {};

  const register = async (name, email) => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({
        name,
        email,
        password: "Passw0rd1"
      });

    expect(res.status).toBe(201);

    return {
      id: res.body.user.id,
      email,
      headers: {
        Authorization: `Bearer ${res.body.token}`
      }
    };
  };

  beforeAll(async () => {
    const { MongoMemoryServer } = require("mongodb-memory-server");
    mongoose = require("mongoose");

    mongod = await MongoMemoryServer.create();

    await mongoose.connect(mongod.getUri(), {
      serverSelectionTimeoutMS: 10000,
      runtimeAdapters: {
        os: require("os")
      }
    });

    app = require("../app");

    Task = require("../models/Task");
    Comment = require("../models/Comment");
    Board = require("../models/Board");

    users.owner = await register(
      "Olivia Owner",
      "owner@test.dev"
    );

    users.editor = await register(
      "Eddie Editor",
      "editor@test.dev"
    );

    users.viewer = await register(
      "Vera Viewer",
      "viewer@test.dev"
    );

    users.outsider = await register(
      "Otto Outsider",
      "outsider@test.dev"
    );
  }, 30000);

  afterAll(async () => {
    if (mongoose?.connection?.readyState) {
      await mongoose.disconnect();
    }

    if (mongod) {
      await mongod.stop();
    }
  });

  let boardId;
  let taskId;

  test("owner creates a board and sees myRole = Owner", async () => {
    const res = await request(app)
      .post("/api/boards")
      .set(users.owner.headers)
      .send({ name: "Sprint 1" });

    expect(res.status).toBe(201);
    expect(res.body.board.myRole).toBe("Owner");

    boardId = res.body.board._id;
  });

  test("owner invites an editor and a viewer; duplicates are rejected", async () => {
    for (const [who, role] of [
      ["editor", "Editor"],
      ["viewer", "Viewer"]
    ]) {
      const res = await request(app)
        .post(`/api/boards/${boardId}/members`)
        .set(users.owner.headers)
        .send({
          email: users[who].email,
          role
        });

      expect(res.status).toBe(200);
    }

    const dup = await request(app)
      .post(`/api/boards/${boardId}/members`)
      .set(users.owner.headers)
      .send({
        email: users.editor.email,
        role: "Viewer"
      });

    expect(dup.status).toBe(400);
  });

  test("invalid email and self-invitation are rejected", async () => {
    const invalidEmail = await request(app)
      .post(`/api/boards/${boardId}/members`)
      .set(users.owner.headers)
      .send({
        email: "not-an-email",
        role: "Editor"
      });

    expect(invalidEmail.status).toBe(400);

    const selfInvite = await request(app)
      .post(`/api/boards/${boardId}/members`)
      .set(users.owner.headers)
      .send({
        email: users.owner.email,
        role: "Editor"
      });

    expect(selfInvite.status).toBe(400);
  });

  test("members list has the contract shape", async () => {
    const res = await request(app)
      .get(`/api/boards/${boardId}/members`)
      .set(users.viewer.headers);

    expect(res.status).toBe(200);
    expect(res.body.owner.role).toBe("Owner");
    expect(res.body.members).toHaveLength(2);

    expect(res.body.members[0]).toEqual(
      expect.objectContaining({
        _id: expect.any(String),
        name: expect.any(String),
        role: expect.any(String)
      })
    );
  });

  test("editor creates a task with status, assignee and due date", async () => {
    const res = await request(app)
      .post("/api/tasks")
      .set(users.editor.headers)
      .send({
        title: "Write docs",
        boardId,
        status: "In Progress",
        assignedTo: users.viewer.id,
        dueDate: "2030-01-15"
      });

    expect(res.status).toBe(201);
    expect(res.body.task.status).toBe("In Progress");
    expect(res.body.task.assignedTo.name).toBe("Vera Viewer");
    expect(res.body.task.commentCount).toBe(0);

    taskId = res.body.task._id;
  });

  test("viewer cannot modify the task but can comment", async () => {
    const put = await request(app)
      .put(`/api/tasks/${taskId}`)
      .set(users.viewer.headers)
      .send({ title: "Hacked" });

    expect(put.status).toBe(403);

    const comment = await request(app)
      .post(`/api/comments/${taskId}`)
      .set(users.viewer.headers)
      .send({ text: "Looks good" });

    expect(comment.status).toBe(201);
  });

  test("outsider gets 403 on board data", async () => {
    const res = await request(app)
      .get(`/api/tasks?boardId=${boardId}`)
      .set(users.outsider.headers);

    expect(res.status).toBe(403);
  });

  test("GET /api/tasks?boardId= returns commentCount and pagination totals", async () => {
    const res = await request(app)
      .get(`/api/tasks?boardId=${boardId}&limit=10`)
      .set(users.owner.headers);

    expect(res.status).toBe(200);
    expect(res.body.total).toBe(1);
    expect(res.body.tasks[0].commentCount).toBe(1);
  });

  test("GET /api/tasks/mine lists tasks assigned to me with board populated", async () => {
    const res = await request(app)
      .get("/api/tasks/mine")
      .set(users.viewer.headers);

    expect(res.status).toBe(200);
    expect(res.body.tasks).toHaveLength(1);
    expect(res.body.tasks[0].board.name).toBe("Sprint 1");
  });

  test("owner changes a member role and the new permissions apply", async () => {
    const res = await request(app)
      .patch(`/api/boards/${boardId}/members/${users.viewer.id}`)
      .set(users.owner.headers)
      .send({ role: "Editor" });

    expect(res.status).toBe(200);

    const put = await request(app)
      .put(`/api/tasks/${taskId}`)
      .set(users.viewer.headers)
      .send({ status: "Done" });

    expect(put.status).toBe(200);
  });

  test("removing a member unassigns their tasks and revokes access", async () => {
    const del = await request(app)
      .delete(`/api/boards/${boardId}/members/${users.viewer.id}`)
      .set(users.owner.headers);

    expect(del.status).toBe(200);

    const task = await Task.findById(taskId);
    expect(task.assignedTo).toBeNull();

    const res = await request(app)
      .get(`/api/tasks?boardId=${boardId}`)
      .set(users.viewer.headers);

    expect(res.status).toBe(403);
  });

  test("a member can leave a board; the owner cannot be removed", async () => {
    const leave = await request(app)
      .delete(`/api/boards/${boardId}/members/${users.editor.id}`)
      .set(users.editor.headers);

    expect(leave.status).toBe(200);

    const removeOwner = await request(app)
      .delete(`/api/boards/${boardId}/members/${users.owner.id}`)
      .set(users.owner.headers);

    expect(removeOwner.status).toBe(400);
  });

  test("owner renames the board", async () => {
    const res = await request(app)
      .patch(`/api/boards/${boardId}`)
      .set(users.owner.headers)
      .send({ name: "Sprint 2" });

    expect(res.status).toBe(200);
    expect(res.body.board.name).toBe("Sprint 2");
  });

  test("deleting a task also deletes its comments", async () => {
    const del = await request(app)
      .delete(`/api/tasks/${taskId}`)
      .set(users.owner.headers);

    expect(del.status).toBe(200);

    expect(
      await Comment.countDocuments({ task: taskId })
    ).toBe(0);
  });

  test("deleting a board removes its tasks and comments", async () => {
    const created = await request(app)
      .post("/api/tasks")
      .set(users.owner.headers)
      .send({
        title: "Temp",
        boardId
      });

    await request(app)
      .post(`/api/comments/${created.body.task._id}`)
      .set(users.owner.headers)
      .send({ text: "bye" });

    const del = await request(app)
      .delete(`/api/boards/${boardId}`)
      .set(users.owner.headers);

    expect(del.status).toBe(200);

    expect(
      await Board.countDocuments({ _id: boardId })
    ).toBe(0);

    expect(
      await Task.countDocuments({ board: boardId })
    ).toBe(0);

    expect(
      await Comment.countDocuments({ board: boardId })
    ).toBe(0);
  });
});
