
# MindFlow AI

MindFlow AI is an AI-powered study and mind mapping platform designed to help students organize knowledge, visualize concepts, generate study notes, and improve learning through interactive quizzes.

## Project Status

🚧 Currently under active development.

## Planned Features

- User registration and secure authentication
- AI-powered mind map generation
- Interactive and editable mind maps
- Save and manage mind maps
- AI-generated study notes
- Quiz generation and assessment
- Learning progress tracking

## Technology Stack

### Backend
- Java 21
- Spring Boot
- Spring Data JPA
- PostgreSQL
- Maven
- REST APIs

### Frontend (Planned)
- React
- TypeScript
- Tailwind CSS
- React Flow
- Axios

### Security (Planned)
- Spring Security
- JWT Authentication

### Testing and Deployment (Planned)
- JUnit
- Mockito
- Postman
- Docker

## Architecture

The project follows a modular monolithic architecture with a layered backend design.

Controller → Service → Repository → Database

## Development Progress

- [x] Spring Boot project initialization
- [x] PostgreSQL database configuration
- [x] Database connectivity
- [x] Health check REST API
- [x] Git repository initialization
- [ ] User authentication and authorization
- [ ] Mind map management
- [ ] AI integration
- [ ] Study notes and quizzes
- [ ] Frontend development
- [ ] Testing and deployment

## Getting Started

### Prerequisites

- Java 21
- PostgreSQL
- Git

### Run the Backend

Create a PostgreSQL database named `mindflow_db`.

Set the database password as an environment variable.

For Windows CMD:

```cmd
set "DB_PASSWORD=your_database_password"
cd mindflow-backend
mvnw.cmd spring-boot:run
```

### Health Check Endpoint

```http
GET http://localhost:8080/api/health
```

## Project Objective

This project demonstrates practical full-stack software engineering skills, including REST API development, database management, secure authentication, AI integration, software testing, and deployment.

## Author

Tharsini Arumuganathan

Individual Software Engineering Project
