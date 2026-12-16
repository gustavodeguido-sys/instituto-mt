# Imagem "web": compila o front (React/Vite) e o entrega pelo Caddy, que também
# faz o HTTPS e repassa /api ao backend. Usada pelo docker-compose.yml da raiz;
# a configuração do Caddy fica em deploy/Caddyfile.

# ---------- 1. Build do front ----------
# slim (Debian) e não alpine: as ferramentas nativas do Vite/Tailwind têm binários
# mais testados para glibc.
FROM node:22-slim AS build
WORKDIR /app

# Dependências primeiro (camada reaproveitada enquanto o package-lock não mudar).
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
# Mesmo comando do dia a dia: type-check (tsc -b) + build, que gera também o
# service worker e o manifest do PWA.
RUN npm run build

# ---------- 2. Servidor ----------
FROM caddy:2-alpine
COPY --from=build /app/dist /srv
