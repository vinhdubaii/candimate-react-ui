# Candimate web (React)

Vite + React + TypeScript + [glisse](https://github.com/0kzh/glisse) (Liquid Glass components).

The site's data and static files stay at the repo root. `scripts/sync-static.mjs` copies them
into `public/` before every `dev` and `build` (the copies are git-ignored), so you keep editing
`data/`, `themes/`, `welcome.html` and so on where they are.

## Commands

```bash
cd web
npm install
npm run dev      # local dev server
npm run build    # sync static files, type-check, build into web/dist
npm run preview  # serve web/dist
```

`npm run dev` does not run Cloudflare Pages Functions, so the Turnstile check on `welcome.html`
(`/api/verify-turnstile`) and the auth middleware don't run there. Use `wrangler pages dev web/dist`
from the repo root to try the whole thing.

## Deploying on Cloudflare Pages

- Build command: `cd web && npm ci && npm run build`
- Build output directory: `web/dist`
- Root directory: the repo root, so `functions/` is still picked up.
- Environment variables stay as they are (`SUPABASE_URL`, `SUPABASE_ANON_KEY`).

Pages answers unknown paths such as `/albums/<id>` with `index.html`, which is what the app's router needs.

## Pages

- `/welcome.html` is the original static login page (Turnstile + Google sign-in), unchanged.
- Everything else is the React app. Signing in on `welcome.html` stores the Supabase session that the app reads.
