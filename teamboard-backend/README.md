# TeamBoard Backend

The backend API for **TeamBoard**, a collaborative Kanban task management application.

Built with **Node.js, Express 5, MongoDB, Mongoose, and Socket.IO**.

## Prerequisites

- Node.js 18 or later
- MongoDB connection (local or MongoDB Atlas)
- Cloudinary account for file attachments

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create your environment file:

   ```powershell
   Copy-Item .env.example .env
   ```

3. Configure the required environment variables in `.env`:

   - `MONGO_URI`
   - `JWT_SECRET`
   - `CLIENT_URL`
   - Cloudinary credentials

4. Start the development server:

   ```bash
   npm run dev
   ```

The API runs at `http://localhost:5000` by default.

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start development server with Nodemon |
| `npm start` | Start production server |
| `npm test` | Run Jest and Supertest tests |
| `npm run seed` | Seed demo data |

## Project Structure

```text
teamboard-backend/
├── config/          Database, CORS, and Cloudinary configuration
├── controllers/     Authentication, boards, tasks, and comments
├── middleware/      Authentication, validation, uploads, rate limiting, errors
├── models/          Mongoose models
├── routes/          API routes
├── scripts/         Database seed script
├── tests/           Unit and API tests
├── utils/           Permissions and realtime helpers
├── validators/      Joi validation schemas
├── app.js           Express application configuration
└── server.js        Server startup and Socket.IO
```

## Testing

Run the automated test suite:

```bash
npm test
```

The default test suite uses mocked models and does not require a running database.

For the optional database-backed integration tests, see the root project README.

## Documentation

See the [root README](../README.md) for the complete project overview, API documentation, permissions, and deployment instructions.
