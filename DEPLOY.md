# Hosting this application

You deploy **two pieces** (plus MongoDB):

1. **API** — Node/Express (`server/`) — must stay running 24/7.
2. **Website** — static files from `client/` after `npm run build`.
3. **MongoDB** — easiest: [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) free tier; copy the connection string.

---

## Step 1: MongoDB Atlas

1. Create a project and a **M0** cluster.
2. **Database Access** → add a database user (username + password).
3. **Network Access** → add IP `0.0.0.0/0` (allow from anywhere) *or* your host’s IPs only (stricter).
4. **Connect** → Drivers → copy the URI. Replace `<password>` with your user’s password.  
   Example: `mongodb+srv://user:pass@cluster0.xxxxx.mongodb.net/academic_authenticity?retryWrites=true&w=majority`

---

## Step 2: Deploy the API (backend)

Pick any Node host (examples: [Render](https://render.com), [Railway](https://railway.app), [Fly.io](https://fly.io), a VPS with PM2).

### Environment variables (production)

Set these on the **server** host (not in Git):

| Variable | Purpose |
|----------|---------|
| `MONGO_URI` | Atlas connection string from Step 1 |
| `JWT_SECRET` | Long random string (e.g. run `openssl rand -hex 32` on your machine) |
| `CLIENT_URL` | **Public URL of your website** where the React app is served, **no trailing slash** (e.g. `https://verify.yourschool.edu`) — used for **QR codes** and CORS |
| `PORT` | Often set automatically by the host (e.g. `10000`); use whatever the platform assigns |
| `MAX_FILE_MB` | Optional; raise if you upload large videos (default 10) |
| `CORS_ORIGIN` | Set to `strict` so only `CLIENT_URL` may call the API (recommended once URLs are final) |

**Start command:** from repo root context, run the server entry, e.g.:

```bash
cd server && npm install && npm start
```

Or set **Root directory** to `server`, **Build** `npm install`, **Start** `npm start`.

**Health check path:** `/health` (should return JSON with `"ok": true`).

**Custom domain (optional):** e.g. `https://api.yourschool.edu` — note that URL; you need it for the next step.

---

## Step 3: Build and deploy the website (frontend)

`VITE_API_URL` is **baked in at build time**. You must set it **before** running `npm run build`.

1. In `client/.env` or your host’s **build environment**, set (example):

   ```env
   VITE_API_URL=https://api.yourschool.edu
   ```

   Use your **real public API URL** (HTTPS, no trailing slash).

2. Build locally or in CI:

   ```bash
   cd client
   npm install
   npm run build
   ```

3. Upload **`client/dist`** to any static host: **Vercel**, **Netlify**, **Cloudflare Pages**, **GitHub Pages**, or serve it from **Nginx** on the same VPS as the API.

### Same-origin setup (advanced)

If you put the API and static site on the **same origin** (e.g. Nginx: `/` → `dist`, `/auth` `/upload` `/verify` → Node), you can build with **empty** `VITE_API_URL` and relative paths will work — then set `CLIENT_URL` to that same origin.

---

## Step 4: Checklist before going live

- [ ] Atlas user + network access working; `MONGO_URI` correct.
- [ ] `JWT_SECRET` is long and unique; never committed to Git.
- [ ] `CLIENT_URL` matches the **exact** URL users open in the browser (scheme + host, no trailing `/`).
- [ ] `VITE_API_URL` matches the **exact** public API base URL used in the built site.
- [ ] Open `https://your-api/health` — should be `200` and `instituteAuth: true`.
- [ ] From the live site: **Institute sign up** works (no CORS errors in browser devtools).
- [ ] Register a file → QR / link should point at your **`CLIENT_URL`/verify/...**.

---

## HTTPS

Use **HTTPS** everywhere in production (hosting platforms usually provide certificates). Mixed HTTP/HTTPS often breaks API calls from the browser.

---

## Troubleshooting

| Problem | What to check |
|---------|----------------|
| CORS errors | `CLIENT_URL` must match the site origin. Try `CORS_ORIGIN=strict` only after URLs match. |
| “Cannot connect to API” | `VITE_API_URL` wrong or site rebuilt without it. Rebuild client after changing env. |
| QR links wrong | `CLIENT_URL` on the **server** must be the public site URL. |
| 401 on upload | Token stored in browser; API domain must be the same one the SPA calls (or cookies if you later add them). |

For more API detail, see `README.md`.
