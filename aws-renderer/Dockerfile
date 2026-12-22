# AWS Lambda Container Image for 9:16 Short-Form Native Renders (<= 90s)
FROM public.ecr.aws/lambda/nodejs:20

RUN dnf install -y \
    alsa-lib atk cups-libs gtk3 ipa-gothic-fonts libXcomposite libXcursor \
    libXdamage libXext libXi libXrandr libXScrnSaver libXtst pango nss \
    mesa-libgbm tar xz \
    && dnf clean all

WORKDIR ${LAMBDA_TASK_ROOT}

COPY package.json package-lock.json* ./
RUN npm install --legacy-peer-deps --no-audit
RUN ln -sf "${LAMBDA_TASK_ROOT}/node_modules/ffmpeg-static/ffmpeg" /usr/local/bin/ffmpeg
ENV PLAYWRIGHT_BROWSERS_PATH=/ms-playwright
RUN npx playwright install chromium

COPY tsconfig.json next.config.mjs ./
COPY VideoTypes ./VideoTypes
COPY services ./services
COPY lib ./lib
COPY constants ./constants
COPY public ./public
COPY aws-renderer ./aws-renderer
COPY components ./components
COPY video-components ./video-components
COPY Media ./Media
COPY UILibrary ./UILibrary

CMD ["aws-renderer/lambda-handler.handler"]

