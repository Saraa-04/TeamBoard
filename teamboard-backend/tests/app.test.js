
// HTTP-level tests with Supertest. Models are mocked, so no database is needed.

jest.mock("../models/User", () => ({
  findOne: jest.fn(),
  findById: jest.fn(),
  create: jest.fn()
}));

jest.mock("../models/Board", () => ({
  findById: jest.fn(),
  find: jest.fn()
}));

jest.mock("../models/Task", () => ({
  findById: jest.fn(),
  create: jest.fn(),
  find: jest.fn(),
  countDocuments: jest.fn()
}));

jest.mock("../models/Comment", () => ({
  deleteMany: jest.fn(),
  aggregate: jest.fn()
}));

jest.mock("../utils/taskPresenter", () => ({
  presentTask: jest.fn(async (t) => ({
    ...(t.toObject ? t.toObject() : t),
    commentCount: 0
  })),
  findTasks: jest.fn(async () => []),
  attachCommentCounts: jest.fn(async (t) => t),
  ASSIGNEE_FIELDS: "name email"
}));

const request = require("supertest");
const bcrypt = require("bcryptjs");
const app = require("../app");
const User = require("../models/User");
const Board = require("../models/Board");
const Task = require("../models/Task");
const { tokenFor, makeBoard, newId } = require("./helpers");

// Mock the Mongoose query used by loginUser:
// User.findOne({ email }).select("+password")
const mockFindOneWithPassword = (user) => {
  User.findOne.mockReturnValue({
    select: jest.fn().mockResolvedValue(user)
  });
};

// protect() does User.findById(id).select("-password")
const loginAs = (userId) => {
  User.findById.mockReturnValue({
    select: jest.fn().mockResolvedValue({
      _id: userId,
      name: "Test",
      email: "t@t.co"
    })
  });

  return {
    Authorization: `Bearer ${tokenFor(userId)}`
  };
};

beforeEach(() => jest.clearAllMocks());

describe("basics", () => {
  test("GET /api/health returns ok", async () => {
    const res = await request(app).get("/api/health");

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
  });

  test("unknown routes return a JSON 404", async () => {
    const res = await request(app).get("/api/nope");

    expect(res.status).toBe(404);
    expect(res.type).toMatch(/json/);
    expect(res.body.message).toMatch(/not found/i);
  });

  test("sets security headers via helmet", async () => {
    const res = await request(app).get("/api/health");

    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["x-powered-by"]).toBeUndefined();
  });

  test("malformed JSON is a 400, not a crash", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .set("Content-Type", "application/json")
      .send("{bad json");

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/json/i);
  });
});

describe("CORS", () => {
  test("allows a configured origin", async () => {
    const res = await request(app)
      .get("/api/health")
      .set("Origin", "http://localhost:5173");

    expect(res.headers["access-control-allow-origin"]).toBe(
      "http://localhost:5173"
    );
  });

  test("allows each origin in the comma-separated CLIENT_URL list", async () => {
    const res = await request(app)
      .get("/api/health")
      .set("Origin", "https://teamboard.example.com");

    expect(res.headers["access-control-allow-origin"]).toBe(
      "https://teamboard.example.com"
    );
  });

  test("rejects an unknown origin and never answers with *", async () => {
    const res = await request(app)
      .get("/api/health")
      .set("Origin", "https://evil.example.com");

    expect(res.status).toBe(403);
    expect(res.headers["access-control-allow-origin"]).toBeUndefined();
  });
});

describe("auth validation", () => {
  test("register rejects weak input with a list of errors", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({
        name: "S",
        email: "bad",
        password: "short"
      });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Validation failed");
    expect(res.body.errors.length).toBeGreaterThanOrEqual(3);
  });

  test("login requires email and password", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({});

    expect(res.status).toBe(400);
  });

  test("register creates a user and returns token + user", async () => {
    User.findOne.mockResolvedValue(null);

    User.create.mockImplementation(async (data) => ({
      _id: newId(),
      ...data
    }));

    const res = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Sara Fatima",
        email: "Sara@Test.com",
        password: "Passw0rd1"
      });

    expect(res.status).toBe(201);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.email).toBe("sara@test.com");
    expect(res.body.user.password).toBeUndefined();

    // Password must be stored hashed.
    expect(User.create.mock.calls[0][0].password).not.toBe("Passw0rd1");
  });

  test("register rejects an existing email", async () => {
    User.findOne.mockResolvedValue({
      _id: newId()
    });

    const res = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Sara Fatima",
        email: "sara@test.com",
        password: "Passw0rd1"
      });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("User already exists");
  });

  test("login: unknown user and wrong password both give the same 401", async () => {
    mockFindOneWithPassword(null);

    const a = await request(app)
      .post("/api/auth/login")
      .send({
        email: "a@b.co",
        password: "x"
      });

    mockFindOneWithPassword({
      _id: newId(),
      password: await bcrypt.hash("right", 4)
    });

    const b = await request(app)
      .post("/api/auth/login")
      .send({
        email: "a@b.co",
        password: "wrong"
      });

    expect(a.status).toBe(401);
    expect(b.status).toBe(401);
    expect(a.body.message).toBe(b.body.message);
  });

  test("login succeeds with correct credentials", async () => {
    const id = newId();

    mockFindOneWithPassword({
      _id: id,
      name: "Sara",
      email: "a@b.co",
      password: await bcrypt.hash("Passw0rd1", 4)
    });

    const res = await request(app)
      .post("/api/auth/login")
      .send({
        email: "a@b.co",
        password: "Passw0rd1"
      });

    expect(res.status).toBe(200);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.id).toBe(id.toString());
  });

  test("rate limiting is disabled in the test environment", async () => {
    const statuses = [];

    for (let i = 0; i < 25; i++) {
      const res = await request(app)
        .post("/api/auth/login")
        .send({});

      statuses.push(res.status);
    }

    expect(statuses).not.toContain(429);
  });
});

