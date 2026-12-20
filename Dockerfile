# ---- Dependencies Stage ----
FROM node:26-alpine AS deps
# Add libc6-compat for sharp/node compatibility on Alpine
RUN apk add --no-cache libc6-compat
WORKDIR /app

# Install dependencies separately for caching
COPY package*.json ./
RUN npm ci --frozen-lockfile

# ---- Build Stage ----
FROM node:26-alpine AS builder
WORKDIR /app

# Set BACKEND API URL at build time
ARG NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
COPY --from=deps /app/node_modules ./node_modules

# Copy source code
COPY . .

# Build Next.js
RUN npm run build

# ---- Production Stage ----
FROM node:26-alpine AS runner

RUN apk upgrade --no-cache
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack \
    /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack \
    /usr/local/bin/yarn /usr/local/bin/yarnpkg /opt/yarn-*

WORKDIR /app
ENV NODE_ENV=production
# Default to port 3000, override via ENV
ENV PORT=3000

# Create non-root users for security
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Set permissions for Next.js cache
RUN mkdir .next
RUN chown nextjs:nodejs .next

# Copy files from the build stage
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE $PORT

# Run via Node
CMD ["sh", "-c", "node server.js -p $PORT"]