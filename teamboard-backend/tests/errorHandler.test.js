const { errorHandler, notFound } = require("../middleware/errorHandler");
const ApiError = require("../utils/ApiError");

const run = (err, req = { method: "GET", originalUrl: "/x" }) => {
  const res = {
    headersSent: false,
    statusCode: null,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(payload) { this.body = payload; return this; }
  };
  jest.spyOn(console, "error").mockImplementation(() => {});
  errorHandler(err, req, res, () => {});
  console.error.mockRestore();
  return res;
};

describe("errorHandler", () => {
  test("ApiError keeps its status, message and errors list", () => {
    const res = run(new ApiError(400, "Validation failed", ["a", "b"]));
    expect(res.statusCode).toBe(400);
    expect(res.body).toEqual({ message: "Validation failed", errors: ["a", "b"] });
  });

  test("Mongoose CastError becomes 400 without internals", () => {
    const err = Object.assign(new Error("Cast to ObjectId failed for value ..."), { name: "CastError" });
    const res = run(err);
    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe("Invalid ID format");
  });

  test("Mongoose ValidationError lists messages", () => {
    const err = Object.assign(new Error("boom"), {
      name: "ValidationError",
      errors: { name: { message: "Name is required" } }
    });
    const res = run(err);
    expect(res.statusCode).toBe(400);
    expect(res.body.errors).toEqual(["Name is required"]);
  });

  test("duplicate key becomes 409", () => {
    const res = run(Object.assign(new Error("E11000 dup key ..."), { code: 11000 }));
    expect(res.statusCode).toBe(409);
    expect(res.body.message).not.toMatch(/E11000/);
  });

  test("JWT errors become 401", () => {
    expect(run(Object.assign(new Error("jwt malformed"), { name: "JsonWebTokenError" })).statusCode).toBe(401);
    expect(run(Object.assign(new Error("jwt expired"), { name: "TokenExpiredError" })).statusCode).toBe(401);
  });

  test("Multer file-size error becomes a friendly 400", () => {
    const res = run(Object.assign(new Error("File too large"), { name: "MulterError", code: "LIMIT_FILE_SIZE" }));
    expect(res.statusCode).toBe(400);
    expect(res.body.message).toMatch(/5 MB/);
  });

  test("500s expose the message in development but hide it in production", () => {
    const original = process.env.NODE_ENV;

    process.env.NODE_ENV = "development";
    expect(run(new Error("db exploded")).body.message).toBe("db exploded");

    process.env.NODE_ENV = "production";
    const res = run(new Error("db exploded at 10.0.0.5"));
    expect(res.statusCode).toBe(500);
    expect(res.body).toEqual({ message: "Internal server error" });

    process.env.NODE_ENV = original;
  });

  test("notFound forwards a 404 ApiError", () => {
    const next = jest.fn();
    notFound({ method: "GET", originalUrl: "/nope" }, {}, next);
    expect(next.mock.calls[0][0].status).toBe(404);
  });
});
