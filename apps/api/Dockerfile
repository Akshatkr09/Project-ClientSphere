FROM node:22-alpine
WORKDIR /workspace
COPY package.json ./package.json
COPY apps/api/package.json ./apps/api/package.json
COPY apps/web/package.json ./apps/web/package.json
RUN npm install
COPY apps/api ./apps/api
COPY apps/web ./apps/web
RUN npx prisma generate --schema apps/api/prisma/schema.prisma && npm run build -w @clientsphere/api
EXPOSE 4000
CMD ["npm", "run", "start", "-w", "@clientsphere/api"]
