# flowers — AI flower identification

A static frontend for GitHub Pages plus a Vercel serverless API. Pl@ntNet's API key stays on Vercel and is never sent to the browser.

## Project layout

- `index.html`, `styles.css`, `app.js` — public website (GitHub Pages)
- `server/api/identify.js` — private-key proxy to Pl@ntNet
- `server/api/search.js` — flower-name taxonomy search through GBIF
- `server/package.json` — Vercel Node.js project metadata

## 1. Create the GitHub repository

1. Create a new **public** GitHub repository, for example `flowers`.
2. Upload the root website files: `index.html`, `styles.css`, `app.js`.
3. Upload the `server` folder too. Do not put any real API key in the repository.
4. In GitHub, open **Settings → Pages**.
5. Under Build and deployment, choose **Deploy from a branch**, select `main` and `/ (root)`, then Save.
6. Wait for GitHub Pages to publish the site. Copy its exact URL, for example `https://YOUR-USERNAME.github.io/flowers/`.

## 2. Deploy the serverless API to Vercel

1. Sign in to Vercel using GitHub.
2. Choose **Add New → Project**, import the same `flowers` repository.
3. In project configuration, set **Root Directory** to `server`.
4. Deploy. Vercel will detect the Node.js functions in `server/api`.
5. Open **Project → Settings → Environment Variables**.
6. Add `PLANTNET_API_KEY` with your private key from your Pl@ntNet developer account.
7. Add `FRONTEND_ORIGIN` with the exact GitHub Pages origin, without a trailing slash. Example: `https://YOUR-USERNAME.github.io`.
   - Important: Origin does not include the repository path `/flowers`.
8. Save, then redeploy so the function receives the variables.
9. Copy the Vercel project URL, e.g. `https://flowers-api-yourname.vercel.app`.

## 3. Connect the frontend to Vercel

1. Open `app.js`.
2. At the very top, replace:
   `https://YOUR-VERCEL-PROJECT.vercel.app`
   with your actual Vercel URL. Do not add a trailing slash.
3. Commit and push the change to GitHub.
4. GitHub Pages will publish the updated frontend.

## 4. Keep the key private

- Put the key only in Vercel's `PLANTNET_API_KEY` environment variable.
- Never add the key to `app.js`, HTML, CSS, GitHub Actions logs, screenshots, or a committed `.env` file.
- Do not enable browser/client exposure for this key in Pl@ntNet settings.
- If the key was ever committed or shared publicly, rotate it in your Pl@ntNet account.
- Vercel environment variables are stored separately from source code. Redeploy after changing them.

## 5. Test it

1. Open the GitHub Pages website.
2. Scroll to **What flower is this?**
3. Upload a clear JPG or PNG flower photo (max 10 MB).
4. Press **Identify this flower**.
5. Try the flower-name search too.

The photo is forwarded to Pl@ntNet for identification. This website does not save uploaded photos. Recent identification names and Pl@ntNet reference-image URLs are stored locally in that browser's `localStorage`.

## API details

- Identification: `POST https://my-api.plantnet.org/v2/identify/all`
- Multipart fields: `images` (binary) and `organs=flower`
- API key: `api-key` query parameter added only by the serverless function.
- Name search: GBIF public species-suggest endpoint; it does not use your Pl@ntNet key.

Pl@ntNet's documented image inputs are JPEG and PNG. The UI accepts WEBP for preview but the server will ask the user to select a JPG or PNG for identification.

## Before making it public

This is a starter implementation, not a hardened public service. Add server-side rate limiting (for example, a managed rate-limit store), usage monitoring, and abuse protection before sharing widely. CORS is a browser security control, not authentication: non-browser clients can still call a public serverless endpoint. A public site can consume your Pl@ntNet quota. Consider requiring user sign-in or adding a CAPTCHA and per-user limits.

The free Pl@ntNet plan has a daily quota; check your account's current quota and terms. Identification confidence is a model score, not a guarantee. Users should verify important botanical decisions with a reliable expert/source.

## Troubleshooting

- **“Set your Vercel API URL…”**: update `API_BASE_URL` in `app.js`.
- **403 website origin not allowed**: `FRONTEND_ORIGIN` must exactly match the browser origin, such as `https://YOUR-USERNAME.github.io` (no `/flowers/` and no trailing slash). Redeploy Vercel.
- **Missing API key**: check Vercel → Settings → Environment Variables for `PLANTNET_API_KEY`, then redeploy.
- **401/403 from Pl@ntNet**: verify the key is correct and active.
- **429**: daily quota or request limit reached.
- **Function not found**: confirm Vercel Root Directory is `server`, and that `server/api/identify.js` exists in GitHub.
