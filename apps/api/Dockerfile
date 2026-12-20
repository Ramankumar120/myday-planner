FROM node:22-bookworm-slim AS build

ARG DATABASE_URL
ENV DATABASE_URL=${DATABASE_URL}

RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*

WORKDIR /workspace/apps/api
COPY apps/api/package*.json ./
RUN npm ci
COPY apps/api/ ./
RUN npx prisma generate && npm run build

FROM node:22-bookworm-slim AS runtime

RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*

ENV NODE_ENV=production
WORKDIR /app

COPY apps/api/package*.json ./
RUN npm ci --omit=dev
COPY --from=build /workspace/apps/api/dist ./dist

EXPOSE 3000
CMD ["node", "dist/main.js"]
