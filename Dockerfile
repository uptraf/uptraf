# MCP server over stdio: docker run -i --rm -e UPTRAF_API_KEY=ut_live_... uptraf-mcp
FROM node:24-alpine
WORKDIR /app
COPY package.json package-lock.json tsconfig.base.json ./
COPY js js
COPY mcp mcp
RUN npm ci && npm run build && npm prune --omit=dev
ENTRYPOINT ["node", "mcp/dist/index.js"]
