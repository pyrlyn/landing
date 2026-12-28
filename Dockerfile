# syntax=docker/dockerfile:1
# Pyrlyn landing (Astro): pnpm run build -> build/site, served by nginx on :80.
# Build context is the repository root.
# Node and pnpm match mise.toml; the build stage is discarded.
FROM node:26.15.1-alpine AS build
WORKDIR /app
ARG PNPM_VERSION=12.30.1
ARG SITE_URL=https://pyrlyn.dev
ARG SITE_BASE=/
ENV SITE_URL=$SITE_URL SITE_BASE=$SITE_BASE
RUN npm install --global --no-fund --no-audit pnpm@$PNPM_VERSION
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm run build && test -f build/site/index.html

FROM nginx:1.30-alpine
COPY docker/paas-nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/build/site /usr/share/nginx/html
EXPOSE 80
