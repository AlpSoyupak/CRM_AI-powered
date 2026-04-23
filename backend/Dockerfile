FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
COPY prisma ./prisma/

RUN npm ci

COPY tsconfig.json ./
COPY src ./src/

RUN npm run build

# ─── Production image ─────────────────────────────────────────────────────────
FROM node:20-alpine

WORKDIR /app

RUN apk add --no-cache dumb-init openssl

COPY package*.json ./
COPY prisma ./prisma/

RUN npm ci --omit=dev && npm run postinstall

COPY --from=builder /app/dist ./dist

RUN mkdir -p uploads

COPY entrypoint.sh ./
RUN chmod +x entrypoint.sh

EXPOSE 3001

ENTRYPOINT ["dumb-init", "--"]
CMD ["./entrypoint.sh"]