describe("protected routes", () => {
  test.each([
    ["get", "/api/auth/me"],
    ["get", "/api/boards"],
    ["get", "/api/tasks"],
    ["get", "/api/tasks/mine"],
    ["get", "/api/comments/abc"]
  ])("%s %s without a token -> 401", async (method, url) => {
    const res = await request(app)[method](url);

    expect(res.status).toBe(401);
  });

  test("an invalid token -> 401", async () => {
    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", "Bearer garbage");

    expect(res.status).toBe(401);
  });

  test("a token for a deleted user -> 401", async () => {
    User.findById.mockReturnValue({
      select: jest.fn().mockResolvedValue(null)
    });

    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${tokenFor(newId())}`);

    expect(res.status).toBe(401);
  });

  test("GET /api/auth/me returns the current user", async () => {
    const id = newId();

    const res = await request(app)
      .get("/api/auth/me")
      .set(loginAs(id));

    expect(res.status).toBe(200);
    expect(res.body.user.id).toBe(id.toString());
  });
});

describe("board role enforcement over HTTP", () => {
  const ctx = makeBoard();

  const taskBody = {
    title: "New task",
    boardId: ctx.board._id.toString()
  };

  beforeEach(() => {
    Board.findById.mockResolvedValue(ctx.board);

    Task.create.mockImplementation(async (data) => ({
      _id: newId(),
      ...data
    }));
  });

  test("Viewer cannot create tasks", async () => {
    const res = await request(app)
      .post("/api/tasks")
      .set(loginAs(ctx.viewer))
      .send(taskBody);

    expect(res.status).toBe(403);
    expect(Task.create).not.toHaveBeenCalled();
  });

  test("a non-member cannot create tasks", async () => {
    const res = await request(app)
      .post("/api/tasks")
      .set(loginAs(ctx.outsider))
      .send(taskBody);

    expect(res.status).toBe(403);
  });

  test("Editor can create a task, and the requested status is kept", async () => {
    const res = await request(app)
      .post("/api/tasks")
      .set(loginAs(ctx.editor))
      .send({
        ...taskBody,
        status: "In Review"
      });

    expect(res.status).toBe(201);
    expect(Task.create.mock.calls[0][0].status).toBe("In Review");
  });

  test("assigning a task to a non-member is rejected", async () => {
    const res = await request(app)
      .post("/api/tasks")
      .set(loginAs(ctx.owner))
      .send({
        ...taskBody,
        assignedTo: ctx.outsider.toString()
      });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/member/i);
  });

  test("assigning a task to a member is accepted", async () => {
    const res = await request(app)
      .post("/api/tasks")
      .set(loginAs(ctx.owner))
      .send({
        ...taskBody,
        assignedTo: ctx.viewer.toString()
      });

    expect(res.status).toBe(201);
  });

  test("only the owner can rename a board or manage members", async () => {
    const id = ctx.board._id.toString();

    const patch = await request(app)
      .patch(`/api/boards/${id}`)
      .set(loginAs(ctx.editor))
      .send({
        name: "X"
      });

    expect(patch.status).toBe(403);

    const add = await request(app)
      .post(`/api/boards/${id}/members`)
      .set(loginAs(ctx.editor))
      .send({
        email: "a@b.co",
        role: "Viewer"
      });

    expect(add.status).toBe(403);

    const del = await request(app)
      .delete(`/api/boards/${id}`)
      .set(loginAs(ctx.editor));

    expect(del.status).toBe(403);
  });

  test("a non-member cannot list tasks of a board", async () => {
    const res = await request(app)
      .get(`/api/tasks?boardId=${ctx.board._id}`)
      .set(loginAs(ctx.outsider));

    expect(res.status).toBe(403);
  });

  test("the owner cannot be removed from their board", async () => {
    const id = ctx.board._id.toString();

    const res = await request(app)
      .delete(`/api/boards/${id}/members/${ctx.owner}`)
      .set(loginAs(ctx.owner));

    expect(res.status).toBe(400);
  });

  test("a Viewer cannot remove another member", async () => {
    const id = ctx.board._id.toString();

    const res = await request(app)
      .delete(`/api/boards/${id}/members/${ctx.editor}`)
      .set(loginAs(ctx.viewer));

    expect(res.status).toBe(403);
  });

  test("an invalid ObjectId in a URL is a 400, not a 500", async () => {
    Board.findById.mockRejectedValue(
      Object.assign(new Error("Cast failed"), {
        name: "CastError"
      })
    );

    const res = await request(app)
      .get("/api/boards/not-an-id/members")
      .set(loginAs(ctx.owner));

    expect(res.status).toBe(400);
  });
});
