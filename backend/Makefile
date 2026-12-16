### Defensive settings for make:
#     https://tech.davis-hansson.com/p/make/
SHELL:=bash
.ONESHELL:
.SHELLFLAGS:=-eu -o pipefail -O inherit_errexit -c
.SILENT:
.DELETE_ON_ERROR:
MAKEFLAGS+=--warn-undefined-variables
MAKEFLAGS+=--no-builtin-rules

# We like colors
# From: https://coderwall.com/p/izxssa/colored-makefile-for-golang-projects
RED=`tput setaf 1`
GREEN=`tput setaf 2`
RESET=`tput sgr0`
YELLOW=`tput setaf 3`

# Python checks
UV?=uv

# installed?
ifeq (, $(shell which $(UV) ))
  $(error "UV=$(UV) not found in $(PATH)")
endif

BACKEND_FOLDER=$(shell dirname $(realpath $(firstword $(MAKEFILE_LIST))))
REPOSITORY_FOLDER=$(realpath $(BACKEND_FOLDER)/..)

# Settings of the repository, from repository.toml
REPOPLONE ?= uvx --prerelease=allow repoplone
REPOSITORY_SETTINGS := $(shell cd $(REPOSITORY_FOLDER) && $(REPOPLONE) settings dump)
IMAGE_NAME_PREFIX := $(shell echo '$(REPOSITORY_SETTINGS)' | jq -r '.container_images_prefix')
IMAGE_NAME_SEPARATOR := -
IMAGE_NAME_PREFIX_WITH_SEPARATOR := $(IMAGE_NAME_PREFIX)$(IMAGE_NAME_SEPARATOR)

IMAGE_TAG=latest
IMAGE_NAME=$(IMAGE_NAME_PREFIX_WITH_SEPARATOR)backend:$(IMAGE_TAG)

PLONE_SITE_ID=Plone

# The backend app in this folder, the federation demo, and the add-on it
# installs from `../packages`
APP_NAME := identitydemo
PACKAGE_NAME := pas.plugins.identity
ADDON_FOLDER := $(REPOSITORY_FOLDER)/packages/pas-plugins-identity
EXAMPLE_CONTENT_FOLDER := $(ADDON_FOLDER)/src/pas/plugins/identity/setuphandlers/examplecontent

# The virtual environment is at the root of the repository
VENV_FOLDER=$(REPOSITORY_FOLDER)/.venv
export VIRTUAL_ENV=$(VENV_FOLDER)
BIN_FOLDER=$(VENV_FOLDER)/bin

# Environment variables to be exported
export PYTHONWARNINGS := ignore
export DOCKER_BUILDKIT := 1
export PYTHON_VERSION ?= 3.14
export PLONE_VERSION ?= $(shell cat $(BACKEND_FOLDER)/version.txt)
export ENABLE_PRINTING_MAILHOST := true


ifdef CI
UV_VENV_ARGS :=
else
UV_VENV_ARGS := --python=$(PYTHON_VERSION)
endif


all: install

