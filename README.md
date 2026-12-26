# TeamBoard

A full-stack, real-time Kanban board for small teams, built with React, Node.js, Express, MongoDB and Socket.IO.

TeamBoard helps teams organize projects, manage tasks, collaborate through comments and share files, with role-based access control enforced on the server.

**Live demo:** [teamboard-jade.vercel.app](https://teamboard-jade.vercel.app) &nbsp;|&nbsp; **Code:** [github.com/Saraa-04/TeamBoard](https://github.com/Saraa-04/TeamBoard)

> If the backend runs on a free hosting tier, the first request after a quiet period can take up to a minute while the server wakes up.

![TeamBoard board view](doc/screenshots/02-board.png)

<details>
<summary><strong>More screenshots</strong></summary>

<p>
  <img src="doc/screenshots/01-sign-in.png" width="49%" alt="Sign in page">
  <img src="doc/screenshots/05-task-dialog.png" width="49%" alt="Task dialog with comments and attachments">
</p>
<p>
  <img src="doc/screenshots/03-my-tasks.png" width="49%" alt="My Tasks page">
  <img src="doc/screenshots/04-team.png" width="49%" alt="Team members and roles">
</p>
<p>
  <img src="doc/screenshots/06-dark.png" width="49%" alt="Dark mode">
  <img src="doc/screenshots/07-confirm.png" width="49%" alt="Delete confirmation dialog">
</p>
<p>
  <img src="doc/screenshots/08-phone.png" width="25%" alt="Mobile layout">
</p>

</details>

## Features

### Boards and tasks
- Create, rename and delete boards.
- Kanban columns: Todo, In Progress, In Review and Done.
- Tasks with priorities, tags, assignees and due dates.
- Drag and drop between columns. The card moves instantly and is rolled back with a message if the server rejects the change.
- "My Tasks" page showing everything assigned to you across boards.

### Real-time collaboration
- Task, comment and attachment changes appear live for everyone on the board (Socket.IO).
- Invitations, role changes and removals reach the affected user immediately.

### Team management
- Invite members by email and assign Owner, Editor or Viewer roles.
- Owners can change roles and remove members. Members can leave a board.
- The interface hides actions a user is not allowed to perform, and the backend enforces the same rules.

### Comments and attachments
- Add, edit and delete task comments.
- Upload and delete attachments (images and PDFs, up to 5 MB) stored on Cloudinary. Files are checked by their content, not only their declared type.

### Interface
- Responsive layout, light and dark themes, toast notifications and confirmation dialogs.
- Accessible dialogs: focus is trapped, Escape closes the top dialog, and focus returns afterwards.

## Tech stack

| Area | Technologies |
|---|---|
| Frontend | React 19, Vite, socket.io-client, plain CSS with design tokens |
| Backend | Node.js, Express 5 |
| Database | MongoDB, Mongoose |
| Real-time communication | Socket.IO |
| Authentication | JWT, bcrypt |
| Validation | Joi |
| Security middleware | Helmet, express-rate-limit, CORS allow-list |
| File storage | Cloudinary, Multer |
| Backend testing | Jest, Supertest |
| Frontend testing | Vitest, React Testing Library |
| Code quality | ESLint |

## Architecture

```mermaid
flowchart LR
  UI["React + Vite client"] -- "REST /api (JWT)" --> API["Express API"]
  UI <-- "Socket.IO (JWT handshake)" --> WS["Socket.IO server"]
  API --> DB[("MongoDB")]
  API --> CDN[("Cloudinary")]
  API -- "emits events" --> WS
```

- Every socket joins a private `user:<id>` room (invites, removals, role changes) and the `board:<id>` room of the board it is viewing (task and comment events).
- Authorization lives in one place (`utils/permissions.js`), so controllers contain no copy-pasted role checks.
- The client is split into hooks (`useBoards`, `useTasks`, `useBoardMembers`, `useMyTasks`, `useRealtime`), pages and small UI components.

## Role-based access control

| Action | Owner | Editor | Viewer |
|---|:---:|:---:|:---:|
| View board, tasks and comments | Yes | Yes | Yes |
| Comment | Yes | Yes | Yes |
| Create, edit, move and delete tasks and attachments | Yes | Yes | No |
| Invite and remove members, change roles, rename board | Yes | No | No |
| Delete board | Yes | No | No |
| Leave board | No | Yes | Yes |

Permissions are enforced by the backend, not just hidden in the frontend.

## Getting started

### Prerequisites

- Node.js 20 or later and npm
- A MongoDB database (local or MongoDB Atlas)
- A free Cloudinary account (only needed for attachments)

### 1. Clone the repository

```bash
git clone https://github.com/Saraa-04/TeamBoard.git
cd TeamBoard
```

### 2. Set up the backend

```bash
cd teamboard-backend
npm install
cp .env.example .env          # PowerShell: Copy-Item .env.example .env
```

Edit `teamboard-backend/.env`:

| Variable | Description |
|---|---|
| `MONGO_URI` | MongoDB connection string (required) |
| `JWT_SECRET` | Secret used to sign JWTs (required). Use 32 or more random characters; in production the server refuses to start with a weaker one |
| `JWT_EXPIRES_IN` | Token lifetime, default `7d` |
| `CLIENT_URL` | Allowed frontend origin(s), comma-separated. Used for both REST and Socket.IO CORS |
| `PORT` | Server port, default `5000` |
| `NODE_ENV` | `development` or `production` |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |

Generate a strong secret with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Never commit your real `.env` file. Start the backend:

```bash
npm run dev
```

The API runs at `http://localhost:5000`.

### 3. Set up the frontend

Open a second terminal:

```bash
cd teamboard-frontend
npm install
cp .env.example .env          # PowerShell: Copy-Item .env.example .env
```

| Variable | Description |
|---|---|
| `VITE_API_URL` | Backend origin without `/api`, for example `http://localhost:5000` |
| `VITE_SHOW_DEMO` | Optional. `true` shows a "Try the demo account" button on the sign-in page |

```bash
npm run dev
```

Open the local URL that Vite prints, usually `http://localhost:5173`.

## Demo accounts

The seed script creates sample users, a shared board, tasks and comments:

```bash
cd teamboard-backend
npm run seed
```

| User | Email | Role |
|---|---|---|
| Sara | `sara.test@example.com` | Owner |
| Alex | `alex.test@example.com` | Editor |
| Viewer Test | `viewer.test@example.com` | Viewer |

The password is defined in `teamboard-backend/scripts/seed.js`. The sample board is **Website Redesign**. Sign in with different accounts to see how permissions change what you can do.

The seed script only creates accounts that do not exist yet and never resets passwords. It refuses to run against a non-local database unless you add `-- --yes` (`npm run seed -- --yes`). The demo password is public, so do not seed a real production database.

## API overview

All routes except `/api/health`, `/api/auth/register` and `/api/auth/login` need an `Authorization: Bearer <token>` header. Errors are always JSON: `{ "message": "...", "errors": ["..."] }`.

| Method | Path | Notes |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | Joi-validated and rate limited |
| GET | `/api/auth/me` | Current user |
| GET, POST | `/api/boards` | List (with your role) and create |
| PATCH, DELETE | `/api/boards/:id` | Rename, delete (owner) |
| GET, POST | `/api/boards/:id/members` | List and invite (owner) |
| PATCH, DELETE | `/api/boards/:id/members/:userId` | Change role (owner), remove or leave |
| GET | `/api/tasks?boardId=` | Tasks with a server-computed `commentCount` |
| GET | `/api/tasks/mine` | Tasks assigned to you across boards |
| POST, PUT, DELETE | `/api/tasks`, `/api/tasks/:id` | Editor or above |
| POST, DELETE | `/api/tasks/:id/attachments[/:attachmentId]` | Upload to Cloudinary, cleaned up on delete |
| GET, POST | `/api/comments/:taskId` | List and add comments |
| PUT, DELETE | `/api/comments/edit/:id`, `/api/comments/delete/:id` | Author (owners can delete any) |

## Security

- **Authentication:** bcrypt password hashing (12 rounds). JWTs are pinned to HS256 when signed and verified, so `alg: none` and other algorithms are rejected. Login does the same work for unknown emails and wrong passwords and returns one generic error.
- **Authorization:** every board, task and comment route resolves the caller's role on the server. Ownership is re-checked for comment edits and deletes and for attachment removal.
- **Input validation:** Joi schemas with unknown fields stripped, a 1 MB JSON body limit, ObjectId checks on socket payloads, and uploads limited by size, MIME type and file signature.
- **Transport and abuse:** Helmet security headers, CORS restricted to `CLIENT_URL`, and rate limits (stricter on login and registration).
- **Errors and configuration:** server errors never expose internals outside development. In production the server refuses to start without `MONGO_URI` and a strong `JWT_SECRET`.
- **Known trade-offs:** tokens last 7 days with no revocation and are stored in `localStorage`. Rate limiting is per IP rather than per account, and the socket token is checked only when the connection is made.

## Testing

### Backend

From `teamboard-backend`:

```bash
npm test
```

The suite covers validation, permissions, error handling, authentication and socket hardening, and HTTP-level route tests using Jest and Supertest. It currently passes **108 tests across 5 test suites**.

An optional database-backed integration suite runs against an in-memory MongoDB (`mongodb-memory-server` downloads a `mongod` binary on first use):

```bash
RUN_DB_TESTS=1 npm test
```

### Frontend

From `teamboard-frontend`:

```bash
npm test            # Vitest and React Testing Library
npm run test:watch  # watch mode
npm run lint        # ESLint
npm run build       # production build
```

A GitHub Actions workflow (`.github/workflows/ci.yml`) runs the backend tests and the frontend lint, tests and build on every push.

## Deployment

1. **Database:** create a free MongoDB Atlas cluster and copy its connection string into `MONGO_URI`.
2. **Backend:** deploy `teamboard-backend` to a Node host such as Render, Railway or Fly.io (build `npm install`, start `npm start`). Set the backend variables above, with `CLIENT_URL` set to your frontend URL and a strong `JWT_SECRET`.
3. **Frontend:** deploy `teamboard-frontend` to Vercel or Netlify (build `npm run build`, output `dist`). Set `VITE_API_URL` to the backend URL.
4. Check `/api/health` on the backend, then register an account and try the app.

## Project structure

```text
TeamBoard/
├── teamboard-frontend/
│   ├── src/
│   │   ├── components/     board, ui and layout components
│   │   ├── pages/          BoardView, MyTasks, TeamMembers
│   │   ├── hooks/          data and real-time hooks
│   │   ├── context/        auth and toast providers
│   │   ├── services/       API client
│   │   ├── styles/         design tokens and CSS
│   │   └── test/           Vitest and React Testing Library tests
│   └── package.json
│
├── teamboard-backend/
│   ├── config/             database, CORS, Cloudinary, environment checks
│   ├── controllers/
│   ├── middleware/         auth, validation, rate limits, errors, uploads
│   ├── models/
│   ├── routes/
│   ├── scripts/            seed script
│   ├── tests/
│   ├── utils/              permissions, tokens, realtime helpers
│   ├── validators/
│   ├── app.js              Express app (no listener, easy to test)
│   ├── server.js           HTTP and Socket.IO startup
│   ├── sockets.js          socket authentication and room handling
│   └── package.json
│
├── .github/workflows/      CI
├── doc/screenshots/
├── .gitignore
└── README.md
```

## Design decisions and trade-offs

- **Separate frontend and backend:** keeps UI, business logic and data access organized and lets each deploy on its own.
- **Backend-enforced permissions:** the UI hides actions for convenience, but the server is the source of truth.
- **Socket.IO rooms:** one private room per user and one per open board, so events only reach the people who should see them.
- **Joi validation:** invalid data is rejected before it reaches application logic.
- **JWT in `localStorage`:** simple and acceptable for a portfolio project, but readable by any XSS. A production system would use an httpOnly, SameSite cookie with CSRF protection, or short-lived access tokens with refresh rotation. The app limits the risk with Helmet, no `dangerouslySetInnerHTML`, and automatic sign-out on a 401.
- **Comments load on demand:** cards show a server-computed `commentCount`, and the full thread is fetched only when a task is opened.
- **Automated tests:** verify API behavior, validation and authorization rules so changes are safe.

## Roadmap

- Activity history and notifications
- Board search and filtering
- Refresh tokens with httpOnly cookies
- End-to-end tests with Playwright
- Production monitoring and error tracking

---

Built as a full-stack portfolio project to explore real-world application architecture, authentication, authorization, real-time communication, file uploads and automated testing.
