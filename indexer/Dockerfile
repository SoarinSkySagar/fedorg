FROM node:20-slim AS deps

WORKDIR /app

RUN npm install -g pnpm@9.15.4

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile --prod


FROM node:20-slim AS codegen

WORKDIR /app

RUN npm install -g pnpm@9.15.4

COPY package.json pnpm-lock.yaml ./
COPY --from=deps /app/node_modules ./node_modules
COPY . .

RUN pnpm ponder codegen


FROM node:20-slim

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=42069

COPY --from=codegen /app/node_modules ./node_modules
COPY --from=codegen /app/ponder.config.ts /app/ponder.schema.ts ./
COPY --from=codegen /app/src ./src
COPY --from=codegen /app/abis ./abis
COPY --from=codegen /app/package.json ./

EXPOSE ${PORT}

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
    CMD node -e "require('http').get('http://localhost:'+process.env.PORT,r=>process.exit(r.statusCode===200?0:1)).on('error',()=>process.exit(1))"

CMD ["pnpm", "ponder", "start"]
