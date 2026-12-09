# MindFlow AI — Continuous integration

Copy `.github/workflows/ci.yml` into the repository root (not the backend folder). Commit the workflow and this guide. Ensure the current frontend package-lock.json, Playwright configuration and tests are committed.

The workflow runs on pushes and pull requests targeting main, and can be started manually in Actions. Backend tests use Testcontainers on the hosted Linux runner. Frontend tests use a separate disposable PostgreSQL service and a real local backend. AI endpoints are directed to a closed local port to prevent live provider calls; AI-dependent browser tests must mock their API responses. No production secrets are required. The JWT and database password are disposable CI-only values.

The backend job runs the six named test classes already used locally, not every possible Maven test. The frontend job runs lint, build and the Chromium suite. Reports are uploaded even on failure. Inspect GitHub Actions logs if a job fails. This is continuous integration only; automatic deployment is not configured.

First run: open the repository's Actions tab, select MindFlow CI, and inspect both jobs. GitHub-hosted runners supply Docker; your laptop does not need to remain on. Do not commit local .env files or production credentials.
