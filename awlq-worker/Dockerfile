# Build context: aws-lab-quest/ (monorepo root)
FROM oven/bun:1 AS deps
WORKDIR /app

# All workspace manifests so bun resolves packages/db as a workspace member
# and installs @prisma/client into packages/db/node_modules (needed for prisma generate)
COPY package.json bun.lock bunfig.toml ./
COPY packages/db/package.json ./packages/db/
COPY awlq-app/package.json ./awlq-app/
COPY awlq-worker/package.json ./awlq-worker/

RUN --mount=type=cache,target=/root/.bun/install/cache \
    bun install

FROM oven/bun:1 AS builder
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/packages/db/node_modules ./packages/db/node_modules
COPY --from=deps /app/awlq-worker/node_modules ./awlq-worker/node_modules

COPY packages/db/ ./packages/db/
COPY awlq-worker/ ./awlq-worker/

ARG DATABASE_URL=postgresql://build:build@localhost/build
ENV DATABASE_URL=$DATABASE_URL

# Generate from packages/db where @prisma/client is installed as a direct dep.
WORKDIR /app
RUN bun packages/db/node_modules/prisma/build/index.js generate \
    --schema=packages/db/prisma/schema.prisma

# Replace the @prisma/client stub with the generated client.
RUN rm -rf awlq-worker/node_modules/@prisma/client && \
    cp -r packages/db/generated/client awlq-worker/node_modules/@prisma/client

# Bundle everything into a single self-contained file.
# @prisma/client and @xenova/transformers are externalized: @prisma/client
# contains WASM/generated types that must load at runtime, and
# @xenova/transformers' onnxruntime-node dependency ships a native .node
# binary that bun's bundler can't inline — it leaves a require() with a path
# relative to node_modules, which breaks unless the real package tree ships
# alongside the bundle (handled below).
# pdf-parse needs the same treatment: it loads its vendored PDF.js build via
# a require() relative to its own package folder (node_modules/pdf-parse/lib/...),
# which breaks once bundled into a single file — copied into the runner below
# alongside its own small deps (debug, node-ensure).
WORKDIR /app/awlq-worker
RUN bun build src/index.ts \
    --outfile dist/index.js \
    --target bun \
    --bundle \
    --external @prisma/client \
    --external @xenova/transformers \
    --external pdf-parse \
    --define 'process.env.NODE_ENV="production"'

# bun's workspace linking resolves @xenova/transformers' dependency tree
# through a content-addressed .bun store: each package's own store entry
# holds symlinks to ITS siblings, one flat level at a time, not a single
# merged tree — onnxruntime-node needs onnxruntime-common from ITS OWN
# entry, sharp needs @img/colour from ITS OWN entry, and so on, each one
# only discoverable by hitting the next "Cannot find module" at runtime.
# Flattening every store entry (deref'd with -L) sidesteps chasing this
# chain by hand — some unrelated packages come along for the ride, but
# disk space on the target host isn't the constraint here.
WORKDIR /app
RUN mkdir -p /app/xenova-deps && \
    for d in node_modules/.bun/*/node_modules; do cp -rL "$d"/. /app/xenova-deps/; done

FROM oven/bun:1 AS runner
WORKDIR /app

ENV NODE_ENV=production

# LSF-2026-205: run as an unprivileged user, not the image default (root).
# Debian's useradd/groupadd (not Alpine's busybox addgroup/adduser) — the
# base image switched to glibc (oven/bun:1) because onnxruntime-node's
# native binary is glibc-linked and can't load under musl/Alpine.
RUN groupadd -r app && useradd -r -g app app

# Bundle is one file; @prisma/client and the flattened @xenova/transformers
# tree (incl. onnxruntime-node's native binary) are the only node_modules
# content that must survive into the runner.
#
# xenova-deps is copied FIRST: the .bun store has other @prisma/client
# entries (different resolution contexts) mixed in with everything else
# it flattened, and those are stub/incomplete clients missing the actual
# generated .prisma/client/default file. The real generated client,
# copied last, must win the overlap.
COPY --from=builder --chown=app:app /app/awlq-worker/dist/index.js ./dist/index.js
COPY --from=builder --chown=app:app /app/xenova-deps/ ./node_modules/
COPY --from=builder --chown=app:app /app/awlq-worker/node_modules/@prisma/client ./node_modules/@prisma/client
COPY --from=builder --chown=app:app /app/packages/db/node_modules/@prisma/client-runtime-utils ./node_modules/@prisma/client-runtime-utils
COPY --from=builder --chown=app:app /app/awlq-worker/node_modules/pdf-parse ./node_modules/pdf-parse
COPY --from=builder --chown=app:app /app/awlq-worker/node_modules/debug ./node_modules/debug
COPY --from=builder --chown=app:app /app/awlq-worker/node_modules/node-ensure ./node_modules/node-ensure

USER app
CMD ["bun", "dist/index.js"]
