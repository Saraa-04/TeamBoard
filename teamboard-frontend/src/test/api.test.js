import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Minimal localStorage / window for the Node test environment
beforeEach(() => {
  const store = {};
  vi.stubGlobal("localStorage", {
    getItem: (key) => store[key] ?? null,
    setItem: (key, value) => { store[key] = String(value); },
    removeItem: (key) => { delete store[key]; }
  });
  vi.stubGlobal("window", { dispatchEvent: vi.fn() });
  vi.stubGlobal("CustomEvent", class { constructor(type) { this.type = type; } });
});

afterEach(() => vi.unstubAllGlobals());

const respond = (status, body) =>
  vi.fn().mockResolvedValue({ ok: status < 400, status, text: async () => body });

describe("api client", () => {
  it("sends the bearer token and parses JSON", async () => {
    localStorage.setItem("token", "abc");
    const fetchMock = respond(200, JSON.stringify({ boards: [] }));
    vi.stubGlobal("fetch", fetchMock);

    const { boardsApi } = await import("../services/api");
    await expect(boardsApi.list()).resolves.toEqual({ boards: [] });
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe("Bearer abc");
  });

  it("turns validation errors into readable messages", async () => {
    vi.stubGlobal("fetch", respond(400, JSON.stringify({ message: "Validation failed", errors: ["Title is required"] })));

    const { tasksApi } = await import("../services/api");
    await expect(tasksApi.create({})).rejects.toMatchObject({ message: "Title is required", status: 400 });
  });

  it("survives non-JSON error pages", async () => {
    vi.stubGlobal("fetch", respond(500, "<html>Bad gateway</html>"));

    const { boardsApi } = await import("../services/api");
    await expect(boardsApi.list()).rejects.toMatchObject({ message: "Request failed (500)", status: 500 });
  });

  it("announces an expired session on 401", async () => {
    localStorage.setItem("token", "old");
    vi.stubGlobal("fetch", respond(401, JSON.stringify({ message: "Invalid token" })));

    const { boardsApi } = await import("../services/api");
    await expect(boardsApi.list()).rejects.toMatchObject({ status: 401 });
    expect(window.dispatchEvent).toHaveBeenCalled();
  });

  it("reports an unreachable server", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));

    const { boardsApi } = await import("../services/api");
    await expect(boardsApi.list()).rejects.toThrow(/Can't reach the server/);
  });
});
