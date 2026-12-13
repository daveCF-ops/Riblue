FROM node:24-alpine
WORKDIR /app
COPY Backend/package*.json ./
RUN npm ci --omit=dev
COPY Backend/app.mjs Backend/server.mjs ./
COPY Backend/config ./config
COPY Backend/controllers ./controllers
COPY Backend/database/preparar.mjs Backend/database/schema.sql ./database/
COPY Backend/middlewares ./middlewares
COPY Backend/repositories ./repositories
COPY Backend/routes ./routes
COPY Backend/services ./services
COPY Backend/validations ./validations
USER node
EXPOSE 3001
CMD ["node", "server.mjs"]
