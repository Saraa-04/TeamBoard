# TeamBoard

A full-stack, real-time collaborative Kanban task management application built with React, Node.js, Express, MongoDB, and Socket.IO.

TeamBoard helps teams organize projects, manage tasks, collaborate through comments, and share files, with role-based access control.

## Screenshots

### Sign In
![TeamBoard Sign In](doc/screenshots/01-sign-in.png)

### Board View
![TeamBoard Board](doc/screenshots/02-board.png)

### My Tasks
![My Tasks](doc/screenshots/03-my-tasks.png)

### Team Members and Roles
![Team Members](doc/screenshots/04-team.png)

### Task Dialog
![Task Dialog](doc/screenshots/05-task-dialog.png)

### Dark Mode
![TeamBoard Dark Mode](doc/screenshots/06-dark.png)

### Confirmation Dialog
![Confirmation Dialog](doc/screenshots/07-confirm.png)

### Mobile View
![TeamBoard Mobile View](doc/screenshots/08-phone.png)

## Features

### Project and Task Management
- Create, view, update, and delete boards.
- Organize work using Kanban columns.
- Create and manage tasks with priorities, tags, and statuses.
- Track tasks across Todo, In Progress, In Review, and Done.

### Real-Time Collaboration
- Live task updates using Socket.IO.
- Real-time comment updates.
- Shared boards for multiple team members.

### Team Management
- Invite members to boards.
- Assign Owner, Editor, and Viewer roles.
- Enforce permissions on protected backend operations.

### Comments and Attachments
- Add and manage task comments.
- Upload and delete task attachments.
- Cloudinary file storage.
- File type validation and a 5 MB upload limit.

### Authentication and Security
- JWT-based authentication.
- Password hashing with bcrypt.
- Input validation using Joi.
- Protected API routes.
- Rate limiting and security headers.
- Centralized error handling.

## Tech Stack

| Area | Technologies |
|---|---|
| Frontend | React 19, Vite |
| Backend | Node.js, Express 5 |
| Database | MongoDB, Mongoose |
| Real-time communication | Socket.IO |
| Authentication | JWT, bcrypt |
| Validation | Joi |
| File storage | Cloudinary, Multer |
| Backend testing | Jest, Supertest |
| Frontend testing | Vitest |
| Code quality | ESLint |

## Application Architecture

```text
                 TeamBoard
                     |
          +----------+----------+
          |                     |
       Frontend               Backend
      React + Vite         Node + Express
          |                     |
          |                REST API
          |                     |
          +------ HTTP ---------+
          |                     |
     Socket.IO Client      Socket.IO Server
                                |
                       +--------+--------+
                       |        |        |
                    MongoDB  Cloudinary  JWT
```

The frontend communicates with the backend through REST API requests and Socket.IO connections. MongoDB stores application data, while Cloudinary handles uploaded attachments.

## Role-Based Access Control

TeamBoard supports three board roles:

| Permission | Owner | Editor | Viewer |
|---|:---:|:---:|:---:|
| View board | Yes | Yes | Yes |
| Create tasks | Yes | Yes | No |
| Edit tasks | Yes | Yes | No |
| Delete tasks | Yes | Yes | No |
| Manage attachments | Yes | Yes | No |
| Invite members | Yes | No | No |
| Manage board | Yes | No | No |

Permissions are enforced by the backend, not just hidden in the frontend.

## Getting Started

### Prerequisites

- Node.js and npm
- MongoDB database (local or MongoDB Atlas)
- Cloudinary account for attachment storage

### 1. Clone the Repository

```bash
git clone https://github.com/Saraa-04/TeamBoard.git
cd TeamBoard
```

### 2. Set Up the Backend

```bash
cd teamboard-backend
npm install
Copy-Item .env.example .env
```

Configure the backend environment variables in `teamboard-backend/.env`.

