# Contributing to Logicus Core ERP

Thank you for your interest in contributing to Logicus Core! This document outlines the development process, coding standards, and guidelines for contributing to this project.

---

## Table of Contents

1. [Development Process](#development-process)
2. [Agent Orchestration Workflow](#agent-orchestration-workflow)
3. [Coding Standards](#coding-standards)
4. [Commit Guidelines](#commit-guidelines)
5. [Testing Requirements](#testing-requirements)
6. [Pull Request Process](#pull-request-process)
7. [Code Review](#code-review)

---

## Development Process

Logicus Core follows an **agent-orchestrated development approach** using a 14-agent system. All contributions must follow this structured workflow.

### The Workflow Loop

1. **Task Assignment** - The **Conductor** (Project Manager) assigns tasks from the sprint backlog
2. **Implementation** - The assigned agent completes the work
3. **Validation** - The **Overseer** validates the output
4. **Code Review** - The **Paladin** (Code Quality Manager) reviews code quality
5. **Testing** - The **Sentinel** (QA Engineer) verifies functionality
6. **Deployment** - The **Pipeline** (DevOps) deploys approved changes

---

## Agent Orchestration Workflow

### Before You Start

1. **Check with Conductor** - Ensure the task is assigned to you
2. **Review Requirements** - Read the functional requirements created by **Linguist**
3. **Check Architecture** - Review technical standards from **Architect**
4. **Understand Dependencies** - Know which agents you depend on and who depends on you

### Agent Roles and Responsibilities

| Agent | Role | What They Do |
|-------|------|--------------|
| **Strategos** | Product Manager | Define vision and prioritize features |
| **Conductor** | Project Manager | Assign tasks and manage timeline |
| **Linguist** | Business Analyst | Write functional requirements |
| **Architect** | Solution Architect | Design system architecture |
| **Forge** | Backend Developer | Build backend APIs |
| **Canvas** | Frontend Developer | Build UI components |
| **Keeper** | Database Architect | Design database schema |
| **Pipeline** | DevOps Engineer | Manage CI/CD and infrastructure |
| **Aura** | UX Designer | Design user experience |
| **Sentinel** | QA Engineer | Test all functionality |
| **Medic** | Support Engineer | Handle production issues |
| **Nexus** | Implementation Consultant | Deploy to clients |
| **Overseer** | Supervisor | Validate all outputs |
| **Paladin** | Code Quality Manager | Enforce code standards |

---

## Coding Standards

### TypeScript Standards

```typescript
// ✅ Good: Use descriptive names and proper typing
interface UserProfile {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
}

async function getUserById(userId: string): Promise<UserProfile> {
  const user = await userRepository.findOne(userId);
  if (!user) {
    throw new NotFoundException(`User with ID ${userId} not found`);
  }
  return user;
}

// ❌ Bad: Vague names, missing types
async function get(id) {
  const u = await repo.find(id);
  return u;
}
```

### Naming Conventions

- **Files:** `kebab-case.ts` (e.g., `user-service.ts`)
- **Classes:** `PascalCase` (e.g., `UserService`)
- **Functions:** `camelCase` (e.g., `getUserById`)
- **Constants:** `UPPER_SNAKE_CASE` (e.g., `MAX_RETRIES`)
- **Interfaces:** `PascalCase` with descriptive names (e.g., `UserProfile`, not `IUser`)
- **Types:** `PascalCase` (e.g., `OrderStatus`)

### Code Organization

```typescript
// File structure for a module
src/modules/users/
├── controllers/
│   └── user.controller.ts      // HTTP controllers
├── services/
│   └── user.service.ts         // Business logic
├── repositories/
│   └── user.repository.ts      // Database access
├── dto/
│   ├── create-user.dto.ts      // Data Transfer Objects
│   └── update-user.dto.ts
├── entities/
│   └── user.entity.ts          // Database entities
├── interfaces/
│   └── user.interface.ts       // TypeScript interfaces
└── tests/
    ├── user.controller.spec.ts
    └── user.service.spec.ts
```

### Error Handling

```typescript
// ✅ Good: Proper error handling
try {
  const user = await this.userService.create(createUserDto);
  return {
    success: true,
    data: user,
  };
} catch (error) {
  this.logger.error('Failed to create user', error);
  throw new BadRequestException('Unable to create user');
}

// ❌ Bad: Swallowing errors
try {
  const user = await this.userService.create(createUserDto);
  return user;
} catch (error) {
  return null; // ❌ Don't hide errors!
}
```

### Documentation

All functions, classes, and modules must include JSDoc comments:

```typescript
/**
 * Creates a new user in the system
 *
 * @param createUserDto - The user data to create
 * @returns The created user profile
 * @throws BadRequestException if email already exists
 * @throws ValidationException if data is invalid
 *
 * @example
 * ```typescript
 * const user = await userService.createUser({
 *   email: 'john@example.com',
 *   firstName: 'John',
 *   lastName: 'Doe'
 * });
 * ```
 */
async createUser(createUserDto: CreateUserDto): Promise<UserProfile> {
  // Implementation
}
```

---

## Commit Guidelines

### Commit Message Format

We follow the [Conventional Commits](https://www.conventionalcommits.org/) specification:

```
<type>(<scope>): <subject>

<body>

<footer>
```

### Types

- `feat:` New feature
- `fix:` Bug fix
- `docs:` Documentation changes
- `style:` Code style changes (formatting, no logic change)
- `refactor:` Code refactoring (no feature or bug fix)
- `test:` Adding or updating tests
- `chore:` Build process, dependencies, tooling

### Examples

```bash
# Good commit messages
feat(users): add user registration endpoint
fix(auth): resolve JWT token expiration issue
docs(api): update API documentation for order module
refactor(database): optimize user query performance
test(orders): add unit tests for order service

# Bad commit messages
update stuff
fix bug
changes
WIP
```

### Commit Message Body (optional)

```
feat(finance): add invoice generation module

- Implemented invoice creation service
- Added PDF generation using pdfmake
- Created invoice templates for different types
- Added email delivery for invoices

Closes #123
```

---

## Testing Requirements

All code must include appropriate tests validated by **Sentinel** (QA Engineer).

### Test Coverage Requirements

- **Minimum Coverage:** 80% overall
- **Unit Tests:** Required for all services and utilities
- **Integration Tests:** Required for all API endpoints
- **E2E Tests:** Required for critical user flows

### Test Structure

```typescript
// user.service.spec.ts
describe('UserService', () => {
  let service: UserService;
  let repository: UserRepository;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [UserService, UserRepository],
    }).compile();

    service = module.get<UserService>(UserService);
    repository = module.get<UserRepository>(UserRepository);
  });

  describe('createUser', () => {
    it('should create a user successfully', async () => {
      const createUserDto = {
        email: 'test@example.com',
        firstName: 'Test',
        lastName: 'User',
      };

      const result = await service.createUser(createUserDto);

      expect(result).toBeDefined();
      expect(result.email).toBe(createUserDto.email);
    });

    it('should throw error if email already exists', async () => {
      const createUserDto = {
        email: 'existing@example.com',
        firstName: 'Test',
        lastName: 'User',
      };

      await expect(service.createUser(createUserDto)).rejects.toThrow(
        BadRequestException,
      );
    });
  });
});
```

### Running Tests

```bash
# Run all tests
npm run test

# Run tests with coverage
npm run test:coverage

# Run specific test file
npm run test -- user.service.spec.ts

# Run tests in watch mode
npm run test:watch
```

---

## Pull Request Process

### Before Creating a PR

1. ✅ Ensure your code passes all tests
2. ✅ Run linter and fix all issues
3. ✅ Update documentation if needed
4. ✅ Add/update tests for your changes
5. ✅ Ensure code coverage meets requirements (≥80%)
6. ✅ Rebase on latest `main` branch

### Creating a PR

1. Create a branch following the naming convention:
   ```bash
   # Feature branch
   git checkout -b feat/user-authentication

   # Bug fix branch
   git checkout -b fix/login-error

   # Refactor branch
   git checkout -b refactor/user-service
   ```

2. Push your branch and create a PR with this template:

```markdown
## Description
Brief description of what this PR does

## Type of Change
- [ ] New feature (feat)
- [ ] Bug fix (fix)
- [ ] Refactoring (refactor)
- [ ] Documentation (docs)
- [ ] Tests (test)

## Agent Involvement
- **Assigned by:** Conductor
- **Requirements by:** Linguist (link to FRD)
- **Architecture review:** Architect (if applicable)
- **Validated by:** Overseer

## Changes Made
- Change 1
- Change 2
- Change 3

## Testing
- [ ] Unit tests added/updated
- [ ] Integration tests added/updated
- [ ] E2E tests added/updated (if applicable)
- [ ] All tests passing
- [ ] Code coverage ≥ 80%

## Checklist
- [ ] Code follows style guidelines
- [ ] Self-review completed
- [ ] Documentation updated
- [ ] No new warnings or errors
- [ ] Backward compatible (or breaking changes documented)

## Related Issues
Closes #123
```

---

## Code Review

All code must pass validation by **Paladin** (Code Quality Manager) before merging.

### Review Criteria

**Paladin** will check for:

1. **Code Quality**
   - Follows TypeScript best practices
   - Proper error handling
   - No code smells or anti-patterns
   - DRY principle (Don't Repeat Yourself)

2. **Security**
   - No SQL injection vulnerabilities
   - No XSS vulnerabilities
   - Proper authentication/authorization
   - Sensitive data encrypted

3. **Performance**
   - No N+1 query problems
   - Proper indexing on database queries
   - Efficient algorithms
   - No memory leaks

4. **Testing**
   - Adequate test coverage (≥80%)
   - Tests are meaningful (not just for coverage)
   - Edge cases covered

5. **Documentation**
   - JSDoc comments for public APIs
   - README updated if needed
   - API documentation updated

### Addressing Review Comments

- Respond to all comments
- Make requested changes
- Push updates to the same branch
- Request re-review when ready

---

## Quality Gates

All code must pass through these gates before merging:

1. **Linting:** ESLint with zero errors
2. **Type Checking:** TypeScript compilation with zero errors
3. **Tests:** All tests passing with ≥80% coverage
4. **Security Scan:** No critical/high vulnerabilities
5. **Code Review:** Approved by **Paladin**
6. **Overseer Validation:** Final approval from **Overseer**

---

## Getting Help

- **Task Assignment:** Contact **Conductor** (Project Manager)
- **Requirements Questions:** Contact **Linguist** (Business Analyst)
- **Architecture Questions:** Contact **Architect** (Solution Architect)
- **Testing Questions:** Contact **Sentinel** (QA Engineer)
- **Code Quality:** Contact **Paladin** (Code Quality Manager)
- **General Oversight:** Contact **Overseer** (Supervisor Agent)

---

## Additional Resources

- [Getting Started Guide](docs/GETTING_STARTED.md)
- [Agent Orchestration](docs/AGENT_ORCHESTRATION.md)
- [Architecture Documentation](docs/architecture/)
- [API Documentation](http://localhost:3000/api/docs)

---

Thank you for contributing to Logicus Core! Together, we're building a world-class ERP system.
