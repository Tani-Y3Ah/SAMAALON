.DEFAULT_GOAL := help

COMPOSE := docker compose

ifeq ($(OS),Windows_NT)
NULL_DEVICE := NUL
else
NULL_DEVICE := /dev/null
endif

ifeq ($(wildcard .env),)
check-env:
	@echo Missing .env file. Copy .env.example to .env and fill in the required values.
	@exit 1
else
check-env:
endif

.PHONY: help check-env check-docker install db dev stop restart logs status rebuild shell clean \
	build start lint format format-check test test-watch test-ui \
	db-generate db-migrate db-studio db-seed db-seed-preview

help:
	@echo SAMAALON Docker development workflow
	@echo ---------------------------------------
	@echo Usage: make target
	@echo ---------------------------------------
	@echo Core targets:
	@echo   dev              Start Postgres in Docker, apply migrations, and run Next.js on the host (http://localhost:3000)
	@echo   stop             Stop containers and keep all database data
	@echo   restart          Restart the development environment and wait until healthy
	@echo   logs             Follow application logs
	@echo   status           Show container status
	@echo   rebuild          Rebuild the app image and recreate containers
	@echo   shell            Open a shell in the app container
	@echo   clean            Stop containers and delete Docker volumes, including database data
	@echo   help             Show this help
	@echo ---------------------------------------
	@echo Project scripts:
	@echo   install          Build the development image and install dependencies
	@echo   build            Run the production build inside Docker
	@echo   start            Build and run the production server in Docker; stop make dev first
	@echo   lint             Run ESLint
	@echo   format           Format files with Prettier
	@echo   format-check     Check formatting with Prettier
	@echo   test             Run tests with coverage
	@echo   test-watch       Run Vitest in watch mode
	@echo   test-ui          Run the Vitest UI; requires make dev and @vitest/ui installed
	@echo   db               Start only the local PostgreSQL service
	@echo   db-generate      Regenerate the Prisma client; requires make dev
	@echo   db-migrate       Create and apply a Prisma migration; requires make dev
	@echo   db-studio        Open Prisma Studio at http://localhost:5555; requires make dev
	@echo   db-seed          Run the manual development seed
	@echo   db-seed-preview  Run the manual preview seed using PREVIEW_DATABASE_URL

check-docker:
	@docker compose version >$(NULL_DEVICE) 2>&1 || (echo Docker Compose is not available. Start Docker Desktop and try again. && exit 1)
	@docker info >$(NULL_DEVICE) 2>&1 || (echo Docker is not running. Start Docker Desktop and try again. && exit 1)

install: check-docker
	$(COMPOSE) build app

db: check-docker
	$(COMPOSE) up -d --wait db

dev: check-env check-docker
	-$(COMPOSE) stop app
	$(COMPOSE) up -d --wait db
	npx prisma generate
	npx prisma migrate deploy
	npm run dev

stop: check-docker
	$(COMPOSE) down --remove-orphans

restart: check-env check-docker
	$(COMPOSE) up -d --force-recreate --wait

logs: check-docker
	$(COMPOSE) logs -f app

status: check-docker
	$(COMPOSE) ps

rebuild: check-env check-docker
	$(COMPOSE) build app
	$(COMPOSE) up -d --force-recreate --wait

shell: check-docker
	$(COMPOSE) exec app sh

clean: check-docker
	@echo WARNING: This stops SAMAALON and deletes its Docker volumes, including the local PostgreSQL data volume.
	@echo Use make stop instead to keep your data.
	$(COMPOSE) down --volumes --remove-orphans

build: check-env check-docker
	$(COMPOSE) run --rm app npm run build

start: check-env check-docker
	$(COMPOSE) run --rm --service-ports app sh -c "npm run build && NODE_ENV=production npm run start"

lint: check-docker
	$(COMPOSE) run --rm --no-deps app npm run lint

format: check-docker
	$(COMPOSE) run --rm --no-deps app npm run format

format-check: check-docker
	$(COMPOSE) run --rm --no-deps app npm run format:check

test: check-docker
	$(COMPOSE) run --rm --no-deps app npm test

test-watch: check-docker
	$(COMPOSE) run --rm --no-deps app npm run test:watch

test-ui: check-docker
	$(COMPOSE) exec app npm run test:ui

db-generate: check-env check-docker
	npm run db:generate

db-migrate: check-env check-docker
	npm run db:migrate

db-studio: check-env check-docker
	npm run db:studio

db-seed: check-env check-docker
	npm run db:seed

db-seed-preview: check-env check-docker
	npm run db:seed:preview
