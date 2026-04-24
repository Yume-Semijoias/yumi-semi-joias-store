# Build stage
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files
COPY package.json package-lock.json* ./

# Install dependencies (use npm install if lock file doesn't exist)
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi

# Copy project files
COPY . .

# Set environment variables for build
ARG NEXT_PUBLIC_SUPABASE_URL
ARG NEXT_PUBLIC_SUPABASE_ANON_KEY
ARG SUPABASE_SERVICE_ROLE_KEY
ARG NEXT_PUBLIC_PIX_CHAVE
ARG NEXT_PUBLIC_PIX_NOME
ARG NEXT_PUBLIC_PIX_CIDADE
ARG NEXT_PUBLIC_SITE_URL

ENV NEXT_PUBLIC_SUPABASE_URL=$NEXT_PUBLIC_SUPABASE_URL
ENV NEXT_PUBLIC_SUPABASE_ANON_KEY=$NEXT_PUBLIC_SUPABASE_ANON_KEY
ENV SUPABASE_SERVICE_ROLE_KEY=$SUPABASE_SERVICE_ROLE_KEY
ENV NEXT_PUBLIC_PIX_CHAVE=$NEXT_PUBLIC_PIX_CHAVE
ENV NEXT_PUBLIC_PIX_NOME=$NEXT_PUBLIC_PIX_NOME
ENV NEXT_PUBLIC_PIX_CIDADE=$NEXT_PUBLIC_PIX_CIDADE
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL

# Build Next.js app
RUN npm run build

# Production stage
FROM node:20-alpine

WORKDIR /app

# Copy package files
COPY package.json package-lock.json* ./

# Install only production dependencies (use npm install if lock file doesn't exist)
RUN if [ -f package-lock.json ]; then npm ci --omit=dev; else npm install --production; fi

# Copy built app from builder
COPY --from=builder /app/.next ./.next

EXPOSE 3000

CMD ["npm", "run", "start"]
