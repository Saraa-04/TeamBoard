import { API_URL, TOKEN_KEY } from "../config";

export class ApiError extends Error {
  constructor(message, status = 0, errors = []) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
  }
}

// One place for every HTTP call: auth header, JSON parsing, error shape
async function request(path, { method = "GET", body, auth = true, signal } = {}) {
  const headers = {};
  const token = localStorage.getItem(TOKEN_KEY);

  if (auth && token) headers.Authorization = `Bearer ${token}`;

  let payload;
  if (body instanceof FormData) {
    payload = body; // the browser sets the multipart boundary itself
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: payload,
      signal
    });
  } catch (err) {
    if (err.name === "AbortError") throw err;
    throw new ApiError(
      "Can't reach the server. Check your connection and try again."
    );
  }

  // The server should always answer with JSON, but a proxy or crash may not
  const text = await response.text();
  let data;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  if (!response.ok) {
    if (response.status === 401 && auth) {
      window.dispatchEvent(new CustomEvent("auth:expired"));
    }

    throw new ApiError(
      data?.errors?.[0] || data?.message || `Request failed (${response.status})`,
      response.status,
      data?.errors || []
    );
  }

  return data;
}

const query = (params = {}) => {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      search.set(key, value);
    }
  });
  const text = search.toString();
  return text ? `?${text}` : "";
};

export const authApi = {
  login: (credentials) =>
    request("/auth/login", { method: "POST", body: credentials, auth: false }),
  register: (details) =>
    request("/auth/register", { method: "POST", body: details, auth: false }),
  me: (signal) => request("/auth/me", { signal })
};

export const boardsApi = {
  list: () => request("/boards"),
  create: (name) => request("/boards", { method: "POST", body: { name } }),
  rename: (id, name) =>
    request(`/boards/${id}`, { method: "PATCH", body: { name } }),
  remove: (id) => request(`/boards/${id}`, { method: "DELETE" }),
  members: (id) => request(`/boards/${id}/members`),
  addMember: (id, member) =>
    request(`/boards/${id}/members`, { method: "POST", body: member }),
  changeRole: (id, userId, role) =>
    request(`/boards/${id}/members/${userId}`, {
      method: "PATCH",
      body: { role }
    }),
  removeMember: (id, userId) =>
    request(`/boards/${id}/members/${userId}`, { method: "DELETE" })
};

export const tasksApi = {
  list: (params, signal) => request(`/tasks${query(params)}`, { signal }),
  mine: (signal) => request("/tasks/mine", { signal }),
  create: (task) => request("/tasks", { method: "POST", body: task }),
  update: (id, changes) =>
    request(`/tasks/${id}`, { method: "PUT", body: changes }),
  remove: (id) => request(`/tasks/${id}`, { method: "DELETE" }),
  upload: (id, file) => {
    const form = new FormData();
    form.append("file", file);
    return request(`/tasks/${id}/attachments`, { method: "POST", body: form });
  },
  removeAttachment: (id, attachmentId) =>
    request(`/tasks/${id}/attachments/${attachmentId}`, { method: "DELETE" })
};

export const commentsApi = {
  list: (taskId, signal) => request(`/comments/${taskId}`, { signal }),
  add: (taskId, text) =>
    request(`/comments/${taskId}`, { method: "POST", body: { text } }),
  edit: (commentId, text) =>
    request(`/comments/edit/${commentId}`, { method: "PUT", body: { text } }),
  remove: (commentId) =>
    request(`/comments/delete/${commentId}`, { method: "DELETE" })
};
