# Single-stage image: includes Prisma CLI (migrate deploy) and tsx (seed execution)
# in the runtime, per project requirement that the Docker runtime supports
# migrations and documented seed execution. Image size is an accepted trade-off.
FROM node:22-alpine

WORKDIR /app

ENV NEXT_TELEMETRY_DISABLED=1

COPY package.json package-lock.json ./
RUN npm ci

COPY prisma ./prisma
RUN npx prisma generate

COPY . .
RUN npm run build

EXPOSE 3000

# Apply pending migrations on startup (idempotent, non-destructive).
# Seeding is intentionally NOT automatic; run: docker compose exec app npm run db:seed
CMD ["sh", "-c", "npx prisma migrate deploy && npm run start"]
