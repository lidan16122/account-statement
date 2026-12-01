# Cloud Run image for the API. Build from the repository root:
#   docker build -f apps/api/Dockerfile -t statement-api .
# Cloud Run sets PORT; the app listens on it. Nothing is written to disk at runtime.

FROM node:26-slim AS build
WORKDIR /repo
RUN npm install --global pnpm@12.25.1
COPY pnpm-workspace.yaml pnpm-lock.yaml package.json tsconfig.base.json ./
COPY vendor ./vendor
COPY packages/core/package.json packages/core/
COPY packages/report/package.json packages/report/
COPY apps/api/package.json apps/api/
RUN pnpm install --frozen-lockfile --filter "@statement/api..."
COPY packages ./packages
COPY apps/api ./apps/api
RUN pnpm --filter "@statement/api..." build \
 && pnpm --filter @statement/api deploy --prod /out

FROM node:26-slim AS runtime
ENV NODE_ENV=production \
    PORT=8080 \
    TRUST_PROXY_HOPS=1
WORKDIR /app
COPY --from=build --chown=node:node /out ./
USER node
EXPOSE 8080
CMD ["node", "dist/main.js"]
