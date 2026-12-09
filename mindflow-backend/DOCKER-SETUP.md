# MindFlow AI — Docker deployment

Extract these six files into `mindflow-backend`, beside pom.xml.
Before running, add `.env.docker-local` to the backend .gitignore (do not replace existing rules).
Run `powershell -ExecutionPolicy Bypass -File .\test-docker.ps1` from the backend directory.
The script reads saved user JWT_SECRET and GROQ_API_KEY, creates an isolated database password, builds the backend and checks health, authentication, disabled Swagger and migration history.
The local API uses http://localhost:8081. The database is internal to Compose and uses a dedicated named volume. Existing local PostgreSQL is not used.
Stop with `docker compose down` (retains database volume). Do not use `down -v` unless intentionally deleting the Docker test database.
The frontend is not containerized by this module. AI generation and authenticated functional tests are not included in these smoke checks.
For cloud hosting, build the Dockerfile and supply DATABASE_URL (JDBC URL), DB_USERNAME, DB_PASSWORD, JWT_SECRET, GROQ_API_KEY and CORS_ALLOWED_ORIGINS through hosting secrets. Use a fresh PostgreSQL database. Do not use the local Compose database in production.
