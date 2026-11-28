# Stage 1: Build TypeScript to JavaScript
FROM node:24-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY tsconfig.json ./
COPY src ./src

RUN npm run build

# # Stage 2: Production Runtime
# FROM node:24-alpine AS runner
