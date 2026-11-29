# ==============================================================================
# Stage 1: Install all dependencies & build Next.js
# ==============================================================================
FROM node:24-alpine AS builder

WORKDIR /app

# Install ALL dependencies (including devDependencies needed for Tailwind v4 & TypeScript build)
COPY package*.json ./
RUN npm ci

# Copy all required config, public assets, and source files
COPY next.config.* tsconfig.json postcss.config.* ./
COPY public ./public
COPY src ./src

# Pass public build-time variables safely (or copy .env.production during CI/CD)
COPY .env* ./

ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build


# ==============================================================================
# Stage 2: Minimal Production Standalone Runner
# ==============================================================================
FROM node:24-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"
# Cap Node.js heap memory to prevent OOM on VPS
ENV NODE_OPTIONS="--max-old-space-size=1024"

# Copy standalone server, static assets, and public folder
COPY --from=builder --chown=node:node /app/public ./public
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static

USER node

EXPOSE 3000

# Container healthcheck so Docker automatically detects & restarts hung processes
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
    CMD wget --no-verbose --tries=1 --spider http://127.0.0.1:3000/ || exit 1

CMD ["node", "server.js"]