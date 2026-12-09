# Production readiness — phase 1

Copy into mindflow-backend. Back up and compare pom.xml before replacing; this POM is based on the previously supplied integration module. No existing Java files are replaced.

Run from backend with Docker running:

```powershell
.\mvnw.cmd "-Dtest=AiRequestLimiterTest,BackendIntegrationTest,AiMindMapValidatorTest,StudyNoteServiceTest,ProgressServiceTest,QuizGenerationValidatorTest,QuizServiceTest" test
```

Add `AiRequestLimiterTest` to the explicit backend test list in `.github/workflows/ci.yml` at the repository root. Commit only the module files and that workflow change.

The `prod` profile is opt-in. Do not activate it on an empty database: schema validation requires a provisioned schema. DATABASE_URL must be a JDBC PostgreSQL URL. Supply DB_USERNAME, DB_PASSWORD, JWT_SECRET (valid base64), GROQ_API_KEY and CORS_ALLOWED_ORIGINS through the hosting environment. PORT and AI_REQUESTS_PER_MINUTE are optional. Existing `/api/health` remains public; actuator health remains authenticated by existing security configuration. Only health is exposed over HTTP. Do not expose management endpoints publicly without review.

The limiter shares five requests per minute per authenticated account across the four generation endpoints. Fixed windows permit bursts across boundaries; this is in-memory and single-instance only, resets on restart, counts failed requests too, and does not protect registration/login or enforce a global provider budget. A distributed limiter and abuse controls are future work. Unit tests cover limiter behavior, not HTTP wiring. Production-profile smoke tests are still required.

Flyway, indexes and Swagger are intentionally deferred until actual schema and compatible dependencies are verified. Do not use Hibernate update against production as a substitute for migrations. This module does not migrate or modify existing data.
