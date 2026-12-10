FROM node:24-alpine AS build

WORKDIR /app

COPY package.json package-lock.json ./

RUN npm ci

COPY . .

ARG BUILD_MODE=production

RUN if [ "$BUILD_MODE" = "qa" ]; then \
        npm run build:qa; \
    elif [ "$BUILD_MODE" = "production" ]; then \
        npm run build; \
    else \
        echo "Ambiente no soportado: $BUILD_MODE"; \
        exit 1; \
    fi

FROM nginx:alpine AS runtime

COPY --from=build /app/dist /usr/share/nginx/html

RUN printf '%s\n' \
    'server {' \
    '    listen 8080;' \
    '    server_name _;' \
    '    root /usr/share/nginx/html;' \
    '    index index.html;' \
    '    location / {' \
    '        try_files $uri $uri/ /index.html;' \
    '    }' \
    '    location /assets/ {' \
    '        try_files $uri =404;' \
    '        expires 1y;' \
    '    }' \
    '}' > /etc/nginx/conf.d/default.conf

EXPOSE 8080

CMD ["nginx", "-g", "daemon off;"]