# Backend integration testing module

Extract into mindflow-backend (back up pom.xml first). Requires Java 21, Maven wrapper, Docker running. Uses a disposable PostgreSQL 17 container and a random HTTP port. No live AI requests from the new tests.

Run in PowerShell:

```powershell
.\mvnw.cmd "-Dtest=BackendIntegrationTest,AiMindMapValidatorTest,StudyNoteServiceTest,ProgressServiceTest,QuizGenerationValidatorTest,QuizServiceTest" test
```

The original contextLoads test is intentionally excluded from this command because it uses the normal datasource configuration. Existing tests are not overwritten. Reports: target/surefire-reports.

This module was source-reviewed and ZIP-verified, not compiled or executed here (Maven and Docker unavailable). Full graph conflict, quiz scoring and AI mind-map integration coverage remain follow-up work.
