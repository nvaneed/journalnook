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

## Deploy to Cloudflare Pages

1. **Build**:
   ```sh
   npm run build
   ```

2. **Deploy** (use Wrangler):
   ```sh
   npx wrangler pages deploy build --project-name=journalnook
   ```

3. **Set required secrets** in the Cloudflare Pages dashboard (Settings → Environment variables) or via Wrangler:
   ```sh
   npx wrangler pages secret put DATABASE_URL --project-name=journalnook
   npx wrangler pages secret put LOGIN_ID --project-name=journalnook
   npx wrangler pages secret put LOGIN_PASSWORD --project-name=journalnook
   ```
   - `DATABASE_URL`: your Neon Postgres connection string (e.g., `postgresql://user:pass@host/db?sslmode=require`)
   - `LOGIN_ID`: login username (default: `admin`)
   - `LOGIN_PASSWORD`: login password (default: `password`)

4. **Redeploy** after setting secrets:
   ```sh
   npx wrangler pages deploy build --project-name=journalnook
   ```

**Common 404 fix**: If `/api/journal` returns 404, the `DATABASE_URL` secret is missing or the worker wasn't redeployed after setting it. Set the secret and redeploy.

## Source

The React components in `src/` render the login, navigation, Today dashboard, journal, habit tracker, and workspace sections. The components share the existing journal actions in `app.js`, notebook and block-editor code, and cloud synchronization in `cloud.js`. The Worker in `_worker.js` handles authentication, private data access, and the Neon Postgres connection. `scripts/build.mjs` bundles the Worker and the React UI into `build/`.