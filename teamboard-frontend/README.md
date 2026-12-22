# TeamBoard Frontend

The React web client for **TeamBoard**, a collaborative Kanban task management application.

Built with **React 19, Vite, and Socket.IO Client**.

## Prerequisites

- Node.js 18 or later
- TeamBoard backend running locally or deployed

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create your environment file:

   ```powershell
   Copy-Item .env.example .env
   ```

3. Configure the API URL in `.env`:

   ```env
   VITE_API_URL=http://localhost:5000
   ```

4. Start the development server:

   ```bash
   npm run dev
   ```

The frontend runs at `http://localhost:5173` by default.

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the Vite development server |
| `npm run build` | Create the production build in `dist/` |
| `npm run preview` | Preview the production build |
| `npm run lint` | Run ESLint |
| `npm test` | Run Vitest tests |
| `npm run test:watch` | Run Vitest in watch mode |

## Project Structure

```text
teamboard-frontend/
└── src/
    ├── components/    Reusable UI and board components
    ├── pages/         Main application pages
    ├── hooks/         Custom React hooks
    ├── context/       Authentication and toast providers
    ├── services/      API communication
    ├── styles/        Application styles and design tokens
    └── utils/         Helper functions and utilities
```

## Testing

Run unit tests:

```bash
npm test
```

Run lint checks:

```bash
npm run lint
```

Create a production build:

```bash
npm run build
```

## Documentation

See the [root README](../README.md) for the complete project overview, features,