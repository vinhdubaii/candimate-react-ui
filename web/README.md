# Candimate web (React)

Vite + React + TypeScript. The look is plain black and white, modelled on Pinterest: a thin icon rail
and a search bar on desktop, a floating tab bar on phones. [glisse](https://github.com/0kzh/glisse)
(Liquid Glass) is used for just two things, the search field and the phone tab bar, because glass on
every card was slow.

The site's data and static files stay at the repo root. `scripts/sync-static.mjs` copies them
into `public/` before every `dev` and `build` (the copies are git-ignored), so you keep editing
`data/`, `welcome.html` and so on where they are.

## Commands

```bash
cd web
npm install
npm run dev      # local dev server
npm run build    # sync static files, type-check, build into web/dist
npm run preview  # serve web/dist
npm run lint     # oxlint
```

`npm run dev` does not run Cloudflare Pages Functions, so the Turnstile check on `welcome.html`
(`/api/verify-turnstile`) and the auth middleware don't run there. Use `wrangler pages dev web/dist`
from the repo root to try the whole thing.

## Photo sizes and the grid

Each photo in `data/` may carry `w` and `h`, so the grid knows its shape before downloading it.
`npm run build` fills in missing ones on the build's copy (`scripts/add-sizes.mjs`). To save them into
the repo instead, run `npm run sizes` and commit `data/`; later builds then have nothing to fetch.

The grid (`src/components/Gallery.tsx`) has at most 4 columns, adds 40 cards at a time as you scroll,
and asks Cloudinary for a 400px or 800px copy of each photo.

## Deploying on Cloudflare Pages

- Build command: `cd web && npm ci && npm run build`
- Build output directory: `web/dist`
- Root directory: the repo root, so `functions/` is still picked up.
- Environment variables stay as they are (`SUPABASE_URL`, `SUPABASE_ANON_KEY`).

Pages answers unknown paths such as `/albums/<id>` with `index.html`, which is what the app's router needs.

## Pages

| Route | What it is |
| --- | --- |
| `/welcome.html` | The original static login page (Turnstile + Google sign-in), unchanged. |
| `/` | Home: every photo in one random order. |
| `/search` | Search and Albums in one place. Empty field: the list of albums. Typing: photos matching by name (`?q=`). |
| `/albums/:id` | One album. `/albums` redirects to `/search`. |
| `/pin/:id` | One photo: likes, comments and related photos. `:id` is the Cloudinary public id. Tapping a photo anywhere comes here. |
| `/saved` | Saved photos, newest first. On phones this is the Account tab. |
| `/settings`, `/settings/display` | Profile (read-only, from Google) and display settings (theme: light / dark / auto, performance saver). |

Signing in on `welcome.html` stores the Supabase session that the app reads.

## Layout

- **Desktop (768px and up)**: `Rail` on the left (home, search, slideshow, upload, saved, and a gear that opens `SettingsFlyout`), `TopBar` with the search field and account menu.
- **Phones**: `MobileTabs` (home, search, account) at the bottom, hidden on the pin page; the search field sits at the top of `/search`.
- **Theme**: tokens in `src/index.css` (`--bg`, `--fg`, `--surface`...), chosen by `data-theme` on `<html>`. `SettingsContext` resolves "auto" against the device.

## Pin page, lightbox, likes and comments

- The pin page is `src/routes/PinView.tsx`. The lightbox opens only from its ⤢ button: `Lightbox.tsx` on desktop,
  `TouchLightbox.tsx` on phones (swipe sideways, down to close, up for comments, pinch or double tap to zoom).
- Scroll position per history entry is handled in `src/lib/useScrollMemory.ts`.
- Likes and comments go straight to Supabase (`src/social/`). Run `supabase/tim-va-comment.sql` once in the
  Supabase SQL Editor; Row Level Security does the protection. "Lưu" is separate and stays in this browser.

## Music player (paused)

The music player is switched off for now but its code is still here: `src/music/MusicContext.tsx`,
`src/panels/MusicPanel.tsx`, `src/panels/PanelsContext.tsx`, `src/components/ResponsivePanel.tsx`.
Nothing mounts it, so no audio element is created. The steps to bring it back are in the comment above
`MusicProvider`.
