
const { registerSchema, loginSchema } = require("../validators/authValidator");
const { createTaskSchema, updateTaskSchema } = require("../validators/taskValidator");
const {
  createBoardSchema,
  addBoardMemberSchema,
  updateMemberRoleSchema
} = require("../validators/boardValidator");
const {
  createCommentSchema,
  updateCommentSchema
} = require("../validators/commentValidator");

const valid = { name: "Sara Hasan", email: "SARA@Example.com ", password: "Passw0rdOK" };
const oid = "507f1f77bcf86cd799439011";

describe("registerSchema", () => {
  test("accepts valid data and normalises email", () => {
    const { error, value } = registerSchema.validate(valid);
    expect(error).toBeUndefined();
    expect(value.email).toBe("sara@example.com");
  });

  test.each([
    ["short name", { ...valid, name: "S" }],
    ["long name", { ...valid, name: "x".repeat(51) }],
    ["bad email", { ...valid, email: "not-an-email" }],
    ["short password", { ...valid, password: "abc123" }],
    ["password without number", { ...valid, password: "onlyletters" }],
    ["password without letter", { ...valid, password: "12345678" }],
    ["password over 72 chars", { ...valid, password: "a1" + "x".repeat(71) }]
  ])("rejects %s", (_label, body) => {
    expect(registerSchema.validate(body).error).toBeDefined();
  });
});

describe("loginSchema", () => {
  test("requires email and password", () => {
    expect(loginSchema.validate({ email: "a@b.co", password: "x" }).error).toBeUndefined();
    expect(loginSchema.validate({ email: "a@b.co" }).error).toBeDefined();
    expect(loginSchema.validate({ password: "x" }).error).toBeDefined();
  });
});

describe("task schemas", () => {
  test("create accepts status, assignedTo and dueDate", () => {
    const { error, value } = createTaskSchema.validate({
      title: "Ship it",
      boardId: oid,
      status: "In Review",
      assignedTo: oid,
      dueDate: "2026-12-31"
    });
    expect(error).toBeUndefined();
    expect(value.status).toBe("In Review");
    expect(value.dueDate).toBeInstanceOf(Date);
  });

  test("create allows empty assignedTo and dueDate (clearing)", () => {
    expect(
      createTaskSchema.validate({ title: "x", boardId: oid, assignedTo: "", dueDate: null }).error
    ).toBeUndefined();
  });

  test.each([
    ["missing boardId", { title: "x" }],
    ["bad boardId", { title: "x", boardId: "123" }],
    ["bad status", { title: "x", boardId: oid, status: "Blocked" }],
    ["bad priority", { title: "x", boardId: oid, priority: "Urgent" }],
    ["bad assignedTo", { title: "x", boardId: oid, assignedTo: "nope" }],
    ["bad dueDate", { title: "x", boardId: oid, dueDate: "tomorrow-ish" }]
  ])("create rejects %s", (_l, body) => {
    expect(createTaskSchema.validate(body).error).toBeDefined();
  });

  test("update needs at least one field and allows null assignee", () => {
    expect(updateTaskSchema.validate({}).error).toBeDefined();
    expect(updateTaskSchema.validate({ assignedTo: null }).error).toBeUndefined();
  });
});

describe("board schemas", () => {
  test("board name is required and trimmed", () => {
    expect(createBoardSchema.validate({ name: "  Sprint 1 " }).value.name).toBe("Sprint 1");
    expect(createBoardSchema.validate({ name: "  " }).error).toBeDefined();
  });

  test("member role must be Editor or Viewer", () => {
    expect(addBoardMemberSchema.validate({ email: "a@b.co", role: "Owner" }).error).toBeDefined();
    expect(updateMemberRoleSchema.validate({ role: "Viewer" }).error).toBeUndefined();
  });
});

describe("comment schemas", () => {
  test("create accepts valid comment text and trims whitespace", () => {
    const { error, value } = createCommentSchema.validate({
      text: "  This is a valid comment  "
    });

    expect(error).toBeUndefined();
    expect(value.text).toBe("This is a valid comment");
  });

  test.each([
    ["empty text", { text: "" }],
    ["whitespace-only text", { text: "   " }],
    ["missing text", {}],
    ["text over 1000 characters", { text: "x".repeat(1001) }]
  ])("create rejects %s", (_label, body) => {
    expect(createCommentSchema.validate(body).error).toBeDefined();
  });

  test("update accepts valid comment text", () => {
    expect(
      updateCommentSchema.validate({ text: "Updated comment" }).error
    ).toBeUndefined();
  });

  test.each([
    ["empty text", { text: "" }],
    ["whitespace-only text", { text: "   " }],
    ["missing text", {}],
    ["text over 1000 characters", { text: "x".repeat(1001) }]
  ])("update rejects %s", (_label, body) => {
    expect(updateCommentSchema.validate(body).error).toBeDefined();
  });
});
