# Isolated Google Cloud Run Job Renderer for 16:9 Long-Form Videos (up to 5 min)
FROM node:20-bookworm-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
    ffmpeg \
    ca-certificates \
    fonts-liberation \
    libasound2 \
    libatk-bridge2.0-0 \
    libatk1.0-0 \
    libc6 \
    libcairo2 \
    libcups2 \
    libdbus-1-3 \
    libdrm2 \
    libexpat1 \
    libfontconfig1 \
    libgbm1 \
    libgcc1 \
    libglib2.0-0 \
    libgtk-3-0 \
    libnspr4 \
    libnss3 \
    libpango-1.0-0 \
    libpangocairo-1.0-0 \
    libstdc++6 \
    libx11-6 \
    libx11-xcb1 \
    libxcb1 \
    libxcomposite1 \
    libxcursor1 \
    libxdamage1 \
    libxext6 \
    libxfixes3 \
    libxi6 \
    libxrandr2 \
    libxrender1 \
    libxss1 \
    libxtst6 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm install --legacy-peer-deps --no-audit
RUN npx playwright install chromium

COPY tsconfig.json next.config.mjs ./
COPY VideoTypes ./VideoTypes
COPY services ./services
COPY lib ./lib
COPY constants ./constants
COPY public ./public
COPY gcp-renderer ./gcp-renderer
COPY components ./components
COPY video-components ./video-components
COPY Media ./Media
COPY html-hub ./html-hub
COPY svg-hub ./svg-hub

ENV NODE_OPTIONS="--max-old-space-size=6144"
ENV NODE_ENV=production
CMD ["node", "gcp-renderer/render-worker.mjs"]

