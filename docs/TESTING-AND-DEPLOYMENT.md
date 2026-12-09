# MindFlow AI — Testing and Deployment

## 1. Quality assurance strategy

MindFlow AI uses layered automated testing, covering backend business logic, API integration, frontend interactions, container startup and deployed application journeys.

| Layer | Tools | Coverage |
|---|---|---|
| Unit | JUnit, Mockito | AI validation, notes, quizzes, progress and rate limiting |
| Integration | Spring Boot, Testcontainers, PostgreSQL | Authentication, ownership, validation and persistence |
| Frontend | Playwright, ESLint, TypeScript | User journeys, routing, validation and interface regression |
| Container | Docker, PowerShell smoke checks | Health, security and database migrations |
| Production | Playwright | Deployed API and end-to-end learning journeys |

## 2. Recorded verification results

The following results reflect verified runs on `main` (local Docker/Testcontainers, GitHub Actions CI run `48332076523`, and live Render/Vercel production):

- **Backend suite (`mvnw test`):** 82 tests passed across 10 test classes (`AiRequestLimiterTest`, `BackendIntegrationTest`, `AiMindMapValidatorTest`, `AiGraphLayoutServiceTest`, `GroqProviderTest`, `StudyNoteContentNormalizerTest`, `StudyNoteServiceTest`, `ProgressServiceTest`, `QuizGenerationValidatorTest`, `QuizServiceTest`).
- **Frontend lint & build:** `eslint .` and `tsc -b && vite build` passed with zero errors.
- **Frontend Playwright E2E:** 58 Chromium E2E tests passed, covering authentication (including cold-start wait/cancel/retry), dashboard, mind map library, editor save/optimistic-lock conflict, responsive mind map rendering (`1440×900`, `1366×768`, `768×1024`, `390×844`, `360×800`), mobile fullscreen/auto-layout, node learning, study notes Markdown rendering, quizzes, progress, settings, and UI polish.
- **GitHub Actions CI (`48332076523`):** Both `backend` and `frontend` jobs completed with `success` on merge commit `d07f522`.
- **Live production (`test-production.ps1` + 3-topic verification):**
  - `PROD-001` (health, security, CORS), `PROD-002` (mobile validation & protected routes), and `PROD-003` (live learning journey + mobile canvas check) all passed (`1.4m`).
  - Three live AI-generated mind maps (`Photosynthesis`: 16 nodes / 15 edges; `Database Normalization`: 18 nodes / 17 edges; `Binary Search Trees`: 17 nodes / 16 edges) verified with root at `(0, 0)`, 0 overlapping nodes, 0 horizontal overflow, and 100% node visibility on both desktop (`1440×900`) and mobile (`390×844`), with interactive edit/save/reload persistence verified on `Photosynthesis` (and `Computer networking fundamentals` in `PROD-003`), standalone study note generation, quiz generation/scoring (`5/5 · 100%`), dashboard (`3` mind maps), and progress (`1` attempt).

### Production scenarios

| ID | Scenario | Reported status |
|---|---|---|
| PROD-001 | Backend health, CORS and security | Pass |
| PROD-002 | Mobile validation and protected routing | Pass |
| PROD-003 | Live learning journey: authentication, mind maps, graph editing, notes, quizzes and progress | Pass |

## 3. Regression commands

Run from `mindflow-backend` on Windows:

```powershell
.\mvnw.cmd test
```

Docker must be running for Testcontainers integration tests. Configure local environment variables before running tests that require them.

Run from `mindflow-frontend`:

```powershell
npm.cmd ci
npm.cmd run lint
npm.cmd run build
npx.cmd playwright install chromium
npx.cmd playwright test
```

Start the local backend and configure the frontend API URL when required by live tests.

### Production testing

From `mindflow-frontend`:

```powershell
powershell -ExecutionPolicy Bypass -File .\test-production.ps1
```

Target a single scenario:

```powershell
npx.cmd playwright test --config=playwright.production.config.ts --grep "PROD-003"
```

