# syntax=docker/dockerfile:1.7
FROM node:26-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY tools/openapi-gen/package.json tools/openapi-gen/package-lock.json tools/openapi-gen/
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund --ignore-scripts
COPY . .
RUN npm run build

# 태그는 CI에서 digest로 고정함. UID 101, 8080 포트, 읽기 전용 루트 파일시스템 가능
FROM nginxinc/nginx-unprivileged:1.29-alpine
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY deploy/storage.conf /etc/nginx/bantting/storage.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
