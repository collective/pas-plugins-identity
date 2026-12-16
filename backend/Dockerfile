# syntax=docker/dockerfile:1
ARG PLONE_VERSION=6.2.4
FROM plone/server-builder:${PLONE_VERSION} AS builder
ARG PLONE_VERSION

WORKDIR /app

# Built from the repository root: `docker build . -f backend/Dockerfile`.
#
# The add-on alone. The backend app is the federation demo, which carries a
# client secret and a user password as literals, so none of its code reaches
# this image: only its `mx.ini`, for the constraints, and the site script.
COPY backend/scripts/create_site.py scripts/create_site.py
COPY backend/mx.ini src/mx.ini
COPY packages/pas-plugins-identity packages/pas-plugins-identity

# Install the add-on with Plone's constraints, and pre-compile the mo files.
RUN <<EOT
    set -e
    bin/pip install mxdev uv
    cd /app/src
    echo "-c https://dist.plone.org/release/${PLONE_VERSION}/constraints.txt" > requirements.txt
    # mxdev writes constraints-mxdev.txt: Plone's, with the overrides of
    # mx.ini. Its requirements file names the demo app, so it is not used.
    ../bin/mxdev -c mx.ini
    ../bin/uv pip install --python /app/bin/python -c constraints-mxdev.txt ../packages/pas-plugins-identity
    ../bin/python /compile_mo.py
EOT

FROM plone/server-prod-config:${PLONE_VERSION}

LABEL maintainer="Érico Andrei <ericof@plone.org>" \
      org.label-schema.name="pas-plugins-identity-backend" \
      org.label-schema.description="pas.plugins.identity backend image." \
      org.label-schema.vendor="Érico Andrei"

# Copy /app from builder
COPY --from=builder /app /app
COPY backend/container/docker-entrypoint.sh /app/docker-entrypoint.sh

RUN <<EOT
    set -e
    ln -s /data /app/var
EOT
