FROM node:22-alpine AS packages
WORKDIR /app
ENV DATABASE_URL=postgresql://build:build@postgres:5432/build?schema=public
ENV PRISMA_ENGINES_CHECKSUM_IGNORE_MISSING=1
ENV PRISMA_SCHEMA_ENGINE_BINARY=/opt/prisma/schema-engine
ENV PRISMA_QUERY_ENGINE_LIBRARY=/opt/prisma/libquery_engine.so.node
ARG PRISMA_ENGINE_COMMIT=c2990dca591cba766e3b7ef5d9e8a84796e47ab7
ARG PRISMA_ENGINE_PLATFORM=linux-musl-openssl-3.0.x
COPY package.json package-lock.json* ./
RUN --mount=type=cache,target=/root/.npm npm ci
RUN --mount=type=cache,target=/var/cache/prisma-engines \
    set -eu; \
    mkdir -p /opt/prisma; \
    engine_base="https://binaries.prisma.sh/all_commits/${PRISMA_ENGINE_COMMIT}/${PRISMA_ENGINE_PLATFORM}"; \
    schema_archive=/var/cache/prisma-engines/schema-engine.gz; \
    query_archive=/var/cache/prisma-engines/libquery_engine.so.node.gz; \
    if [ ! -s "$schema_archive" ]; then wget -qO "$schema_archive.tmp" "$engine_base/schema-engine.gz" && mv "$schema_archive.tmp" "$schema_archive"; fi; \
    if [ ! -s "$query_archive" ]; then wget -qO "$query_archive.tmp" "$engine_base/libquery_engine.so.node.gz" && mv "$query_archive.tmp" "$query_archive"; fi; \
    echo "cf5f99b0e589976a814655f4ed9c2f11f8e124a3ac2dabb8be8142c7784695d4  $schema_archive" | sha256sum -c -; \
    echo "00b82195745fa317411a0a7793769b3a53e631a30d82e27772ca13622b0b7a8e  $query_archive" | sha256sum -c -; \
    gzip -dc "$schema_archive" > "$PRISMA_SCHEMA_ENGINE_BINARY"; \
    gzip -dc "$query_archive" > "$PRISMA_QUERY_ENGINE_LIBRARY"; \
    chmod 0755 "$PRISMA_SCHEMA_ENGINE_BINARY"; \
    chmod 0644 "$PRISMA_QUERY_ENGINE_LIBRARY"

FROM packages AS dependencies
COPY prisma/schema.prisma ./prisma/schema.prisma
RUN --mount=type=cache,target=/root/.cache/prisma npm run db:generate

FROM node:22-alpine AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
ENV DATABASE_URL=postgresql://build:build@postgres:5432/build?schema=public
ENV PRISMA_SCHEMA_ENGINE_BINARY=/opt/prisma/schema-engine
ENV PRISMA_QUERY_ENGINE_LIBRARY=/opt/prisma/libquery_engine.so.node
COPY --from=dependencies /app/node_modules ./node_modules
COPY --from=dependencies /opt/prisma /opt/prisma
COPY . .
RUN npm run build \
    && mkdir -p /app/docker-dist \
    && ./node_modules/.bin/esbuild prisma/seed.ts --bundle --platform=node --format=cjs --outfile=/app/docker-dist/seed.cjs --external:@prisma/client \
    && ./node_modules/.bin/esbuild cron/index.ts --bundle --platform=node --format=esm --outfile=/app/docker-dist/cron.mjs

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV TZ=Europe/Moscow
ENV HOSTNAME=0.0.0.0
ENV PORT=3000
ENV PRISMA_QUERY_ENGINE_LIBRARY=/opt/prisma/libquery_engine.so.node
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/templates ./templates
COPY --from=builder /app/fixtures ./fixtures
COPY --from=builder /app/node_modules/dejavu-fonts-ttf/ttf/DejaVuSans.ttf ./node_modules/dejavu-fonts-ttf/ttf/DejaVuSans.ttf
COPY --from=builder /app/node_modules/dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf ./node_modules/dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf
COPY --from=builder /opt/prisma/libquery_engine.so.node /opt/prisma/libquery_engine.so.node
COPY --from=builder /app/docker-dist ./docker-dist
RUN mkdir -p /storage
EXPOSE 3000
CMD ["sh", "-c", "node docker-dist/seed.cjs && node server.js"]
