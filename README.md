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


## CineForge Intelligence — local AI (Windows)

CineForge can connect to a local Ollama model without an AI API subscription.

1. Install Node.js 20 or newer and Ollama for Windows.
2. Download a model in PowerShell if you have not already: `ollama run qwen3:8b`.
3. In a second PowerShell window, clone this repository (or update your existing copy), enter the project folder, and run `npm run ai:local`.
4. Keep that window open. The bridge prints a one-time private access code each time it starts.
5. Open CineForge on the same Windows PC. In Settings, set the AI gateway URL to `http://127.0.0.1:8788/generate` and paste the printed code into the private access code field.
6. Save settings, open a production, choose AI Writer, and generate a draft.

The bridge listens only on `127.0.0.1` (this PC), accepts requests from the official GitHub Pages origin, and checks a random access code. It forwards prompts to Ollama on the same PC. Your prompts are processed locally by Ollama; they are not sent to OpenAI by this bridge. Keep the terminal window open while using the local AI.

**iPhone note:** this first connection is for CineForge running in a browser on the same Windows PC as Ollama. An iPhone cannot reach the PC's `127.0.0.1`. A separate private-network connection will be needed for iPhone access; do not expose the bridge directly to the public internet.

The local model uses your PC's resources and may respond more slowly to large requests. Video generation is not included in this text-AI bridge.