# Add the following 'help' target to your Makefile
# And add help text after each target name starting with '\#\#'
.PHONY: help
help: ## This help message
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-30s\033[0m %s\n", $$1, $$2}'


.PHONY: debug-settings
debug-settings:  ## Debug settings
	@echo "PLONE_VERSION: $(PLONE_VERSION)"
	@echo "APP_NAME: $(APP_NAME)"
	@echo "PACKAGE_NAME: $(PACKAGE_NAME)"
	@echo "ADDON_FOLDER: $(ADDON_FOLDER)"
	@echo "VENV_FOLDER: $(VENV_FOLDER)"
	@echo "EXAMPLE_CONTENT_FOLDER: $(EXAMPLE_CONTENT_FOLDER)"
	@echo "IMAGE_NAME: $(IMAGE_NAME)"


requirements-mxdev.txt: pyproject.toml mx.ini version.txt ## Generate constraints file
	@echo "$(GREEN)==> Generate constraints file$(RESET)"
	@echo '-c https://dist.plone.org/release/$(PLONE_VERSION)/constraints.txt' > requirements.txt
	@uvx 'mxdev[uv]' -c mx.ini

$(VENV_FOLDER): requirements-mxdev.txt ## Install dependencies
	@echo "$(GREEN)==> Install environment$(RESET)"
	@if [[ -d "$(VENV_FOLDER)" ]]; then echo "$(YELLOW)==> Environment already exists at $(VENV_FOLDER)$(RESET)"; else uv venv $(UV_VENV_ARGS) $(VENV_FOLDER); fi
	@uv pip install -r requirements-mxdev.txt

.PHONY: sync
sync: $(VENV_FOLDER) ## Sync project dependencies
	@echo "$(GREEN)==> Sync project dependencies$(RESET)"
	@uv pip install -r requirements-mxdev.txt

instance/etc/zope.ini instance/etc/zope.conf: instance.yaml ## Create instance configuration
	@echo "$(GREEN)==> Create instance configuration$(RESET)"
	@uvx cookiecutter -f --no-input -c 2.4.1 --config-file instance.yaml gh:plone/cookiecutter-zope-instance

.PHONY: config
config: instance/etc/zope.ini

# `mx.ini` installs this app, the federation demo, together with the add-on.
# That is not an optional afterthought: two of the add-on's test modules
# import `identitydemo` at module scope, and a conftest that cannot import
# aborts the whole pytest session rather than skipping a directory.
#
# The demo does not reach the published package or the production image:
# `Dockerfile` installs the add-on alone.
.PHONY: install
install: $(VENV_FOLDER) config ## Install Plone, the add-on and the demo app

# Optional dependency layers of the add-on, on top of the base install. The
# CI matrix layers each: core / +server / +sql.
EXTRAS ?=

.PHONY: install-extras
install-extras: $(VENV_FOLDER) ## Layer optional extras of the add-on on top, e.g. EXTRAS=server
	@if [ -z "$(EXTRAS)" ]; then \
		echo "$(YELLOW)==> No extras requested; core-only install$(RESET)"; \
	else \
		echo "$(GREEN)==> Install extras: $(EXTRAS)$(RESET)"; \
		uv pip install -c constraints-mxdev.txt -e "$(ADDON_FOLDER)[test,$(EXTRAS)]"; \
	fi

# The docs extra stays out of `mx.ini`: only `make install-docs` and the docs
# build need it. It installs under the same constraints as the rest.
.PHONY: install-docs
install-docs: $(VENV_FOLDER) ## Install what ../docs needs to build, in the same virtual environment
	@echo "$(GREEN)==> Install the documentation requirements$(RESET)"
	@uv pip install -c constraints-mxdev.txt -e '.[docs]'

.PHONY: install-screenshots
install-screenshots: $(VENV_FOLDER) ## Install the screenshot harness of ../docs, and its browser
	@echo "$(GREEN)==> Install the screenshot harness$(RESET)"
	@uv pip install -c constraints-mxdev.txt -e '.[docs,screenshots]'
	@$(BIN_FOLDER)/playwright install chromium

.PHONY: clean
clean: ## Clean installation and instance
	@echo "$(RED)==> Cleaning environment and build$(RESET)"
	@rm -rf $(VENV_FOLDER) pyvenv.cfg .installed.cfg instance/etc .pytest_cache .ruff_cache constraints* requirements*

.PHONY: remove-data
remove-data: ## Remove all content
	@echo "$(RED)==> Removing all content$(RESET)"
	rm -rf $(VENV_FOLDER) instance/var

.PHONY: start
start: $(VENV_FOLDER) instance/etc/zope.ini ## Start a Plone instance on localhost:8080
	@$(BIN_FOLDER)/runwsgi instance/etc/zope.ini

.PHONY: console
console: $(VENV_FOLDER) instance/etc/zope.ini ## Start a console into a Plone instance
	@$(BIN_FOLDER)/zconsole debug instance/etc/zope.conf

.PHONY: create-site
create-site: $(VENV_FOLDER) instance/etc/zope.ini ## Create a new site from scratch
	@$(BIN_FOLDER)/zconsole run instance/etc/zope.conf ./scripts/create_site.py

# Example Content
.PHONY: update-example-content
update-example-content: $(VENV_FOLDER) ## Export example content inside the add-on
	@echo "$(GREEN)==> Export example content into $(EXAMPLE_CONTENT_FOLDER) $(RESET)"
	if [ -d $(EXAMPLE_CONTENT_FOLDER)/content ]; then rm -r $(EXAMPLE_CONTENT_FOLDER)/* ;fi
	@$(BIN_FOLDER)/plone-exporter instance/etc/zope.conf $(PLONE_SITE_ID) $(EXAMPLE_CONTENT_FOLDER)

# QA
# Each tool runs inside the folder it checks: ruff resolves the globs of
# `per-file-ignores` against the current directory, not the config file.
.PHONY: lint
lint: ## Check the add-on and the app against Plone standards, without changing them (make format fixes them)
	@echo "$(GREEN)==> Lint codebase$(RESET)"
	@for folder in $(ADDON_FOLDER) $(BACKEND_FOLDER); do \
		echo "$(GREEN)==> Lint $${folder}$(RESET)"; \
		(cd $${folder} && \
			uvx ruff@latest check --no-fix . && \
			uvx ruff@latest format --check . && \
			uvx pyroma@latest -d . && \
			uvx check-python-versions@latest . && \
			uvx zpretty@latest --check src) || exit 1; \
	done

.PHONY: format
format: ## Check and fix the add-on and the app according to Plone standards
	@echo "$(GREEN)==> Format codebase$(RESET)"
	@for folder in $(ADDON_FOLDER) $(BACKEND_FOLDER); do \
		echo "$(GREEN)==> Format $${folder}$(RESET)"; \
		(cd $${folder} && \
			uvx ruff@latest check --select I --fix . && \
			uvx ruff@latest format . && \
			uvx zpretty@latest -i src) || exit 1; \
	done

############################################
# Dex, the OIDC provider for the flow tests
############################################
# pytest-docker starts and stops this stack on demand, so `make test` needs
# none of these. They are for driving the provider by hand -- poking at its
# discovery document, reading its logs. Stop it before running the suite: the
# port is fixed, so a hand-started Dex and pytest-docker's own cannot coexist.
COMPOSE_FILE=$(ADDON_FOLDER)/tests/docker-compose.yml

.PHONY: dex-start
dex-start: ## Start Dex by hand on localhost:5556
	@echo "$(GREEN)==> Start Dex$(RESET)"
	@docker compose -f $(COMPOSE_FILE) up -d

.PHONY: dex-status
dex-status: ## Show the Dex stack status
	@echo "$(GREEN)==> Dex status$(RESET)"
	@docker compose -f $(COMPOSE_FILE) ps

.PHONY: dex-stop
dex-stop: ## Stop Dex
	@echo "$(RED)==> Stop Dex$(RESET)"
	@docker compose -f $(COMPOSE_FILE) down

.PHONY: check-pragmas
check-pragmas: $(VENV_FOLDER) ## Every coverage pragma of the add-on carries a reason on the same line
	@echo "$(GREEN)==> Check coverage pragmas$(RESET)"
	@cd $(ADDON_FOLDER) && $(BIN_FOLDER)/python scripts/check_pragmas.py

.PHONY: check-clean-install
check-clean-install: requirements-mxdev.txt ## Import the add-on from a no-extras install
	@echo "$(GREEN)==> Check that the no-extras install imports$(RESET)"
	@# The api façade rather than a core module, because api re-exports every
	@# layer -- so this one import covers the server and sql modules too.
	@#
	@# Note what this does *not* prove: cryptography arrives through Authlib
	@# and joserfc is a base dependency, so both are installed here whatever
	@# the extras. The [server] extra sets a version floor, it does not gate
	@# availability. What fails without extras is anything the optional
	@# layers' own dependencies provide -- and the widest import is the way to
	@# find it.
	@# Joined with && rather than ;, so the check fails when any step does,
	@# whatever make runs it.
	@rm -rf $(BACKEND_FOLDER)/.venv-clean && \
	uv venv $(UV_VENV_ARGS) $(BACKEND_FOLDER)/.venv-clean && \
	VIRTUAL_ENV=$(BACKEND_FOLDER)/.venv-clean uv pip install -q -c constraints-mxdev.txt $(ADDON_FOLDER) && \
	$(BACKEND_FOLDER)/.venv-clean/bin/python -c "import pas.plugins.identity.api; print('no-extras import OK')" && \
	rm -rf $(BACKEND_FOLDER)/.venv-clean

.PHONY: check-imports
check-imports: ## Enforce the add-on's core/server layer boundary
	@echo "$(GREEN)==> Check layer boundaries$(RESET)"
	@# Run against a venv holding nothing but the add-on. The migration
	@# test dependencies (pas.plugins.authomatic, pas.plugins.oidc) each ship a
	@# pas/__init__.py declaring a pkg_resources namespace and do *not* declare
	@# it in their dist-info, so horse-with-no-namespace cannot neutralise it.
	@# With those installed, `pas.plugins` stops being a PEP 420 namespace and
	@# grimp refuses to build a graph rooted at pas.plugins.identity at all --
	@# silently, with a banner and a non-zero exit and no message.
	@# The contract is a property of the add-on's own source, so checking it
	@# in isolation is the more honest thing anyway. --no-deps keeps it quick.
	@# grimp is pinned below 3.16: that release ships no wheel for the
	@# Python this venv is built with, so uv falls back to building it
	@# and maturin fails for want of a Rust toolchain. The failed
	@# install leaves an empty venv behind, so the symptom is a missing
	@# `lint-imports` rather than anything mentioning wheels.
	@rm -rf $(BACKEND_FOLDER)/.venv-imports && \
	uv venv $(UV_VENV_ARGS) $(BACKEND_FOLDER)/.venv-imports && \
	VIRTUAL_ENV=$(BACKEND_FOLDER)/.venv-imports uv pip install -q "grimp<3.16" import-linter && \
	VIRTUAL_ENV=$(BACKEND_FOLDER)/.venv-imports uv pip install -q --no-deps $(ADDON_FOLDER) && \
	cd $(ADDON_FOLDER) && \
	$(BACKEND_FOLDER)/.venv-imports/bin/lint-imports --config pyproject.toml && \
	rm -rf $(BACKEND_FOLDER)/.venv-imports

# i18n
.PHONY: i18n
i18n: $(VENV_FOLDER) ## Update the locales of the add-on
	@echo "$(GREEN)==> Updating locales$(RESET)"
	@$(BIN_FOLDER)/python -m $(PACKAGE_NAME).locales

# Tests
#
# The add-on's tests, run from its folder, where its pytest and coverage
# settings are.
#
# `test` deliberately leaves out the `docker` marker. Those tests drive real
# containers -- Dex, Keycloak, and two Plone sites built from the demo image --
# and the demo image is built by `make demo-image-build`, not pulled. Running
# them from the default target means every caller needs that image, which is
# why CI gives them a job of their own that builds it first.
#
# `test-all` is the full run. Use it before pushing anything that touches the
# flow, the server layer or the demo, because `test` cannot see those.
.PHONY: test
test: $(VENV_FOLDER) ## Run the add-on's tests that need no container
	@cd $(ADDON_FOLDER) && $(BIN_FOLDER)/pytest -m "not docker"

.PHONY: test-docker
test-docker: $(VENV_FOLDER) ## Run the add-on's tests that drive real containers
	@cd $(ADDON_FOLDER) && $(BIN_FOLDER)/pytest -m docker

.PHONY: test-all
test-all: $(VENV_FOLDER) ## Run every test of the add-on, containers included
	@cd $(ADDON_FOLDER) && $(BIN_FOLDER)/pytest

.PHONY: test-coverage
test-coverage: $(VENV_FOLDER) ## Run the add-on's tests with coverage
	@cd $(ADDON_FOLDER) && $(BIN_FOLDER)/pytest -m "not docker" --cov=$(PACKAGE_NAME) --cov-report term-missing

# Container images, built from the root of the repository, so they can copy
# the add-on next to this app.
.PHONY: build-image
build-image:  ## Build the production image: the add-on alone
	@docker build $(REPOSITORY_FOLDER) -t $(IMAGE_NAME) -f $(BACKEND_FOLDER)/Dockerfile --build-arg PLONE_VERSION=$(PLONE_VERSION)

.PHONY: demo-image-build
demo-image-build:  ## Build the federation demo image
	@docker build $(REPOSITORY_FOLDER) -t $(IMAGE_NAME_PREFIX_WITH_SEPARATOR)demo:$(IMAGE_TAG) -f $(BACKEND_FOLDER)/Dockerfile.demo --build-arg PLONE_VERSION=$(PLONE_VERSION)

.PHONY: acceptance-image-build
acceptance-image-build:  ## Build the acceptance image
	@docker build $(REPOSITORY_FOLDER) -t $(IMAGE_NAME_PREFIX_WITH_SEPARATOR)backend-acceptance:$(IMAGE_TAG) -f $(BACKEND_FOLDER)/Dockerfile.acceptance --build-arg PLONE_VERSION=$(PLONE_VERSION)

DEMO_COMPOSE_FILE=$(ADDON_FOLDER)/tests/federation/docker-compose.yml

.PHONY: demo-start
demo-start: ## Start the headless two-site federation demo
	@docker compose -f $(DEMO_COMPOSE_FILE) up -d

.PHONY: demo-stop
demo-stop: ## Stop the headless federation demo
	@docker compose -f $(DEMO_COMPOSE_FILE) down

# Acceptance
# The add-on's own layer states what it loads and applies. `APPLY_PROFILES`
# and `CONFIGURE_PACKAGES` are read only by Volto's robot layer, so they are
# not passed here: they would look like configuration and change nothing.
.PHONY: acceptance-backend-start
acceptance-backend-start: $(VENV_FOLDER) ## Start the acceptance server of the Volto app's tests on port 55001
	ZSERVER_HOST=0.0.0.0 ZSERVER_PORT=55001 LISTEN_PORT=55001 $(BIN_FOLDER)/robot-server $(PACKAGE_NAME).testing.ACCEPTANCE_TESTING
