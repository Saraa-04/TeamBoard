jest.mock("../models/Board", () => ({ findById: jest.fn() }));
jest.mock("../models/Task", () => ({ findById: jest.fn() }));

const Board = require("../models/Board");
const Task = require("../models/Task");
const { getBoardRole, hasRole, requireBoardRole } = require("../utils/permissions");
const { makeBoard, newId, runMiddleware } = require("./helpers");

describe("getBoardRole", () => {
  const { board, owner, editor, viewer, outsider } = makeBoard();

  test("identifies owner, editor, viewer and outsider", () => {
    expect(getBoardRole(board, owner)).toBe("Owner");
    expect(getBoardRole(board, editor)).toBe("Editor");
    expect(getBoardRole(board, viewer)).toBe("Viewer");
    expect(getBoardRole(board, outsider)).toBeNull();
  });

  test("accepts string ids and populated user objects", () => {
    expect(getBoardRole(board, editor.toString())).toBe("Editor");
    expect(getBoardRole(board, { _id: viewer })).toBe("Viewer");
  });

  test("returns null for missing board or user", () => {
    expect(getBoardRole(null, owner)).toBeNull();
    expect(getBoardRole(board, undefined)).toBeNull();
  });
});

describe("hasRole", () => {
  test("ranks Viewer < Editor < Owner", () => {
    expect(hasRole("Owner", "Editor")).toBe(true);
    expect(hasRole("Editor", "Editor")).toBe(true);
    expect(hasRole("Viewer", "Editor")).toBe(false);
    expect(hasRole("Editor", "Owner")).toBe(false);
    expect(hasRole(null, "Viewer")).toBe(false);
  });
});

describe("requireBoardRole permission matrix (board id in params)", () => {
  const { board, owner, editor, viewer, outsider } = makeBoard();

  beforeEach(() => {
    Board.findById.mockReset();
    Board.findById.mockResolvedValue(board);
  });

  const call = (minRole, userId) =>
    runMiddleware(requireBoardRole(minRole), {
      params: { id: board._id.toString() },
      body: {},
      user: { _id: userId }
    });

  const matrix = [
    // minRole, user, allowed
    ["Viewer", "owner", true],
    ["Viewer", "editor", true],
    ["Viewer", "viewer", true],
    ["Viewer", "outsider", false],
    ["Editor", "owner", true],
    ["Editor", "editor", true],
    ["Editor", "viewer", false],
    ["Editor", "outsider", false],
    ["Owner", "owner", true],
    ["Owner", "editor", false],
    ["Owner", "viewer", false],
    ["Owner", "outsider", false]
  ];
  const users = { owner, editor, viewer, outsider };

  test.each(matrix)("min %s / %s -> allowed=%s", async (minRole, who, allowed) => {
    const { err, req } = await call(minRole, users[who]);

    if (allowed) {
      expect(err).toBeUndefined();
      expect(req.board).toBe(board);
      expect(req.boardRole).toBe(getBoardRole(board, users[who]));
    } else {
      expect(err.status).toBe(403);
    }
  });

  test("404 when the board does not exist", async () => {
    Board.findById.mockResolvedValue(null);
    const { err } = await call("Viewer", owner);
    expect(err.status).toBe(404);
  });
});

describe("requireBoardRole sources", () => {
  const { board, owner, editor, viewer } = makeBoard();

  beforeEach(() => {
    Board.findById.mockReset();
    Task.findById.mockReset();
  });

  test("body source reads body.boardId", async () => {
    Board.findById.mockResolvedValue(board);
    const { err, req } = await runMiddleware(requireBoardRole("Editor", "body"), {
      params: {},
      body: { boardId: board._id.toString() },
      user: { _id: editor }
    });
    expect(err).toBeUndefined();
    expect(req.boardRole).toBe("Editor");
  });

  test("body source without boardId is a 400", async () => {
    const { err } = await runMiddleware(requireBoardRole("Editor", "body"), {
      params: {},
      body: {},
      user: { _id: editor }
    });
    expect(err.status).toBe(400);
  });

  test("task source loads the task and its board", async () => {
    const task = { _id: newId(), board: board._id, user: owner };
    Task.findById.mockResolvedValue(task);
    Board.findById.mockResolvedValue(board);

    const { err, req } = await runMiddleware(requireBoardRole("Editor", "task"), {
      params: { id: task._id.toString() },
      body: {},
      user: { _id: owner }
    });

    expect(err).toBeUndefined();
    expect(req.task).toBe(task);
    expect(req.board).toBe(board);
  });

  test("task source blocks a Viewer from editing", async () => {
    Task.findById.mockResolvedValue({ _id: newId(), board: board._id, user: owner });
    Board.findById.mockResolvedValue(board);

    const { err } = await runMiddleware(requireBoardRole("Editor", "task"), {
      params: { id: "x" },
      body: {},
      user: { _id: viewer }
    });
    expect(err.status).toBe(403);
  });

  test("404 for a missing task", async () => {
    Task.findById.mockResolvedValue(null);
    const { err } = await runMiddleware(requireBoardRole("Editor", "task"), {
      params: { id: "x" },
      body: {},
      user: { _id: owner }
    });
    expect(err.status).toBe(404);
  });

  test("legacy personal task (no board) only for its creator", async () => {
    const task = { _id: newId(), board: null, user: owner };
    Task.findById.mockResolvedValue(task);

    const allowed = await runMiddleware(requireBoardRole("Editor", "task"), {
      params: { id: "x" },
      body: {},
      user: { _id: owner }
    });
    expect(allowed.err).toBeUndefined();
    expect(allowed.req.board).toBeNull();

    const denied = await runMiddleware(requireBoardRole("Editor", "task"), {
      params: { id: "x" },
      body: {},
      user: { _id: viewer }
    });
    expect(denied.err.status).toBe(403);
  });
});