| Variable | Description |
|---|---|
| PORT | Backend server port |
| NODE_ENV | Application environment |
| MONGO_URI | MongoDB connection string |
| JWT_SECRET | Secret used to sign JWTs |
| JWT_EXPIRES_IN | JWT expiration setting |
| CLIENT_URL | Allowed frontend origin |
| CLOUDINARY_API_KEY | Cloudinary API key |
| CLOUDINARY_API_SECRET | Cloudinary API secret |

Use the variable names and configuration required by your `.env.example` and Cloudinary setup. Never commit your actual `.env` file.

Start the backend:

```bash
npm run dev
```

The backend runs on the configured port, typically `5000`.

### 3. Set Up the Frontend

Open a second terminal:

```bash
cd teamboard-frontend
npm install
Copy-Item .env.example .env
```

Configure the frontend environment:

```env
VITE_API_URL=http://localhost:5000
```

Start the frontend:

```bash
npm run dev
```

Open the local URL displayed by Vite in your terminal.

## Demo Accounts

You can create sample users, a collaborative board, tasks, and comments using the backend seed script.

From the `teamboard-backend` directory, run:

```bash
npm run seed
```

The demo accounts are:

| User | Email | Role |
|---|---|---|
| Sara | `sara.test@example.com` | Owner |
| Alex | `alex.test@example.com` | Editor |
| Viewer Test | `viewer.test@example.com` | Viewer |

**Demo credentials:** Configure the accounts using the seed script and your own local database.

Log in with different accounts to explore role-based permissions and collaboration features.

> These credentials are for demonstration only. The seed script creates accounts when they do not already exist and does not reset passwords for existing accounts. Do not use these credentials in production.

**Sample board:** Website Redesign

Log in with different accounts to explore role-based permissions.


## API Overview

The backend exposes REST API routes for:

| Route | Purpose |
|---|---|
| `/api/auth` | User registration and login |
| `/api/boards` | Board creation and management |
| `/api/tasks` | Task management and attachments |
| `/api/comments` | Task comments |

Protected endpoints require a valid JWT access token.

## Testing

### Backend Tests

From `teamboard-backend`:

```bash
npm test
```

The backend test suite includes validation, permissions, error handling, and HTTP-level tests using Jest and Supertest.

The current backend test suite passes **108 tests across 5 test suites**.

An optional database-backed integration suite is also included. It requires a compatible MongoDB binary through `mongodb-memory-server`:

```bash
RUN_DB_TESTS=1 npm test
```

### Frontend Tests

From `teamboard-frontend`:

```bash
npm test
```

Run frontend tests in watch mode:

```bash
npm run test:watch
```

Run the production build:

```bash
npm run build
```

Run ESLint:

```bash
npm run lint
```

## Project Structure

```text
TeamBoard/
│
├── teamboard-frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── services/
│   │   └── ...
│   ├── public/
│   └── package.json
│
├── teamboard-backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── scripts/
│   ├── tests/
│   ├── utils/
│   ├── validators/
│   ├── app.js
│   ├── server.js
│   └── package.json
│
├── .gitignore
└── README.md
```

## Design Decisions

- **Separate frontend and backend:** Keeps UI, business logic, and data access organized.
- **Backend-enforced permissions:** Prevents unauthorized users from performing restricted operations.
- **Socket.IO:** Keeps collaborative boards synchronized without requiring manual refreshes.
- **Joi validation:** Validates incoming data before it reaches application logic.
- **Cloudinary:** Provides external storage for task attachments.
- **Automated tests:** Helps verify API behavior, validation, and authorization rules.

## Future Improvements

- Improve deployment and production monitoring.
- Add more advanced board filtering and search.
- Expand automated integration and end-to-end testing.
- Add activity history and notifications.
- Improve accessibility and mobile responsiveness.

## Repository

[GitHub: Saraa-04/TeamBoard](https://github.com/Saraa-04/TeamBoard)

---

Built as a full-stack portfolio project to explore real-world application architecture, authentication, authorization, real-time communication, file uploads, and automated testing.