# Build context: awlq-landing/ — fully isolated from the app/worker images.
FROM oven/bun:1-alpine AS build
WORKDIR /app
COPY package.json bun.lock ./
RUN --mount=type=cache,target=/root/.bun/install/cache bun install --frozen-lockfile
COPY . .
ARG VITE_APP_URL=/
ENV VITE_APP_URL=$VITE_APP_URL
RUN bun run build
# ponytail: public/art guarda gerações antigas (v2–v8) que a landing V9 não usa; só v5 de conquistas/níveis em 512 é referenciado.
RUN cd dist/art && rm -rf v2 v3 v4 v6 v7 v8 \
 && mkdir -p /keep && mv v5/achievements/512 /keep/achievements && mv v5/levels/512 /keep/levels && rm -rf v5 \
 && mkdir -p v5/achievements v5/levels && mv /keep/achievements v5/achievements/512 && mv /keep/levels v5/levels/512

FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