Open the production report:

```powershell
npx.cmd playwright show-report playwright-report/production
```

Production tests create disposable QA accounts and may consume AI quota. Avoid unnecessary repeated runs. Failure screenshots, videos and traces may contain user data; review them before sharing.

## 4. Defects resolved during deployment

| Issue | Resolution | Verification |
|---|---|---|
| Direct frontend routes failed on Vercel | Added SPA rewrite configuration | PROD-002 passed |
| Production AI requests failed | Updated Render Groq credential using the working local credential | Successful AI generation reported; original root cause not conclusively established |
| Saved mind map node could not be clicked in production automation | Improved editor viewport and node selection | PROD-003 passed after deployment |
| Temporary provider error diagnostics could expose raw error text | Removed temporary diagnostic block while retaining safe status and error-code logging | Compilation and subsequent CI/CD success reported |

## 5. Deployment architecture

```mermaid
flowchart LR
    U[Browser] --> F[Vercel frontend]
    F -->|HTTPS REST API| B[Render Docker backend]
    B -->|JDBC over SSL| D[(Neon PostgreSQL)]
    B -->|HTTPS| A[Groq AI API]
    G[GitHub repository] --> C[GitHub Actions CI]
    G -. deployment integration .-> F
    G -. deployment integration .-> B
```

- Frontend: https://mindflow-ai-fawn.vercel.app/
- Backend health: https://mindflow-ai-atda.onrender.com/api/health
- Repository: https://github.com/TharsiniA/mindflow-ai

## 6. Deployment configuration

### Frontend — Vercel

Root directory: `mindflow-frontend`. Build command: `npm run build`. Output directory: `dist`.

Set `VITE_API_BASE_URL=https://mindflow-ai-atda.onrender.com/api`.

The SPA rewrite in `vercel.json` routes frontend navigation to `index.html`.

### Backend — Render

Deploy the backend Docker image using the repository Dockerfile. Configure the following environment variables through the hosting dashboard, never in source control:

| Variable | Purpose |
|---|---|
| SPRING_PROFILES_ACTIVE | `prod` |
| DATABASE_URL | Neon PostgreSQL JDBC URL with SSL |
| DB_USERNAME | Database username |
| DB_PASSWORD | Database password |
| JWT_SECRET | Secure JWT signing secret |
| GROQ_API_KEY | AI provider credential |
| CORS_ALLOWED_ORIGINS | Deployed frontend origin |
| AI_REQUESTS_PER_MINUTE | Per-user AI limit, configured as 5 |

Render supplies the service port. The production profile uses Flyway migrations and Hibernate schema validation, with public Swagger documentation disabled.

### Database — Neon

Flyway V1 creates the application schema; V2 creates query indexes. Use a new database for initial migrations, and back up existing databases before future schema changes.

## 7. CI/CD and release verification

GitHub Actions runs backend tests and frontend lint, build and Playwright checks. Vercel and Render use repository deployment integrations. These integrations are not documented as requiring successful CI before deployment; do not assume a release gate exists.

Before declaring a release healthy, verify the latest CI run, Vercel Ready status, Render Live status, API health and the relevant production regression results. Review deployment logs for errors without exposing credentials.

## 8. Security and operational limitations

- JWT authentication, BCrypt password hashing and resource ownership checks protect application resources.
- Production secrets are environment variables; public API documentation is disabled.
- AI output validation and bounded retries reduce malformed content failures.
- Rate limiting is per application instance, not a distributed quota system.
- Free hosting can introduce cold-start delays; AI availability depends on provider quotas and service health.
- Passing automated scenarios does not establish exhaustive coverage, penetration-test certification or load-test capacity.

## 9. Evidence and maintenance

Retain relevant GitHub Actions run links and sanitized test reports for portfolio evidence. Do not commit credentials, temporary diagnostics, raw production traces or disposable test artifacts. Update this document when test coverage, hosting configuration or release procedures change.
