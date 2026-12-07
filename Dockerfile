FROM node:24-bookworm-slim
ENV NODE_ENV=production HOST=0.0.0.0 PORT=4173 ADENLY_DB=/data/adenly.sqlite
WORKDIR /app
COPY --chown=node:node package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force
COPY --chown=node:node server ./server
COPY --chown=node:node backend ./backend
COPY --chown=node:node worker ./worker
COPY --chown=node:node drizzle ./drizzle
COPY --chown=node:node dist ./dist
COPY --chown=node:node scripts/backup-db.mjs ./scripts/backup-db.mjs
COPY --chown=node:node scripts/sqlite-to-pg.mjs ./scripts/sqlite-to-pg.mjs
RUN mkdir /data && chown node:node /data
USER node
EXPOSE 4173
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server/container-start.mjs"]
