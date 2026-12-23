### Defensive settings for make:
#     https://tech.davis-hansson.com/p/make/
SHELL:=bash
.ONESHELL:
.SHELLFLAGS:=-eu -o pipefail -O inherit_errexit -c
.SILENT:
.DELETE_ON_ERROR:
MAKEFLAGS+=--warn-undefined-variables
MAKEFLAGS+=--no-builtin-rules

CURRENT_DIR:=$(shell dirname $(realpath $(lastword $(MAKEFILE_LIST))))
GIT_FOLDER=$(CURRENT_DIR)/.git

# Settings of the repository, from repository.toml
REPOPLONE ?= uvx --prerelease=allow repoplone
REPOSITORY_SETTINGS := $(shell $(REPOPLONE) settings dump)
# $(call setting,<jq filter>): one value of the settings
setting = $(shell echo '$(REPOSITORY_SETTINGS)' | jq -r '$(1)')
# $(call component,<component name>,<key>): one value of a component
component = $(call setting,.components[] | select(.name == "$(1)") | .$(2))

PROJECT_NAME := $(call setting,.name)
STACK_NAME=${PROJECT_NAME}

IMAGE_NAME_PREFIX := $(call setting,.container_images_prefix)
IMAGE_NAME_SEPARATOR := -
IMAGE_NAME_PREFIX_WITH_SEPARATOR := $(IMAGE_NAME_PREFIX)$(IMAGE_NAME_SEPARATOR)
VOLTO_IMAGE_NAME := $(call component,volto,image_name)
BACKEND_IMAGE_NAME := $(call component,backend,image_name)

# Environment variables to be exported
export VOLTO_VERSION := $(call component,volto,volto_version)
export PLONE_VERSION := $(call component,backend,base_package_version)

# We like colors
# From: https://coderwall.com/p/izxssa/colored-makefile-for-golang-projects
RED=`tput setaf 1`
GREEN=`tput setaf 2`
RESET=`tput sgr0`
YELLOW=`tput setaf 3`

.PHONY: all
all: install

