FROM python:3.13-slim AS social
WORKDIR /social
RUN apt-get update && apt-get install -y --no-install-recommends fonts-dejavu-core \
    && rm -rf /var/lib/apt/lists/*
RUN python -m pip install --no-cache-dir "Pillow==13.0.0"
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
# Las pruebas corren aca, sin gastar minutos de GitHub Actions: si una falla, Railway conserva
# la version anterior. Tres de ellas leen archivos que estan fuera de frontend/.
COPY deploy/railway/nginx.conf.template /deploy/railway/nginx.conf.template
COPY deploy/cloudflare/ /deploy/cloudflare/
COPY scripts/check_adsense_public.py /scripts/check_adsense_public.py
RUN npm test
# La copia servida por Nginx usa su propio /api. Cloudflare se compila por separado.
RUN NEWS_SCHEDULE=/frontend/news-schedule.tsv npm run build
RUN node scripts/build-search-notification.mjs

FROM nginx:1.28-alpine
RUN apk add --no-cache curl
COPY --from=build /frontend/dist /usr/share/nginx/html
COPY --from=build /frontend/news-schedule.tsv /etc/nginx/news-schedule.tsv
COPY frontend/scripts/notas/news-window.sh /usr/local/bin/news-window
COPY --from=build /frontend/indexnow-payload.json /etc/nginx/indexnow-payload.json
COPY --from=build /frontend/indexnow-count.txt /etc/nginx/indexnow-count.txt
COPY deploy/railway/nginx.conf.template /etc/nginx/latente.conf.template
COPY deploy/railway/start-nginx.sh /usr/local/bin/start-latente
COPY deploy/railway/notify-search.sh /usr/local/bin/notify-search
RUN chown -R nginx:nginx /etc/nginx /var/cache/nginx
USER nginx
EXPOSE 8080
ENTRYPOINT ["sh", "/usr/local/bin/start-latente"]


