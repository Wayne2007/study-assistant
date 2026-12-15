FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY LICENSE ./
COPY src ./src
COPY scripts/build-site.cjs ./scripts/
RUN npm run build:site

FROM node:24-bookworm-slim
WORKDIR /app
COPY --from=build /app/dist ./dist
COPY scripts/serve-static.cjs ./scripts/
USER node
ENV PORT=8080
EXPOSE 8080
CMD ["node", "scripts/serve-static.cjs"]