# Add the following 'help' target to your Makefile
# And add help text after each target name starting with '\#\#'
.PHONY: help
help: ## This help message
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-30s\033[0m %s\n", $$1, $$2}'


.PHONY: debug-settings
debug-settings:  ## Debug settings
	@echo "Debug settings"
	@echo "PROJECT_NAME: $(PROJECT_NAME)"
	@echo "VOLTO_VERSION: $(VOLTO_VERSION)"
	@echo "PLONE_VERSION: $(PLONE_VERSION)"
	@echo "IMAGE_NAME_PREFIX: $(IMAGE_NAME_PREFIX)"
	@echo "IMAGE_NAME_PREFIX_WITH_SEPARATOR: $(IMAGE_NAME_PREFIX_WITH_SEPARATOR)"
	@echo "VOLTO_IMAGE_NAME: $(VOLTO_IMAGE_NAME)"
	@echo "BACKEND_IMAGE_NAME: $(BACKEND_IMAGE_NAME)"

###########################################
# Docs
###########################################
.PHONY: docs-install
docs-install:  ## Install the documentation's requirements, in the backend's virtual environment at the root
	@echo "$(GREEN)==> Install documentation requirements$(RESET)"
	$(MAKE) -C "./docs/" install

.PHONY: docs-build
docs-build:  ## Build the documentation, warnings as errors
	$(MAKE) -C "./docs/" html SPHINXOPTS="-W"

.PHONY: docs-clean
docs-clean:  ## Remove the documentation build
	$(MAKE) -C "./docs/" clean

###########################################
# Volto frontend (port 3000)
###########################################
.PHONY: volto-install
volto-install:  ## Install the Volto frontend
	$(MAKE) -C "./volto/" install

.PHONY: volto-build
volto-build:  ## Build the Volto frontend
	$(MAKE) -C "./volto/" build

.PHONY: volto-start
volto-start:  ## Start the Volto frontend on port 3000
	$(MAKE) -C "./volto/" start

.PHONY: volto-test
volto-test:  ## Test the Volto add-on
	@echo "Test Volto"
	$(MAKE) -C "./volto/" ci-test

###########################################
# Aurora
###########################################
.PHONY: aurora-install
aurora-install:  ## Install the Aurora harness (aurora/)
	$(MAKE) -C "./aurora/" install

.PHONY: aurora-start
aurora-start:  ## Start Aurora with the add-on on http://localhost:3000
	$(MAKE) -C "./aurora/" start

.PHONY: aurora-build
aurora-build:  ## Build Aurora with the add-on
	$(MAKE) -C "./aurora/" build

.PHONY: aurora-lint
aurora-lint:  ## Lint and typecheck the Aurora add-on
	$(MAKE) -C "./aurora/" lint

.PHONY: aurora-test
aurora-test:  ## Test the Aurora add-on
	$(MAKE) -C "./aurora/" ci-test

###########################################
# Backend: pas.plugins.identity
###########################################
.PHONY: backend-install
backend-install:  ## Create the virtual environment at the root and install Plone with pas.plugins.identity
	$(MAKE) -C "./backend/" install
	$(MAKE) backend-create-site

.PHONY: backend-build
backend-build:  ## Build Backend
	$(MAKE) -C "./backend/" install

.PHONY: backend-create-site
backend-create-site: ## Create a Plone site with default content
	$(MAKE) -C "./backend/" create-site

.PHONY: backend-update-example-content
backend-update-example-content: ## Export example content inside the add-on
	$(MAKE) -C "./backend/" update-example-content

.PHONY: backend-start
backend-start: ## Start Plone Backend
	$(MAKE) -C "./backend/" start

.PHONY: backend-test
backend-test:  ## Test backend codebase
	@echo "Test backend"
	$(MAKE) -C "./backend/" test

###########################################
# Environment
###########################################
.PHONY: install
install:  ## Install
	@echo "Install Backend & Frontend"
	$(MAKE) backend-install
	$(MAKE) volto-install

.PHONY: clean
clean:  ## Clean installation
	@echo "Clean installation"
	$(MAKE) -C "./backend/" clean
	$(MAKE) -C "./volto/" clean

###########################################
# QA
###########################################
.PHONY: format
format:  ## Format codebase
	@echo "Format the codebase"
	$(MAKE) -C "./backend/" format
	$(MAKE) -C "./volto/" format

.PHONY: lint
lint:  ## Lint codebase
	@echo "Lint the codebase"
	$(MAKE) -C "./backend/" lint
	$(MAKE) -C "./volto/" lint

.PHONY: check
check:  format lint ## Lint and Format codebase

###########################################
# i18n
###########################################
.PHONY: i18n
i18n:  ## Update locales
	@echo "Update locales"
	$(MAKE) -C "./backend/" i18n
	$(MAKE) -C "./volto/" i18n

###########################################
# Testing
###########################################
.PHONY: test
test:  backend-test volto-test ## Test codebase

###########################################
# Container images
###########################################
.PHONY: build-images
build-images:  ## Build container images
	@echo "Build"
	$(MAKE) -C "./backend/" build-image
	$(MAKE) -C "./volto/" build-image

###########################################
# Local Stack
###########################################
.PHONY: stack-create-site
stack-create-site:  ## Local Stack: Create a new site
	@echo "Create a new site in the local Docker stack"
	@echo "(Stack must not be running already.)"
	@docker compose -f docker-compose.yml run --build backend ./docker-entrypoint.sh create-site

.PHONY: stack-start
stack-start:  ## Local Stack: Start Services
	@echo "Start local Docker stack"
	@docker compose -f docker-compose.yml up -d --build
	@echo "Now visit: http://$(PROJECT_NAME).localhost"

.PHONY: stack-status
stack-status:  ## Local Stack: Check Status
	@echo "Check the status of the local Docker stack"
	@docker compose -f docker-compose.yml ps

.PHONY: stack-stop
stack-stop:  ##  Local Stack: Stop Services
	@echo "Stop local Docker stack"
	@docker compose -f docker-compose.yml stop

.PHONY: stack-rm
stack-rm:  ## Local Stack: Remove Services and Volumes
	@echo "Remove local Docker stack"
	@docker compose -f docker-compose.yml down
	@echo "Remove local volume data"
	@docker volume rm $(PROJECT_NAME)_vol-site-data

###########################################
# Demo Stack: the manual federation scenario
###########################################
# Two full Plone sites in a browser: id.localhost is an OpenID provider and
# plone.localhost signs users in against it. Distinct from `stack-*`, which is
# the one-site development stack, and from the hermetic federation stack in
# packages/pas-plugins-identity/tests/federation, which is headless and runs
# in CI.
DEMO_COMPOSE_FILE=docker-compose.demo.yml

# Both demo hosts live under this. `localhost` needs no DNS and no hosts
# file, which is why it is the default; override it when a provider refuses
# to register a redirect URI on a `.localhost` host, as Google does.
DEMO_STACK_DOMAIN ?= localhost
export DEMO_STACK_DOMAIN

.PHONY: demo-stack-start
demo-stack-start:  ## Demo Stack: Start the two-site federation scenario
	@echo "Start the federation demo stack"
	@docker compose -f $(DEMO_COMPOSE_FILE) up -d --build
	@echo ""
	@echo "  Relying party:     http://plone.$(DEMO_STACK_DOMAIN)"
	@echo "  Identity provider: http://id.$(DEMO_STACK_DOMAIN)"
	@echo ""
	@echo "  Sign in at plone.localhost as dana / dana-demo-password."
	@echo "  She exists only on id.localhost."

.PHONY: demo-stack-status
demo-stack-status:  ## Demo Stack: Check Status
	@docker compose -f $(DEMO_COMPOSE_FILE) ps

.PHONY: demo-stack-logs
demo-stack-logs:  ## Demo Stack: Follow the backends' logs
	@docker compose -f $(DEMO_COMPOSE_FILE) logs -f idp-backend rp-backend

.PHONY: demo-stack-stop
demo-stack-stop:  ## Demo Stack: Stop Services
	@docker compose -f $(DEMO_COMPOSE_FILE) stop

.PHONY: demo-stack-rm
demo-stack-rm:  ## Demo Stack: Remove Services and Volumes
	@docker compose -f $(DEMO_COMPOSE_FILE) down -v

###########################################
# Acceptance
###########################################
.PHONY: acceptance-backend-start
acceptance-backend-start:
	@echo "Start acceptance backend"
	$(MAKE) -C "./backend/" acceptance-backend-start

.PHONY: acceptance-frontend-dev-start
acceptance-frontend-dev-start:
	@echo "Start acceptance frontend"
	$(MAKE) -C "./volto/" acceptance-frontend-dev-start

.PHONY: acceptance-test
acceptance-test:
	@echo "Start acceptance tests in interactive mode"
	$(MAKE) -C "./volto/" acceptance-test

# Build Docker images
.PHONY: acceptance-frontend-image-build
acceptance-frontend-image-build:
	@echo "Build acceptance frontend image"
	@docker build . -t $(VOLTO_IMAGE_NAME):acceptance -f volto/Dockerfile --build-arg VOLTO_VERSION=$(VOLTO_VERSION)

.PHONY: acceptance-backend-image-build
acceptance-backend-image-build:
	@echo "Build acceptance backend image"
	@docker build . -t $(BACKEND_IMAGE_NAME):acceptance -f backend/Dockerfile.acceptance --build-arg PLONE_VERSION=$(PLONE_VERSION)

.PHONY: acceptance-images-build
acceptance-images-build: ## Build Acceptance frontend/backend images
	$(MAKE) acceptance-backend-image-build
	$(MAKE) acceptance-frontend-image-build

# Container names take no slashes, so they cannot carry the image prefix
# (`ghcr.io/...`) the images are tagged with.
ACCEPTANCE_BACKEND_CONTAINER := $(PROJECT_NAME)-backend-acceptance
ACCEPTANCE_FRONTEND_CONTAINER := $(PROJECT_NAME)-volto-acceptance

.PHONY: acceptance-frontend-container-start
acceptance-frontend-container-start:
	@echo "Start acceptance frontend"
	@docker run --rm -p 3000:3000 --name $(ACCEPTANCE_FRONTEND_CONTAINER) --link $(ACCEPTANCE_BACKEND_CONTAINER):backend -e RAZZLE_DEV_PROXY_API_PATH=http://backend:55001/plone -e RAZZLE_IDENTITY_SHOW_PLONE_LOGIN=true -d $(VOLTO_IMAGE_NAME):acceptance

# How the backend container is reached. The default publishes its port. CI
# runs it with `--network host` instead, so that inside the container
# 127.0.0.1:5556 is Dex, at the same issuer URL the browser uses: an OpenID
# Connect client refuses a discovery document naming another issuer.
ACCEPTANCE_BACKEND_NETWORK ?= -p 55001:55001

.PHONY: acceptance-backend-container-start
acceptance-backend-container-start:
	@echo "Start acceptance backend"
	@docker run --rm $(ACCEPTANCE_BACKEND_NETWORK) --name $(ACCEPTANCE_BACKEND_CONTAINER) -d $(BACKEND_IMAGE_NAME):acceptance

# Dex, the OpenID Connect provider the federated sign-in tests go through.
# The configuration is the backend flow tests' own: its static client
# redirects to the acceptance frontend's callback.
ACCEPTANCE_DEX_CONTAINER := $(PROJECT_NAME)-dex-acceptance
DEX_IMAGE := ghcr.io/dexidp/dex:v2.44.0

.PHONY: acceptance-dex-start
acceptance-dex-start: ## Start Dex for the federated sign-in acceptance tests
	@echo "Start Dex"
	@docker run --rm -d -p 5556:5556 --name $(ACCEPTANCE_DEX_CONTAINER) -v "$(CURDIR)/packages/pas-plugins-identity/tests/_resources/dex/config.yaml:/etc/dex/config.yaml:ro" $(DEX_IMAGE) dex serve /etc/dex/config.yaml

.PHONY: acceptance-dex-stop
acceptance-dex-stop: ## Stop Dex
	@docker stop $(ACCEPTANCE_DEX_CONTAINER)

.PHONY: acceptance-containers-start
acceptance-containers-start: ## Start Acceptance containers
	$(MAKE) acceptance-backend-container-start
	$(MAKE) acceptance-frontend-container-start

.PHONY: acceptance-containers-stop
acceptance-containers-stop: ## Stop Acceptance containers
	@echo "Stop acceptance containers"
	@docker stop $(ACCEPTANCE_FRONTEND_CONTAINER)
	@docker stop $(ACCEPTANCE_BACKEND_CONTAINER)

.PHONY: ci-acceptance-test
ci-acceptance-test:
	@echo "Run acceptance tests in CI mode"
	$(MAKE) acceptance-containers-start
	pnpm dlx wait-on --httpTimeout 20000 http-get://localhost:55001/plone http://localhost:3000
	$(MAKE) -C "./volto/" ci-acceptance-test
	$(MAKE) acceptance-containers-stop
