FROM node:24-slim

WORKDIR /app
ENV NODE_ENV=production

COPY package.json skillproof.config.json ./
COPY src ./src

USER node

EXPOSE 8000
CMD ["node", "--experimental-strip-types", "--disable-warning=ExperimentalWarning", "src/server.ts"]
