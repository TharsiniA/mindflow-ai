# MindFlow AI

**An AI-powered study and mind mapping platform** that helps learners transform complex topics into interactive concept maps, structured study notes and practice quizzes, while tracking their learning progress.

![React](https://img.shields.io/badge/React-TypeScript-61DAFB) ![Spring Boot](https://img.shields.io/badge/Spring%20Boot-Java%2021-6DB33F) ![PostgreSQL](https://img.shields.io/badge/Database-PostgreSQL-4169E1) ![Docker](https://img.shields.io/badge/Backend-Docker-2496ED)

## Live demo

- **Application:** [mindflow-ai-fawn.vercel.app](https://mindflow-ai-fawn.vercel.app/)
- **Backend health:** [API health endpoint](https://mindflow-ai-atda.onrender.com/api/health)
- **CI:** [GitHub Actions](https://github.com/TharsiniA/mindflow-ai/actions)

Create an account to explore the learning workspace. The free-tier backend may take time to wake up after inactivity.

## Screenshots

### Interactive Mind Map Editor (Desktop & Mobile)

| Desktop (`1440×900`) | Mobile (`390×844`) |
| --- | --- |
| ![MindFlow AI Mind Map Desktop](docs/screenshots/mindmap-desktop.png) | ![MindFlow AI Mind Map Mobile](docs/screenshots/mindmap-mobile.png) |

### Learning Workspace

| Dashboard | AI Study Notes | Quiz Results |
| --- | --- | --- |
| ![Dashboard](docs/screenshots/dashboard.png) | ![Study Notes](docs/screenshots/study-notes.png) | ![Quiz Results](docs/screenshots/quiz-results.png) |

## Features

| Module | Capabilities |
| --- | --- |
| Authentication | Registration, login, JWT-based authentication and protected routes |
| Mind maps | AI-generated hierarchical concept graphs, AI concept exploration with explanations and selective branch expansion, non-destructive collapse/expand, deterministic balanced tree layout, custom category-colored nodes, interactive editing, auto-layout, responsive mobile fit-view/fullscreen and PNG export |
| Study notes | AI-generated plain Markdown notes from topics or saved mind map nodes; edit, search, copy and download notes |
| Quizzes | Topic- and mind-map-based multiple-choice quizzes, difficulty selection, unambiguous prompt guidelines, server-side scoring and attempt history |
| Progress | Learning statistics, quiz performance and recent activity |
| Workspace | Responsive navigation, dashboard, cold-start aware auth feedback and light/dark/system themes |

## Technology stack

| Layer | Technologies |
| --- | --- |
| Frontend | React, TypeScript, Vite, Tailwind CSS, shadcn/ui, React Flow, Axios, Recharts |
| Backend | Java 21, Spring Boot, Spring Security, Spring Data JPA, Maven |
| Database | PostgreSQL, Flyway |
| AI | Gemini Flash, optional Gemini Pro, Groq fallback, structured JSON generation and application-side validation |
| Testing | JUnit, Mockito, Testcontainers, Playwright, Postman |
| Delivery | GitHub Actions, Docker, Docker Compose, Vercel, Render, Neon |

## System architecture

```mermaid
flowchart LR
    U[User] --> F[React frontend / Vercel]
    F -->|HTTPS REST API / JWT| B[Spring Boot / Render]
    B -->|JPA / JDBC| D[(PostgreSQL / Neon)]
    B -->|Structured generation| A[AI router]
    A --> FLA[Gemini Flash]
    A --> PRO[Optional Gemini Pro]
    A --> GQ[Groq fallback]
    G[GitHub repository] --> C[GitHub Actions CI]
    G --> F
    G --> B
```

The frontend communicates with a REST API. The backend handles authentication, resource ownership, business logic, AI response validation and persistence. AI credentials remain on the server. Database migrations manage the production schema.

## Repository structure

```text
mindflow-ai/
├── .github/workflows/       # Continuous integration
├── mindflow-backend/        # Spring Boot REST API
│   ├── src/main/            # Application code and configuration
│   ├── src/test/            # Backend tests
│   ├── Dockerfile
│   └── docker-compose.yml
└── mindflow-frontend/       # React application
    ├── src/                 # Pages, components and services
    ├── tests/e2e/           # Frontend regression tests
    └── tests/production/    # Live production tests
```

## Local development

### Prerequisites

Java 21, Node.js 24, npm, PostgreSQL, Git and at least one Gemini or Groq API key. Docker is required for container-based integration tests and optional containerized backend development.

### 1. Clone the repository

```powershell
git clone https://github.com/TharsiniA/mindflow-ai.git
cd mindflow-ai
```

### 2. Configure and start the backend

Create a local PostgreSQL database named `mindflow_db`. The local configuration uses PostgreSQL on port 5432 with username `postgres`. Set the following environment variables in the PowerShell session, replacing placeholders with your own values:

```powershell
cd mindflow-backend
$env:DB_PASSWORD = "YOUR_LOCAL_DATABASE_PASSWORD"
$env:JWT_SECRET = "YOUR_BASE64_ENCODED_32_BYTE_OR_LONGER_SECRET"
$env:GROQ_API_KEY = "YOUR_GROQ_API_KEY" # optional fallback
# Optional: $env:GEMINI_API_KEY = "YOUR_GEMINI_API_KEY"
.\mvnw.cmd spring-boot:run
```

Backend: `http://localhost:8080`  
Health: `http://localhost:8080/api/health`  
Local API documentation: `http://localhost:8080/swagger-ui/index.html`

The local development configuration uses Hibernate schema updates. Production uses Flyway migrations and schema validation. Do not enable migrations on an existing unmanaged database without reviewing its schema and taking a backup.

### 3. Configure and start the frontend

Open a separate terminal at the repository root:

```powershell
cd mindflow-frontend
npm.cmd ci
```

Create `mindflow-frontend/.env` with:

```dotenv
VITE_API_BASE_URL=http://localhost:8080/api
```

```powershell
npm.cmd run dev
```

Open `http://localhost:5173`.

## API overview

| Area | Endpoints |
| --- | --- |
| Health | `GET /api/health` |
| Authentication | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` |
| Mind maps | `/api/mindmaps`, `/api/mindmaps/{id}/graph` |
| AI mind maps | `POST /api/ai/mindmaps/generate`, `POST /api/ai/mindmaps/{mapId}/nodes/{nodeId}/expand` (read-only preview) |
| Notes | `/api/notes`, `POST /api/notes/generate`, `POST /api/notes/generate/from-node` |
| Quizzes | `/api/quizzes`, `POST /api/quizzes/generate`, `POST /api/quizzes/{quizId}/submit` |
| Progress | `GET /api/progress/overview`, `GET /api/progress/quiz-performance`, `GET /api/progress/activity` |

Protected endpoints require `Authorization: Bearer <token>`. Swagger UI is disabled in production.

## Testing and quality assurance

The project includes backend unit and integration tests, frontend regression tests, Docker smoke checks and live production end-to-end scenarios.

From the backend directory (with Docker running for Testcontainers):

```powershell
.\mvnw.cmd test
```

From the frontend directory:

```powershell
npm.cmd run lint
npm.cmd run build
npx.cmd playwright install chromium
npx.cmd playwright test
```

Start the local backend before running frontend tests that require the live API.

Production verification, from the frontend directory:

```powershell
powershell -ExecutionPolicy Bypass -File .\test-production.ps1
```

Production tests cover health, CORS, protected routing, mobile validation and the live learning journey. They create test accounts and consume AI quota; run them deliberately. GitHub Actions provides automated CI checks. See the repository's testing documentation and workflow history for run-specific results.

## Deployment

| Component | Hosting |
| --- | --- |
| Frontend | Vercel (Vite build, SPA routing) |
| Backend | Render (Docker, production Spring profile) |
| Database | Neon PostgreSQL |
| AI provider | Gemini Flash / optional Pro / Groq fallback |

Backend production environment variables:

| Variable | Purpose |
| --- | --- |
| `SPRING_PROFILES_ACTIVE` | `prod` |
| `DATABASE_URL` | PostgreSQL JDBC connection URL |
| `DB_USERNAME` / `DB_PASSWORD` | Database credentials |
| `JWT_SECRET` | JWT signing secret |
| `GROQ_API_KEY` | Existing server-side AI credential (fallback or primary without Gemini) |
| `GEMINI_API_KEY` | Optional Google AI Studio API credential; never expose in frontend |
| `AI_PROVIDER` | `auto` (default), `gemini`, `groq` or explicitly enabled `gemini-pro` |
| `AI_FALLBACK_ENABLED` | `true` by default; falls back only to configured Flash/Groq |
| `GEMINI_FLASH_MODEL` | `gemini-3.8-flash` by default; override based on your API access |
| `GEMINI_PRO_ENABLED` | `false` by default; opt in only after confirming billing/quotas |
| `GEMINI_PRO_MODEL` | `gemini-3.1-pro-preview` by default; configurable |
| `CORS_ALLOWED_ORIGINS` | Allowed frontend origin |
| `AI_REQUESTS_PER_MINUTE` | Per-user AI request limit (configured as 5) |

Set `VITE_API_BASE_URL` on Vercel to the deployed backend API URL, including `/api`. Store credentials in hosting environment settings, never in Git.

## Security and reliability

- BCrypt password hashing, JWT authentication and resource ownership checks.
- Input validation, structured AI output validation and controlled retry handling.
- Optimistic graph versioning to prevent silent overwrites of concurrent edits.
- Per-user AI rate limiting, restricted CORS and sanitized production errors.
- Flyway schema migrations, health endpoints and automated regression checks.

## Current scope and limitations

- AI-generated learning content may contain inaccuracies and should be verified against authoritative study material.
- Free-tier Render hosting can introduce cold-start delays (30–60s after inactivity); the login and registration screens provide progressive cold-start status and cancellation/retry controls.
- AI availability and latency depend on configured provider quotas and service health. Pro API usage can incur charges; it is disabled by default. A Google AI subscription does not establish API quota for this deployment.
- The per-user AI rate limiter (`AiRequestLimiter`) is instance-local; a distributed store (e.g., Redis) would be needed for multi-instance deployments.

## Project purpose

MindFlow AI is an individual software engineering portfolio project demonstrating full-stack development, AI integration, relational database design, API security, automated testing and cloud deployment.
