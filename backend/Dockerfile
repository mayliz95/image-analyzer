# Stage 1: install every dependency and compile TypeScript to JavaScript.
FROM node:26-alpine AS build
WORKDIR /app

COPY package.json package-lock.json .npmrc ./
RUN npm ci

COPY tsconfig.json ./
COPY src ./src
RUN npm run build

# Stage 2: the final image only gets the production dependencies and the compiled code.
FROM node:26-alpine
WORKDIR /app
ENV NODE_ENV=production

COPY package.json package-lock.json .npmrc ./
RUN npm ci --omit=dev

COPY --from=build /app/dist ./dist

# The credentials are never baked into the image: they are passed when the container starts.
USER node
EXPOSE 3000
CMD ["node", "dist/server.js"]
