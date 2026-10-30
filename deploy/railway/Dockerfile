FROM python:3.13-slim AS social
WORKDIR /social
RUN apt-get update && apt-get install -y --no-install-recommends fonts-dejavu-core \
    && rm -rf /var/lib/apt/lists/*
RUN python -m pip install --no-cache-dir "Pillow==12.0.0"
COPY frontend/scripts/social_cards.py ./social_cards.py
COPY frontend/social/ ./content/
COPY frontend/public/latente-logo-3d.png ./logo.png
RUN python social_cards.py --manifest content/queue.json --logo logo.png --output /social-output

FROM node:24-alpine AS build
WORKDIR /frontend
COPY frontend/package*.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
COPY --from=social /social-output/ ./public/instagram/automatico/
# La copia servida por Nginx usa su propio /api. Cloudflare se compila por separado.
RUN npm run build

FROM nginx:1.28-alpine
COPY --from=build /frontend/dist /usr/share/nginx/html
COPY deploy/railway/nginx.conf.template /etc/nginx/latente.conf.template
COPY deploy/railway/start-nginx.sh /usr/local/bin/start-latente
EXPOSE 8080
ENTRYPOINT ["sh", "/usr/local/bin/start-latente"]

