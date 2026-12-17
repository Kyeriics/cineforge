# CineForge

A private, local-first film and series planning studio built as an installable web app.

## Current features
- Create and manage film, series and short-form productions
- Plan seasons, episodes and episode status
- Maintain character and location continuity notes
- Draft story development, season arcs, episode outlines, screenplay scenes, dialogue and continuity reviews with the AI Writer (requires a separately deployed private gateway)
- Import reference images, video and audio into the local media library
- Export and restore a JSON backup containing projects and imported media
- Responsive layout and PWA manifest/service worker foundation

## Run locally
1. Install Node.js (LTS).
2. Open this folder in a terminal.
3. Run `npm install`.
4. Run `npm run dev` and open the local address shown in the terminal.

## Build
Run `npm run build`. The deployable site is written to `dist/`.

## Deploy to GitHub Pages
This project uses a relative Vite base path so it can be hosted from a repository subpath. Build the project and publish the contents of `dist/` using GitHub Pages (or a GitHub Actions Pages workflow).

## Data and privacy
Projects and imported media are stored in IndexedDB in the browser on the current device. This is not cloud sync. Use Settings → Export backup regularly. A backup may be large because it includes imported media. Importing a backup merges records by ID; it does not delete existing records.

AI writing uses an optional Cloudflare Worker gateway. See `worker/README.md` for setup. The OpenAI API key belongs in Worker Secrets, never in browser code or GitHub source. API usage is billed separately from ChatGPT. AI video generation is not connected yet and will require a separate compatible provider, usage-cost review and secure server-side integration.

## Important limitations
- Browser storage can be cleared by the browser or operating system; backups are essential.
- Local browser data does not automatically sync between iPhone and PC.
- The PWA install experience and offline caching should be tested on the final HTTPS deployment.
