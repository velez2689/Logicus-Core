# Getting Started with Logicus Core ERP

## Welcome!

This guide will help you get started with the Logicus Core ERP project, whether you're a developer joining the team or setting up the project for the first time.

---

## Prerequisites

Before you begin, ensure you have the following installed:

### Required Software
- **Node.js** (v18 or higher) - [Download](https://nodejs.org/)
- **npm** or **yarn** - Package manager (comes with Node.js)
- **PostgreSQL** (v15 or higher) - [Download](https://www.postgresql.org/download/)
- **Redis** - For caching - [Download](https://redis.io/download)
- **Git** - Version control - [Download](https://git-scm.com/)

### Optional (but recommended)
- **Docker** - For containerized development - [Download](https://www.docker.com/)
- **VS Code** - Recommended IDE - [Download](https://code.visualstudio.com/)
- **Postman** or **Insomnia** - For API testing

---

## Project Setup

### 1. Clone the Repository

```bash
git clone <repository-url>
cd Logicus-Core
```

### 2. Install Dependencies

```bash
# Using npm
npm install

# Or using yarn
yarn install
```

### 3. Environment Configuration

Create environment configuration files:

```bash
# Copy the example environment file
cp config/development.env.example config/development.env
```

Edit `config/development.env` with your local settings:

```env
# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=logicus_core_dev
DB_USER=your_username
DB_PASSWORD=your_password

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# Application
NODE_ENV=development
PORT=3000
API_PREFIX=/api/v1

# JWT
JWT_SECRET=your_secret_key_change_in_production
JWT_EXPIRATION=24h

# Logging
LOG_LEVEL=debug
```

### 4. Database Setup

#### Option A: Using PostgreSQL Directly

```bash
# Create the database
createdb logicus_core_dev

# Run migrations
npm run db:migrate

# (Optional) Seed initial data
npm run db:seed
```

#### Option B: Using Docker

```bash
# Start PostgreSQL and Redis with Docker Compose
docker-compose up -d

# Run migrations
npm run db:migrate
```

### 5. Run the Application

```bash
# Development mode (with hot reload)
npm run dev

# The application will start on http://localhost:3000
```

### 6. Verify Installation

Open your browser and navigate to:
- **API Health Check:** http://localhost:3000/api/v1/health
- **API Documentation:** http://localhost:3000/api/docs (Swagger UI)

---

## Project Structure Overview

```
Logicus-Core/
├── src/                    # Source code
│   ├── modules/            # Feature modules (Finance, HR, CRM, etc.)
│   ├── core/               # Core system functionality
│   ├── api/                # API routes and controllers
│   └── database/           # Database schemas and migrations
│
├── tests/                  # Test files
├── docs/                   # Documentation
├── agents/                 # Agent deliverables and summaries
└── config/                 # Configuration files
```

---

## Development Workflow

### Understanding the Agent System

Logicus Core uses a **14-agent orchestration system**. Each agent has a specific role:

1. **Strategos** (Product Manager) - Defines vision and roadmap
2. **Conductor** (Project Manager) - Manages execution
3. **Linguist** (Business Analyst) - Writes requirements
4. **Architect** (Solution Architect) - Designs architecture
5. **Forge** (Backend Developer) - Builds backend
6. **Canvas** (Frontend Developer) - Builds frontend
7. **Keeper** (Database Architect) - Designs database
8. **Pipeline** (DevOps) - Manages infrastructure
9. **Aura** (UX Designer) - Designs user experience
10. **Sentinel** (QA Engineer) - Tests everything
11. **Medic** (Support Engineer) - Handles issues
12. **Nexus** (Implementation Consultant) - Deploys to clients
13. **Overseer** (Supervisor) - Validates all work
14. **Paladin** (Code Quality Manager) - Ensures code quality

### Working on a Task

1. Check the current sprint board for your assigned task
2. Review the functional requirements (created by **Linguist**)
3. Follow the technical standards (set by **Architect**)
4. Implement your changes
5. Write tests (verified by **Sentinel**)
6. Submit for code review (validated by **Paladin**)
7. Get approval from **Overseer** before merging

---

## Common Commands

### Development

```bash
# Start development server
npm run dev

# Build for production
npm run build

# Start production server
npm start
```

### Database

```bash
# Create a new migration
npm run db:migration:create --name=add_users_table

# Run migrations
npm run db:migrate

# Rollback last migration
npm run db:migrate:rollback

# Seed database
npm run db:seed
```

### Testing

```bash
# Run all tests
npm run test

# Run tests with coverage
npm run test:coverage

# Run specific test file
npm run test -- tests/unit/user.test.ts

# Run E2E tests
npm run test:e2e
```

### Code Quality

```bash
# Run linter
npm run lint

# Fix linting issues
npm run lint:fix

# Format code
npm run format

# Type checking
npm run type-check
```

---

## IDE Setup (VS Code Recommended)

### Recommended Extensions

Install these VS Code extensions for the best development experience:

- **ESLint** - Code linting
- **Prettier** - Code formatting
- **TypeScript** - TypeScript support
- **Jest** - Testing support
- **GitLens** - Git integration
- **Docker** - Docker support
- **REST Client** - API testing

### VS Code Settings

Create `.vscode/settings.json`:

```json
{
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": true
  },
  "typescript.preferences.importModuleSpecifier": "relative"
}
```

---

## Troubleshooting

### Database Connection Issues

```bash
# Check if PostgreSQL is running
pg_isready

# Check PostgreSQL logs
# On Windows: C:\Program Files\PostgreSQL\<version>\data\log
# On macOS: /usr/local/var/postgres/
# On Linux: /var/log/postgresql/
```

### Port Already in Use

```bash
# Find process using port 3000
# Windows
netstat -ano | findstr :3000

# macOS/Linux
lsof -i :3000

# Kill the process
# Windows
taskkill /PID <PID> /F

# macOS/Linux
kill -9 <PID>
```

### Node Modules Issues

```bash
# Clear node_modules and reinstall
rm -rf node_modules package-lock.json
npm install
```

---

## Next Steps

1. **Read the documentation** in the `docs/` folder
2. **Review the agent profiles** in `agents/profiles/`
3. **Check the current sprint** in `agents/deliverables/`
4. **Join the team stand-up** (check with **Conductor**)
5. **Pick up your first task** from the sprint backlog

---

## Getting Help

- **Documentation:** Check the `docs/` folder
- **Agent Profiles:** See `agents/profiles/` for role-specific information
- **Architecture:** Review `docs/architecture/` for system design
- **API Docs:** Visit http://localhost:3000/api/docs when running locally

---

## Contributing

This project follows the agent orchestration workflow. All contributions must:

1. Be assigned by the **Conductor**
2. Follow the technical standards set by **Architect**
3. Pass validation by **Overseer**
4. Pass code quality checks by **Paladin**
5. Pass all tests (verified by **Sentinel**)

See `CONTRIBUTING.md` for detailed contribution guidelines.

---

Welcome to the team! Let's build something great together.
