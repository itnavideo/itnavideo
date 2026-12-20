# AWS Lambda Container Image for 9:16 Short-Form Native Renders (<= 90s)
FROM public.ecr.aws/lambda/nodejs:20

RUN dnf install -y \
    alsa-lib atk cups-libs gtk3 ipa-gothic-fonts libXcomposite libXcursor \
    libXdamage libXext libXi libXrandr libXScrnSaver libXtst pango nss \
    mesa-libgbm ffmpeg tar xz \
    && dnf clean all

WORKDIR ${LAMBDA_TASK_ROOT}

COPY package.json package-lock.json* ./
RUN npm install --legacy-peer-deps --no-audit
RUN npx playwright install chromium

COPY tsconfig.json next.config.mjs ./
COPY remotion ./remotion
COPY services ./services
COPY lib ./lib
COPY constants ./constants
COPY public ./public
COPY aws-renderer ./aws-renderer

CMD ["aws-renderer/lambda-handler.handler"]

