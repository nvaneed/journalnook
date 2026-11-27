# Daybook

A personal journal built with React, esbuild, and a Cloudflare Pages Worker. A Neon Postgres database stores journal data, attachments, and sessions.

## Run locally

Use Node.js 22.12 or later from the project directory.

```sh
npm ci
npm run dev
```

Open the local address printed by Wrangler. The first run creates a private `.dev.vars` file with the local login `admin` / `password`. Add your Neon connection string to `.dev.vars`:

```sh
DATABASE_URL=postgresql://user:password@host/database?sslmode=require
```

Changes to JSX, styles, and the journal scripts rebuild while the server is running.

## Deploy

Run `npm run build` and upload the contents of `build/` to Cloudflare Pages. For a new Pages project, set the production secrets `DATABASE_URL`, `LOGIN_ID`, and `LOGIN_PASSWORD` in the Pages project settings, then redeploy. If `LOGIN_ID` and `LOGIN_PASSWORD` are not set, the login is `admin` / `password`.

## Source

The React components in `src/` render the login, navigation, Today dashboard, journal, habit tracker, and workspace sections. The components share the existing journal actions in `app.js`, notebook and block-editor code, and cloud synchronization in `cloud.js`. The Worker in `_worker.js` handles authentication, private data access, and the Neon Postgres connection. `scripts/build.mjs` bundles the Worker and the React UI into `build/`.
