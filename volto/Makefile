### Defensive settings for make:
#     https://tech.davis-hansson.com/p/make/
SHELL:=bash
.ONESHELL:
.SHELLFLAGS:=-eu -o pipefail -c
.SILENT:
.DELETE_ON_ERROR:
MAKEFLAGS+=--warn-undefined-variables
MAKEFLAGS+=--no-builtin-rules

CURRENT_DIR:=$(shell dirname $(realpath $(lastword $(MAKEFILE_LIST))))

# Recipe snippets for reuse

# We like colors
# From: https://coderwall.com/p/izxssa/colored-makefile-for-golang-projects
RED=`tput setaf 1`
GREEN=`tput setaf 2`
RESET=`tput sgr0`
YELLOW=`tput setaf 3`

# Settings of the repository, from repository.toml
REPOPLONE ?= uvx --prerelease=allow repoplone
REPOSITORY_SETTINGS := $(shell cd $(CURRENT_DIR)/.. && $(REPOPLONE) settings dump)
# $(call setting,<jq filter>): one value of the settings
setting = $(shell echo '$(REPOSITORY_SETTINGS)' | jq -r '$(1)')
# This folder is the `volto` component
COMPONENT := .components[] | select(.name == "volto")

# The Volto add-on of the component
ADDON_NAME := $(call setting,.packages[] | select(.type == "node-volto" and (.components | index("volto"))) | .name)
IMAGE_TAG=latest
IMAGE_NAME=$(call setting,$(COMPONENT) | .image_name):$(IMAGE_TAG)

# Environment variables to be exported
export VOLTO_VERSION := $(call setting,$(COMPONENT) | .volto_version)
export PLONE_VERSION := $(call setting,.components[] | select(.name == "backend") | .base_package_version)

DOCKER_IMAGE=plone/server-dev:${PLONE_VERSION}


.PHONY: help
help: ## Show this help
	@echo -e "$$(grep -hE '^\S+:.*##' $(MAKEFILE_LIST) | sed -e 's/:.*##\s*/:/' -e 's/^\(.\+\):\(.*\)/\\x1b[36m\1\\x1b[m:\2/' | column -c2 -t -s :)"

.PHONY: debug-settings
debug-settings:  ## Debug settings
	@echo "VOLTO_VERSION: $(VOLTO_VERSION)"
	@echo "PLONE_VERSION: $(PLONE_VERSION)"
	@echo "ADDON_NAME: $(ADDON_NAME)"
	@echo "IMAGE_NAME: $(IMAGE_NAME)"

# Dev Helpers
.PHONY: clean
clean: ## Clean environment
	@echo "$(RED)==> Cleaning Volto core and node_modules$(RESET)"
	rm -rf core node_modules

.PHONY: install
install: ## Installs the add-on in a development environment
	pnpm dlx mrs-developer missdev --no-config --fetch-https
	pnpm i
	$(MAKE) build-deps

.PHONY: start
start: ## Starts Volto, allowing reloading of the add-on during development
	pnpm start

.PHONY: build
build: ## Build a production bundle for distribution of the project with the add-on
	pnpm build

core/packages/registry/dist: $(shell find core/packages/registry/src -type f)
	pnpm --filter @plone/registry build

core/packages/components/dist: $(shell find core/packages/components/src -type f)
	pnpm --filter @plone/components build

.PHONY: build-deps
build-deps: core/packages/registry/dist core/packages/components/dist ## Build dependencies

.PHONY: i18n
i18n: ## Sync i18n
	pnpm --filter @plone-collective/identity-core --filter $(ADDON_NAME) i18n

.PHONY: ci-i18n
ci-i18n: ## Check if i18n is not synced
	pnpm --filter @plone-collective/identity-core --filter $(ADDON_NAME) i18n && git diff -G'^[^\"POT]' --exit-code

.PHONY: format
format: ## Format codebase
	pnpm lint:fix
	pnpm prettier:fix
	pnpm stylelint:fix

.PHONY: lint
lint: ## Lint, or catch and remove problems, in code base
	pnpm lint
	pnpm typecheck
	pnpm prettier
	pnpm stylelint --allow-empty-input

.PHONY: test
test: ## Run unit tests
	pnpm test

.PHONY: ci-test
ci-test: ## Run unit tests in CI
	# Unit Tests need the i18n to be built
	VOLTOCONFIG=$(CURRENT_DIR)/volto.config.js pnpm --filter @plone/volto i18n
	CI=1 pnpm run test --passWithNoTests

.PHONY: backend-docker-start
backend-docker-start:	## Starts a Docker-based backend for development
	@echo "$(GREEN)==> Start Docker-based Plone Backend$(RESET)"
	docker run -it --rm --name=backend -p 8080:8080 -e SITE=Plone $(DOCKER_IMAGE)

## Storybook
.PHONY: storybook-start
storybook-start: ## Start Storybook server on port 6006
	@echo "$(GREEN)==> Start Storybook$(RESET)"
	pnpm run storybook

.PHONY: storybook-build
storybook-build: ## Build Storybook
	@echo "$(GREEN)==> Build Storybook$(RESET)"
	mkdir -p $(CURRENT_DIR)/.storybook-build
	pnpm run storybook-build -o $(CURRENT_DIR)/.storybook-build

## Acceptance
# Seamless mode, as a production site runs: no `RAZZLE_API_PATH`, so the
# browser calls the frontend's own origin and Volto's server proxies to the
# backend. A federated sign-in keeps its state in a cookie the backend sets,
# and a browser keeps no cookie from a cross-origin request made without
# credentials, which is how Volto calls its API. Pointing the browser at the
# backend directly would refuse every provider callback.
ACCEPTANCE_PROXY_TO := http://localhost:55001/plone

.PHONY: acceptance-frontend-dev-start
acceptance-frontend-dev-start: ## Start acceptance frontend in development mode
	RAZZLE_DEV_PROXY_API_PATH=$(ACCEPTANCE_PROXY_TO) RAZZLE_IDENTITY_SHOW_PLONE_LOGIN=true pnpm start

.PHONY: acceptance-frontend-prod-start
acceptance-frontend-prod-start: ## Start acceptance frontend in production mode
	pnpm build && RAZZLE_DEV_PROXY_API_PATH=$(ACCEPTANCE_PROXY_TO) RAZZLE_IDENTITY_SHOW_PLONE_LOGIN=true pnpm start:prod

.PHONY: acceptance-backend-start
acceptance-backend-start: ## Start the acceptance server of the backend app, on port 55001
	$(MAKE) -C $(CURRENT_DIR)/../backend acceptance-backend-start

.PHONY: acceptance-install
acceptance-install: ## Install the browser the acceptance tests run in
	pnpm exec playwright install chromium

.PHONY: acceptance-test
acceptance-test: ## Run the Playwright acceptance tests in interactive mode
	pnpm exec playwright test --config=$(CURRENT_DIR)/acceptance/playwright.config.ts --ui

.PHONY: ci-acceptance-test
ci-acceptance-test: ## Run the Playwright acceptance tests headless, for CI
	CI=1 pnpm exec playwright test --config=$(CURRENT_DIR)/acceptance/playwright.config.ts

.PHONY: build-image
build-image:  ## Build Docker Image, from the root of the repository
	@DOCKER_BUILDKIT=1 docker build .. -t $(IMAGE_NAME) -f Dockerfile --build-arg VOLTO_VERSION=$(VOLTO_VERSION)
