.DEFAULT_GOAL := help

COMPOSE := docker compose
space := $(subst x, ,x)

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
	@$(info SAMAALON Docker development workflow)
	@$(info ---------------------------------------)
	@$(info Usage: make target)
	@$(info ---------------------------------------)
	@$(info Core targets:)
	@$(info $(space) dev              Start Postgres in Docker, apply migrations, and run Next.js on the host (http://localhost:3000))
	@$(info $(space) stop             Stop containers and keep all database data)
	@$(info $(space) restart          Restart the development environment and wait until healthy)
	@$(info $(space) logs             Follow application logs)
	@$(info $(space) status           Show container status)
	@$(info $(space) rebuild          Rebuild the app image and recreate containers)
	@$(info $(space) shell            Open a shell in the app container)
	@$(info $(space) clean            Stop containers and delete Docker volumes, including database data)
	@$(info $(space) help             Show this help)
	@$(info ---------------------------------------)
	@$(info Project scripts:)
	@$(info $(space) install          Build the development image and install dependencies)
	@$(info $(space) build            Run the production build inside Docker)
	@$(info $(space) start            Apply migrations, build, and run the production server in Docker; stop make dev first)
	@$(info $(space) lint             Run ESLint)
	@$(info $(space) format           Format files with Prettier)
	@$(info $(space) format-check     Check formatting with Prettier)
	@$(info $(space) test             Run tests with coverage)
	@$(info $(space) test-watch       Run Vitest in watch mode)
	@$(info $(space) test-ui          Run the Vitest UI on the host; requires @vitest/ui installed)
	@$(info $(space) db               Start only the local PostgreSQL service)
	@$(info $(space) db-generate      Regenerate the Prisma client; requires make dev)
	@$(info $(space) db-migrate       Create and apply a Prisma migration; requires make dev)
	@$(info $(space) db-studio        Open Prisma Studio at http://localhost:5555; requires make dev)
	@$(info $(space) db-seed          Run the manual development seed)
	@$(info $(space) db-seed-preview  Run the manual preview seed using PREVIEW_DATABASE_URL)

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
	$(COMPOSE) run --rm --service-ports app sh -c "npx prisma migrate deploy && npm run build && NODE_ENV=production npm run start"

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

test-ui:
	npm run test:ui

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
