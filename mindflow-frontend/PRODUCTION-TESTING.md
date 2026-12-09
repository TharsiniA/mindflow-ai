# Production smoke and learning journey

Extract into mindflow-frontend. Run `powershell -ExecutionPolicy Bypass -File .\test-production.ps1` with existing Playwright dependencies and Chromium installed. No local servers needed.

Three tests cover health/security/CORS, mobile validation/routing, and a sequential live learning journey. The journey creates one new QA account and its own records, makes four AI generation requests, and deletes nothing. A failed journey step prevents subsequent steps from running. No API mocks or retries. Quiz answers are selected for submission testing, not accuracy assessment. Reports/traces can contain test credentials or tokens; do not commit or publicly share them. The suite does not independently prove AI factual accuracy, database indexes, or cross-user isolation. Node quiz generation is not covered. The suite has not been executed against production by its author.
