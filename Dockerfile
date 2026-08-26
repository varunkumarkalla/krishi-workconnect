# Multi-stage Dockerfile for Krishi WorkConnect (Google Cloud Run ready)

# Build & Dependency Stage
FROM node:20-alpine AS dependencies
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

# Production Runner Stage
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=8080

# Create non-root user for security
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001 -G nodejs

# Copy dependencies and application code
COPY --from=dependencies /app/node_modules ./node_modules
COPY package*.json ./
COPY server.js ./
COPY public ./public
COPY src ./src

# Create writable data directory for local fallback storage with non-root permissions
RUN mkdir -p data && chown -R nodejs:nodejs /app

USER nodejs

EXPOSE 8080

CMD ["node", "server.js"]
