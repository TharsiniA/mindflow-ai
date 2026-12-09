# MindFlow AI — System Architecture

## Architecture Overview

MindFlow AI follows a layered, client-server architecture with an independently deployed frontend, backend, managed relational database and external AI service.

```mermaid
flowchart TD
    U["User / Student"] -->|HTTPS| F

    subgraph Frontend["Frontend - Vercel"]
        F["React + TypeScript"]
        F --> UI["Tailwind CSS + shadcn/ui"]
        F --> RF["React Flow"]
    end

    F -->|REST API / JSON / JWT| C

    subgraph Backend["Backend - Render / Docker"]
        C["Spring Security and JWT"]
        C --> R["REST Controllers"]
        R --> S["Business Services"]
        S --> P["JPA Repositories"]
        S --> A["AI Generation Service"]
        A --> G["Groq Provider"]
    end

    P -->|JDBC / SSL| DB[("Neon PostgreSQL")]
    G -->|HTTPS| AI["Groq API - GPT-OSS 20B"]

    subgraph DevOps["Development and CI/CD"]
        GH["GitHub Repository"]
        GH --> CI["GitHub Actions"]
        CI --> T["JUnit / Playwright / Build"]
    end

    GH -.->|Deployment integration| Frontend
    GH -.->|Deployment integration| Backend
```

## Architecture Layers

| Layer | Responsibility |
|---|---|
| Presentation | Responsive interface and interactive learning tools |
| Security | JWT authentication and protected API access |
| Controller | REST endpoints and request handling |
| Service | Business logic, validation and AI orchestration |
| Persistence | Database access through Spring Data JPA |
| Database | Persistent storage using PostgreSQL |
| AI integration | Structured content generation through Groq |

## AI Generation Workflow

1. The user submits a learning topic.
2. The frontend sends an authenticated API request.
3. The backend validates the request and applies per-user rate limiting in production.
4. The AI service constructs a structured prompt tailored to the output type.
5. Groq generates structured JSON for mind maps and quizzes, and plain Markdown for study notes.
6. The backend validates the generated content, normalizes note formatting, and applies a deterministic balanced bi-directional tree layout (`AiGraphLayoutService`) for mind maps.
7. Valid learning resources are persisted in PostgreSQL.
8. The frontend renders interactive custom-styled React Flow graphs with auto-fit viewport behavior across desktop and mobile screens.

## Security and Reliability

- JWT-based authentication
- BCrypt password hashing
- Resource ownership validation
- Request validation and exception handling
- Environment-based secret management
- AI request rate limiting
- Optimistic locking for mind map updates
- Flyway database migrations
- Automated backend and frontend testing

## Deployment

- Frontend: Vercel
- Backend: Render with Docker
- Database: Neon PostgreSQL
- AI provider: Groq
- Source control: GitHub
- Continuous integration: GitHub Actions

The architecture separates presentation, business logic, persistence and external AI integration to improve maintainability and testability.