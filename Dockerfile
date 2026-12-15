# Tracker druku 3D — obraz Dockera. Bez zewnętrznych pakietów: Node 24 z wbudowanym SQLite.
FROM node:24-alpine
ENV NODE_ENV=production \
    NODE_NO_WARNINGS=1 \
    TZ=UTC \
    HOST=0.0.0.0 \
    PORT=8787 \
    DATA_DIR=/data \
    GCODE_DIR=/gcode
RUN apk add --no-cache tzdata
WORKDIR /app
COPY server.js ./
COPY lib ./lib
COPY public ./public
VOLUME /data
EXPOSE 8787
HEALTHCHECK --interval=60s --timeout=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8787/api/me >/dev/null 2>&1 || exit 1
CMD ["node", "server.js"]
