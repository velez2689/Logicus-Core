# Logicus Core ERP - Development Makefile

.PHONY: help install up down logs clean test build migrate seed

# Default target
.DEFAULT_GOAL := help

# Colors for output
BLUE := \033[0;34m
GREEN := \033[0;32m
YELLOW := \033[0;33m
RED := \033[0;31m
NC := \033[0m # No Color

help: ## Show this help message
	@echo '$(BLUE)Logicus Core ERP - Available Commands$(NC)'
	@echo ''
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "  $(GREEN)%-20s$(NC) %s\n", $$1, $$2}'
	@echo ''

install: ## Install all dependencies (backend + frontend)
	@echo '$(BLUE)Installing dependencies...$(NC)'
	@npm install
	@echo '$(GREEN)✓ Dependencies installed$(NC)'

up: ## Start all services (docker-compose up)
	@echo '$(BLUE)Starting all services...$(NC)'
	@docker-compose up -d
	@echo '$(GREEN)✓ All services started$(NC)'
	@echo ''
	@echo '$(YELLOW)Services:$(NC)'
	@echo '  Backend API:       http://localhost:3000'
	@echo '  Frontend:          http://localhost:3001'
	@echo '  PostgreSQL:        localhost:5432'
	@echo '  Redis:             localhost:6379'
	@echo '  pgAdmin:           http://localhost:5050'
	@echo '  Redis Commander:   http://localhost:8081'

down: ## Stop all services
	@echo '$(BLUE)Stopping all services...$(NC)'
	@docker-compose down
	@echo '$(GREEN)✓ All services stopped$(NC)'

restart: down up ## Restart all services

logs: ## Show logs from all services
	@docker-compose logs -f

logs-backend: ## Show backend logs only
	@docker-compose logs -f backend

logs-frontend: ## Show frontend logs only
	@docker-compose logs -f frontend

logs-db: ## Show database logs only
	@docker-compose logs -f postgres

clean: ## Clean all data (volumes, containers, images)
	@echo '$(RED)WARNING: This will delete all data!$(NC)'
	@read -p "Are you sure? [y/N] " -n 1 -r; \
	echo; \
	if [[ $$REPLY =~ ^[Yy]$$ ]]; then \
		docker-compose down -v --rmi local; \
		rm -rf node_modules apps/*/node_modules apps/*/dist; \
		echo '$(GREEN)✓ Cleaned$(NC)'; \
	fi

db-reset: ## Reset database (drop and recreate)
	@echo '$(BLUE)Resetting database...$(NC)'
	@docker-compose exec postgres psql -U logicus -d postgres -c "DROP DATABASE IF EXISTS logicus_core_dev;"
	@docker-compose exec postgres psql -U logicus -d postgres -c "CREATE DATABASE logicus_core_dev;"
	@echo '$(GREEN)✓ Database reset$(NC)'

migrate: ## Run database migrations
	@echo '$(BLUE)Running migrations...$(NC)'
	@cd apps/backend && npx prisma migrate dev
	@echo '$(GREEN)✓ Migrations complete$(NC)'

migrate-deploy: ## Deploy migrations (production)
	@echo '$(BLUE)Deploying migrations...$(NC)'
	@cd apps/backend && npx prisma migrate deploy
	@echo '$(GREEN)✓ Migrations deployed$(NC)'

migrate-reset: ## Reset migrations (WARNING: deletes all data)
	@echo '$(RED)WARNING: This will delete all data!$(NC)'
	@read -p "Are you sure? [y/N] " -n 1 -r; \
	echo; \
	if [[ $$REPLY =~ ^[Yy]$$ ]]; then \
		cd apps/backend && npx prisma migrate reset; \
		echo '$(GREEN)✓ Migrations reset$(NC)'; \
	fi

seed: ## Seed database with initial data
	@echo '$(BLUE)Seeding database...$(NC)'
	@cd apps/backend && npm run seed
	@echo '$(GREEN)✓ Database seeded$(NC)'

prisma-studio: ## Open Prisma Studio (database GUI)
	@echo '$(BLUE)Opening Prisma Studio...$(NC)'
	@cd apps/backend && npx prisma studio

prisma-generate: ## Generate Prisma Client
	@echo '$(BLUE)Generating Prisma Client...$(NC)'
	@cd apps/backend && npx prisma generate
	@echo '$(GREEN)✓ Prisma Client generated$(NC)'

test: ## Run all tests
	@echo '$(BLUE)Running tests...$(NC)'
	@npm run test
	@echo '$(GREEN)✓ Tests complete$(NC)'

test-watch: ## Run tests in watch mode
	@npm run test:watch

test-coverage: ## Run tests with coverage
	@npm run test:coverage

lint: ## Run linter
	@echo '$(BLUE)Running linter...$(NC)'
	@npm run lint
	@echo '$(GREEN)✓ Linting complete$(NC)'

lint-fix: ## Fix linting issues
	@npm run lint:fix

format: ## Format code with Prettier
	@npm run format

build: ## Build for production
	@echo '$(BLUE)Building for production...$(NC)'
	@npm run build
	@echo '$(GREEN)✓ Build complete$(NC)'

dev: ## Start development servers (without Docker)
	@echo '$(BLUE)Starting development servers...$(NC)'
	@npm run dev

status: ## Show service status
	@docker-compose ps

shell-backend: ## Open shell in backend container
	@docker-compose exec backend sh

shell-db: ## Open PostgreSQL shell
	@docker-compose exec postgres psql -U logicus -d logicus_core_dev

shell-redis: ## Open Redis CLI
	@docker-compose exec redis redis-cli -a logicus_redis_password

init: install up migrate seed ## Initialize project (first time setup)
	@echo ''
	@echo '$(GREEN)✓ Project initialized!$(NC)'
	@echo ''
	@echo '$(YELLOW)Next steps:$(NC)'
	@echo '  1. Backend API:  http://localhost:3000/api/v1/health'
	@echo '  2. Frontend:     http://localhost:3001'
	@echo '  3. API Docs:     http://localhost:3000/api/docs'
	@echo '  4. pgAdmin:      http://localhost:5050'
	@echo ''

backup-db: ## Backup database
	@echo '$(BLUE)Creating database backup...$(NC)'
	@mkdir -p backups
	@docker-compose exec -T postgres pg_dump -U logicus logicus_core_dev > backups/backup_$$(date +%Y%m%d_%H%M%S).sql
	@echo '$(GREEN)✓ Backup created$(NC)'

restore-db: ## Restore database from backup (usage: make restore-db FILE=backup.sql)
	@echo '$(BLUE)Restoring database...$(NC)'
	@docker-compose exec -T postgres psql -U logicus -d logicus_core_dev < $(FILE)
	@echo '$(GREEN)✓ Database restored$(NC)'
