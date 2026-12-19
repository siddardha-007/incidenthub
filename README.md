# IncidentHub — Incident Management Platform

IncidentHub is a full-stack MERN application that helps software teams report, track, prioritize, and resolve application incidents. It provides a dashboard to view incidents and understand their resolution progress.

I built this project for the **Frigga Cloud Software Developer Intern assessment**.

## Features

- Register and log in securely using JWT authentication.
- Create, view, edit, and delete services and incidents.
- Search, filter, sort, and paginate incidents.
- Manage incident status: Open, Investigating, Monitoring, and Resolved. Resolved incidents can also be reopened.
- Record root causes, resolution notes, and activity history.
- View dashboard statistics, charts, and recent incidents.
- Validate user input, handle errors, and restrict access to each user's own data.

## Screenshots

### Dashboard

![IncidentHub dashboard](docs/screenshots/overview.png)

### Incident Management

![IncidentHub incidents](docs/screenshots/incidents.png)

More screenshots: [Login](docs/screenshots/loginpage.png) · [Additional dashboard view](docs/screenshots/overview2.png) · [Services](docs/screenshots/services.png)

## Technologies Used

| Layer | Technologies |
| --- | --- |
| Frontend | React, Vite, Tailwind CSS, Axios, React Router, Recharts |
| Backend | Node.js, Express.js, Zod |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcryptjs |
| Testing | Vitest, Supertest, Postman, ESLint |
| AI tools | Code0 with GitHub Copilot CLI, Claude, ChatGPT |

## Application Architecture

```text
React → Axios → Express Routes → Middleware
      → Controllers → Services → Mongoose → MongoDB
```

The React frontend communicates with the Express backend through REST APIs. Middleware handles authentication and validation, controllers handle requests, services contain the business logic, and Mongoose manages database operations.

The database contains three main models: User, Service, and Incident. Each service belongs to a user, and each incident references a service and its reporting user.

## Setup and Installation

### 1. Install dependencies

Make sure Node.js (22 or later recommended), npm, and MongoDB are available. Clone this repository and run the following commands from the project root:

```bash
npm --prefix server install
npm --prefix client install
```

### 2. Configure environment variables

Create `server/.env`:

```env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/incidenthub
MONGODB_URI_TEST=mongodb://127.0.0.1:27017/incidenthub_test
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=1d
CLIENT_URL=http://localhost:5173
```

Use your own MongoDB Atlas connection strings if using Atlas. For local MongoDB, start the database first. Keep the development and test databases separate; the test database must be named `incidenthub_test`.

Generate a JWT secret:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Create `client/.env`:

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

Do not commit actual credentials or `.env` files.

### 3. Run the application

Open two terminals from the project root:

```bash
# Terminal 1
npm --prefix server run dev
```

```bash
# Terminal 2
npm --prefix client run dev
```

Open http://localhost:5173 in your browser.

Backend health check: http://localhost:5000/api/health

### 4. Load demo data (optional)

```bash
npm --prefix server run seed
```

The seed script creates a demo account with 5 services and 16 incidents. Use the login credentials printed in the terminal. Running it again replaces the demo user's incidents and services.

## API Overview

All endpoints use the `/api` prefix.

| Module | Endpoint |
| --- | --- |
| Health | GET /health |
| Authentication | POST /auth/register, POST /auth/login, GET /auth/me |
| Services | GET/POST /services, GET/PATCH/DELETE /services/:id |
| Incidents | GET/POST /incidents, GET/PATCH/DELETE /incidents/:id |
| Status updates | PATCH /incidents/:id/status |
| Dashboard | GET /dashboard/stats |

Protected endpoints require a Bearer JWT token.

## AI Development Experience — Code0

I used the **Code0 VS Code extension with GitHub Copilot CLI** to review and improve my application. I also used Claude and ChatGPT for development assistance and technical understanding.

I used Code0 for the following five activities:

| Activity | What I used Code0 for | Result |
| --- | --- | --- |
| Architecture review | Understand the frontend-to-backend request flow and responsibilities of each layer. | Reviewed the existing structure without unnecessary restructuring. |
| Database review | Review Mongoose models, references, validation, indexes, and data ownership. | Better understanding of database relationships and consistency. |
| Incident lifecycle | Check status transitions, root cause clearing, and concurrent edits. | Fixed root cause handling and prevented stale resolution notes. Added 3 regression tests. |
| Frontend debugging | Review React hooks, modal state, API integration, and lint errors. | Fixed all 8 reported ESLint violations. Lint and build passed. |
| Testing and reliability | Review test coverage, severity sorting, database cleanup safety, and JWT behavior. | Fixed severity rank updates, strengthened test database checks, and added 9 tests. The final automated suite reported 75 passing tests. |

I independently ran the initial backend test suite, which passed all 63 tests, and verified that the seeded MongoDB data appeared in the frontend. Code0 then helped implement and verify the later improvements. I can reproduce these checks with the commands in the Testing section.

Detailed prompts, findings, changes, verification steps, and evidence are available in [Code0 Development Experience](docs/code0-experience.md).

## Testing

Tests cover authentication, resource ownership, validation, service and incident operations, lifecycle rules, concurrent updates, dashboard statistics, and test database safety.

Run from the project root:

```bash
npm --prefix server test
npm --prefix client run lint
npm --prefix client run build
```

| Check | Result |
| --- | --- |
| Initial backend tests | 63 passed |
| After lifecycle fixes | 66 passed |
| Final automated tests | 75 passed across 6 test files |
| Frontend lint | Passed, zero violations |
| Production build | Passed |

The final results were reported by Code0 during its verification runs.

## Known Limitations

- Incident tracking is manual; live infrastructure monitoring is not included.
- Vite reports a non-blocking JavaScript bundle-size advisory.
- The test database guard cannot detect every possible alias of the same MongoDB deployment. Use a dedicated test database.

## Author

**B. V. S. Siddardha**
