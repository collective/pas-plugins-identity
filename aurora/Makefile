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

GIT_FOLDER=$(CURRENT_DIR)/.git


ADDON_NAME='@plone-collective/aurora-identity'

.PHONY: help
help: ## Show this help
	@echo -e "$$(grep -hE '^\S+:.*##' $(MAKEFILE_LIST) | sed -e 's/:.*##\s*/:/' -e 's/^\(.\+\):\(.*\)/\\x1b[36m\1\\x1b[m:\2/' | column -c2 -t -s :)"

# Dev Helpers

.PHONY: install
install: ## Install Aurora and the add-on for development
	@echo "$(GREEN)Install$(RESET)"
	pnpm install

# Plone Aurora core overlay

CORE_REPOSITORY ?= https://github.com/plone/aurora.git
CORE_BRANCH ?= main

.PHONY: core
core: ## Check out Plone Aurora in core/, and develop against it instead of the released packages
	@echo "$(GREEN)Check out Plone Aurora $(CORE_BRANCH) in core/$(RESET)"
	test -d core || git clone --filter=blob:none --branch $(CORE_BRANCH) $(CORE_REPOSITORY) core
	pnpm install
	$(MAKE) build-core

.PHONY: build-core
build-core: ## Build the packages of the Plone Aurora checkout in core/
	@test -d core || (echo "$(RED)No core/ checkout. Run make core first.$(RESET)" && exit 1)
	pnpm --filter './core/packages/*' --if-present run build
	pnpm --filter @plone/controlpanels build:css

.PHONY: remove-core
remove-core: ## Remove the core/ checkout, and use the released packages again
	rm -rf core
	pnpm install

.PHONY: start
start: ## Start Aurora on http://localhost:3000, reloading the add-on on change
	pnpm start

.PHONY: build
build: ## Build a production bundle of Aurora with the add-on
	pnpm build

.PHONY: typecheck
typecheck: ## Check the types of the app and the add-on
	pnpm typecheck

.PHONY: i18n
i18n: ## Regenerate the add-on's catalogues from identity-core's
	pnpm --filter $(ADDON_NAME) i18n

.PHONY: ci-i18n
ci-i18n: ## Check the add-on's catalogues match identity-core's
	pnpm --filter $(ADDON_NAME) i18n && git diff --exit-code -- ../packages/aurora-identity/locales

.PHONY: format
format: ## Format the add-on
	pnpm prettier:fix
	pnpm lint:fix
	pnpm stylelint:fix

.PHONY: lint
lint: ## Lint and typecheck the add-on
	pnpm lint
	$(MAKE) typecheck
	pnpm prettier
	pnpm stylelint --allow-empty-input

.PHONY: test
test: ## Run the add-on's unit tests
	pnpm test

.PHONY: ci-test
ci-test: ## Run the add-on's unit tests once
	CI=1 pnpm test --run

# Acceptance: a real sign-in, through Dex and through a magic link, against
# the backend's acceptance server. Start the three services, each in its own
# shell, register the provider, then run the tests.

ACCEPTANCE_API_PATH=http://localhost:55001/plone
DEX_CONFIG=$(CURRENT_DIR)/../packages/pas-plugins-identity/tests/_resources/dex/config.yaml

# The add-on's own acceptance layer, not Volto's: it installs
# collective.MockMailHost, which keeps the magic links the tests read.
# ACCEPTANCE_FRONTEND=aurora applies the backend's aurora profile, so the
# personal tools and the consent screen are Aurora's @@ pages.
.PHONY: acceptance-backend-start
acceptance-backend-start: ## Start the backend's acceptance server on http://localhost:55001/plone
	ACCEPTANCE_FRONTEND=aurora $(MAKE) -C ../backend acceptance-backend-start

.PHONY: acceptance-dex-start
acceptance-dex-start: ## Start Dex with the backend's test configuration on http://127.0.0.1:5556/dex
	docker run --rm --name aurora-acceptance-dex -p 5556:5556 -v $(DEX_CONFIG):/etc/dex/config.yaml:ro ghcr.io/dexidp/dex:v2.44.0 dex serve /etc/dex/config.yaml

# The tests install the authorization server half way through, so whether it
# is there is asked on every page rather than kept for minutes.
.PHONY: acceptance-frontend-start
acceptance-frontend-start: ## Build Aurora and serve it on http://localhost:3000 against the acceptance backend
	pnpm build
	IDENTITY_FEATURE_TTL=0 PLONE_API_PATH=$(ACCEPTANCE_API_PATH) pnpm start:prod

.PHONY: acceptance-provider
acceptance-provider: ## Register the Dex provider on the acceptance backend
	PLONE_API_PATH=$(ACCEPTANCE_API_PATH) pnpm acceptance-provider

.PHONY: acceptance-test
acceptance-test: ## Run the acceptance tests
	pnpm acceptance-test
