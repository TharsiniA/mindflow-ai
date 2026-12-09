# MindFlow AI — API documentation and database migrations

## Install
Copy this archive into the backend directory after confirming a clean Git working tree. Run `powershell -ExecutionPolicy Bypass -File .\configure-local-flyway.ps1` BEFORE starting Maven or the application. The script preserves existing application.properties settings and disables Flyway for the existing local database. Do not commit credentials. Review git diff, especially SecurityConfig and the POM.

## Verify
Run the existing CI test list locally with Docker running. BackendIntegrationTest now uses Flyway on a disposable PostgreSQL 17 container and Hibernate validate instead of create-drop. It also checks migration history and OpenAPI JSON. CI requires no test-list change. The existing frontend CI database remains Hibernate-managed with Flyway disabled.

## API docs
Local Swagger UI: http://localhost:8080/swagger-ui/index.html. JSON: /v3/api-docs. Authorize with the JWT from login. The global OpenAPI security declaration also appears on public operations; actual public access is unchanged. Swagger is disabled under prod. Actuator health is public; only health is exposed in prod and details are hidden.

## Database safety
V1 creates ten tables on a fresh database; V2 creates indexes based on repository access patterns. Production uses Flyway and Hibernate validate. Do not point prod at the existing local database. Automatic baselining is deliberately disabled. Existing database adoption requires a backup and schema comparison before an explicit baseline. No destructive migration is included. Index speedups have not been benchmarked. Local database is not migrated by this module.

## Verification limits
Archive and source mapping checked; Maven compilation, Springdoc compatibility and PostgreSQL execution must be verified by the local/CI tests. Do not deploy until those pass.
