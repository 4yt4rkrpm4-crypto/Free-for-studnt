# F16 Studio AI — Cloudflare setup

This folder contains the first backend API for F16 Personal App Studio.

## What it does
- Provides a protected `POST /api/chat` endpoint.
- Calls Cloudflare Workers AI using the `@cf/google/gemma-4-26b-a4b-it` model.
- Restricts browser requests to the published GitHub Pages origin.
- Requires a secret named `STUDIO_ACCESS_KEY`; the secret must never be committed to GitHub.
- Includes a `GET /health` diagnostic endpoint.

## Deploy from the Cloudflare dashboard (iPhone-friendly)

1. Open https://dash.cloudflare.com/ and choose **Workers & Pages**.
2. Create a Worker named `f16-studio-ai`.
3. Open its code editor and replace the starter code with the contents of `cloudflare/worker.js` from this repository.
4. Deploy the Worker.
5. In the Worker settings, open **Bindings** and add a **Workers AI** binding named exactly `AI`.
6. In **Settings → Variables and Secrets**, add a secret named `STUDIO_ACCESS_KEY`. Use a long random value (at least 32 characters). Do not send it in chat or put it in GitHub.
7. Save/deploy the changes.
8. Open the Worker URL with `/health`. A successful setup returns JSON with `"ok":true` and `"ready":true`.

## Important
- The frontend is not connected yet. The next step after deployment is to add a small connection panel in the studio for the Worker URL and access key, without embedding the key in the public source.
- The current API only answers chat prompts. It does not yet edit project files, run builds, or test applications. Those capabilities will be added in controlled stages.
- Workers AI has usage limits and model availability can change. Check the Cloudflare dashboard for the account's current quota and usage.
- Never publish the access key, paste it into a public issue, or commit it to this repository.
