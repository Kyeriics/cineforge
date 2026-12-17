# CineForge AI Gateway (Cloudflare Worker)

This small server-side gateway keeps the OpenAI API key out of the public GitHub Pages app.

## Before you start

- A Cloudflare account.
- An OpenAI API account with API billing enabled.
- An OpenAI API key. Do not commit it to GitHub or paste it into CineForge Settings.
- A private access code you create yourself (use a long random value).

API usage is billed separately from a ChatGPT subscription. Check current model pricing before enabling requests: https://platform.openai.com/pricing

## Deploy with the Cloudflare dashboard

1. Sign in to Cloudflare and open **Workers & Pages**.
2. Create a Worker named `cineforge-ai-gateway`.
3. Open its code editor and replace the starter code with the contents of `worker/index.js` from this repository.
4. In the Worker settings, open **Variables and Secrets**.
5. Add these plain-text variables:
   - `APP_ORIGIN` = `https://kyeriics.github.io`
   - `OPENAI_MODEL` = `gpt-6-luna`
6. Add these as **Secrets** (not plain-text variables):
   - `OPENAI_API_KEY` = your OpenAI API key
   - `CINEFORGE_ACCESS_CODE` = a long private access code you create
7. Save and deploy the Worker. Copy its HTTPS workers.dev URL.

## Connect CineForge

1. Open CineForge at https://kyeriics.github.io/cineforge/
2. Open **Settings**.
3. Paste the Worker URL into **AI gateway URL**.
4. Paste the private access code into **Private access code**.
5. Select **Save AI settings**.
6. Open a production and choose **AI Writer**.

Never put your OpenAI API key in the browser app, GitHub source files, or chat messages.

## Privacy and cost

CineForge sends the current production context and your instructions to this Worker when you request a draft. The Worker forwards that text to the OpenAI Responses API. The Worker uses `store: false`, but requests are still processed by the provider under the applicable API terms and data policies. Do not send material you are not comfortable processing through the provider.

Each generation can incur API charges. Keep prompts focused, review pricing, and monitor usage in your API account. The starter Worker limits each prompt to 24,000 characters and each response to 3,000 output tokens. The access code is a basic private gate, not a full user authentication system; do not share your Worker URL and access code. For stronger protection, add Cloudflare rate limiting or an authenticated access layer before wider use.

## Model

The default is `gpt-6-luna` to keep writing requests relatively economical. You can change `OPENAI_MODEL` in the Worker variables if you choose another model available to your API account.
