# Build stage
FROM node:22-alpine AS builder

WORKDIR /app

# Copy package files
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY artifacts/devprep ./artifacts/devprep
COPY lib ./lib

# Install dependencies with pnpm
RUN corepack enable && \
    pnpm install --frozen-lockfile --prod false

# Build the frontend
# For GitHub Pages, we need to set BASE_PATH to the repo name
ARG BASE_PATH=/
ENV PORT=3000
ENV BASE_PATH=$BASE_PATH

RUN pnpm --filter @workspace/devprep run build

# Production stage with nginx
FROM nginx:alpine AS production

# Install OpenSSL for dynamic module loading
RUN apk add --no-cache openssl

# Copy custom nginx configuration
COPY artifacts/devprep/nginx.conf /etc/nginx/conf.d/default.conf

# Copy built assets
COPY --from=builder /app/artifacts/devprep/dist/public /usr/share/nginx/html

# Ensure correct base path for GitHub Pages
# The nginx config handles the rewriting

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3000/ || exit 1

# Start nginx
CMD ["nginx", "-g", "daemon off;"]
