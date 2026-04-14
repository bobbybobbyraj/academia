# Free hosting — full guidelines

**First-time deploy, click-by-click:** start with **[STEP-BY-STEP-DEPLOY.md](./STEP-BY-STEP-DEPLOY.md)** (GitHub → MongoDB Atlas → Render → tests). Use this page for overview and extras.

---

This project has **three parts** you must host (only the first two have “always free” tiers that fit this app well):

| Part | Role | Typical free host |
|------|------|---------------------|
| **1. Database** | Stores registrations and institute accounts | **MongoDB Atlas** (M0 free cluster) |
| **2. API** | Node.js + Express (`server/`) | **Render** Web Service (free), or Railway/Fly with credits |
| **3. Website** | Built React app (`client/dist`) | **Render** Static Site, **Vercel**, or **Netlify** (all have free static hosting) |

**This repo includes a Render Blueprint:** [`render.yaml`](./render.yaml) — API + static site in one flow.  
**Render-only steps:** [DEPLOY-RENDER.md](./DEPLOY-RENDER.md)  
**General hosting concepts:** [DEPLOY.md](./DEPLOY.md)

---

## 1. Before you start (checklist)

- [ ] A **GitHub** or **GitLab** account (free) — you will connect the repo to the host.
- [ ] The project pushed to a **repository** (Render/Vercel/Netlify deploy from Git).
- [ ] A **computer with terminal** (optional) to generate `JWT_SECRET` — e.g. `openssl rand -hex 32` on Mac/Linux, or use an online random string generator (256-bit) if you trust it.

**Do not commit secrets.** Put `MONGO_URI`, `JWT_SECRET`, and production `CLIENT_URL` only in each host’s **Environment variables** UI.

---

## 2. MongoDB Atlas (free) — step by step

1. Go to **[mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas)** → sign up / log in.
2. **Create a project** (any name).
3. **Create a cluster** → choose the **FREE (M0)** tier → pick a region close to your API (e.g. same as Render `oregon`).
4. **Database Access** → **Add New Database User**  
   - Authentication: Password  
   - Save **username** and **password** (you need them in the URI).
5. **Network Access** → **Add IP Address**  
   - For easiest setup with **Render free** (changing IPs): add **`0.0.0.0/0`** (allow from anywhere).  
   - Tighter security later: restrict to known IPs or use Atlas Private Endpoint (paid).
6. **Database** → **Connect** → **Drivers** → copy the **connection string** (SRV).  
   - Replace `<password>` with your user’s password (URL-encode special characters in the password if needed).  
   - Example suffix: `...mongodb.net/academic_authenticity?retryWrites=true&w=majority`  
   - This full string is your **`MONGO_URI`**.

---

## 3. Recommended free stack: **Render (API + website) + Atlas (DB)**

### Why this combo

- **$0** for learning and low traffic.  
- One dashboard for API + static site.  
- This repo already defines both services in **`render.yaml`**.

### Limits you should know

| Limit | What it means |
|--------|----------------|
| **Render free Web Service sleeps** | After ~15 minutes without requests, the API **spins down**. The next request can take **~30–60 seconds** while it wakes. |
| **Atlas M0** | Small storage and throughput — fine for demos and pilots. |
| **Build time** | First deploy can take several minutes. |

### Deploy with Render Blueprint (short list)

1. Push this repository to **GitHub** or **GitLab**.
2. **[Render Dashboard](https://dashboard.render.com)** → **New** → **Blueprint**.
3. Connect the repo and branch (e.g. `main`). Confirm **`render.yaml`** is detected.
4. When Render asks for environment variables, set:
   - **`MONGO_URI`** — Atlas string from section 2.  
   - **`JWT_SECRET`** — long random string (≥ 16 characters; 32+ hex bytes is good).  
   - **`CLIENT_URL`** — after the site is live, set to your **exact public website URL** (HTTPS, **no** trailing slash), e.g. `https://academic-authenticity-web.onrender.com`. You can use a placeholder for the very first deploy, then **update and redeploy** the API once you copy the real static URL.
5. Wait until **both** services show **Live**.
6. Copy the **static site** URL → set **`CLIENT_URL`** on the **API** service → **Save** (API redeploys).

**Detailed clicks, manual non-Blueprint setup, and health checks:** [DEPLOY-RENDER.md](./DEPLOY-RENDER.md).

### After deploy — verify

| Step | What to do |
|------|------------|
| 1 | Open `https://<your-api-service>.onrender.com/health` — expect JSON with `"ok": true` and `"instituteAuth": true`. |
| 2 | Open your **website URL** in the browser. |
| 3 | **Institute sign up** → create a test account. |
| 4 | **Register a document** (small PDF). |
| 5 | **Check a document** (public page) with the same file or the verification number. |
| 6 | Confirm QR / link uses your **`CLIENT_URL`** domain (not localhost). |

---

## 4. Alternative free layouts

### A. API on Render + website on **Vercel** (free)

1. Deploy **API** on Render (Web Service, `server/`) — same env vars as above; note the API URL `https://….onrender.com`.
2. **[vercel.com](https://vercel.com)** → New Project → import repo.  
   - **Root Directory:** `client`  
   - **Framework Preset:** Vite  
   - **Environment variable:** `VITE_API_URL` = your Render API URL (no trailing slash).  
3. Deploy. Set **`CLIENT_URL`** on the API to your **Vercel** URL (e.g. `https://your-app.vercel.app`).
4. **Redeploy** the API after changing `CLIENT_URL` if QR/CORS misbehave.

### B. API on Render + website on **Netlify** (free)

Same as Vercel: connect repo, base directory `client`, build `npm run build`, publish `dist`, set **`VITE_API_URL`** in Netlify UI, set API **`CLIENT_URL`** to the Netlify URL.

### C. Database only on Atlas; API elsewhere

Any host that runs **Node 18+** and supports **environment variables** can run `server/` (`npm install` + `npm start`). Free tiers change often — read the provider’s current docs.

---

## 5. Environment variables — master reference

### API (`server/`) — set on Render (or your Node host)

| Variable | Required | Example / notes |
|----------|----------|------------------|
| `MONGO_URI` | Yes | Atlas SRV connection string |
| `JWT_SECRET` | Yes | Long random secret; **never** commit |
| `CLIENT_URL` | Yes | **Public URL of the React site** — QR codes & CORS; no trailing `/` |
| `PORT` | Often auto | Render sets this; your code already uses `process.env.PORT` |
| `NODE_VERSION` | Recommended | `20` on Render |
| `MAX_FILE_MB` | No | Default 10; increase for large videos |
| `BULK_MAX_FILES` | No | Default 50; max 200 in code |
| `CORS_ORIGIN` | No | Set to `strict` once `CLIENT_URL` is final to lock CORS |

### Website (`client/`) — at **build time** (Vite)

| Variable | Required in production | Notes |
|----------|------------------------|--------|
| `VITE_API_URL` | Yes (for separate API host) | Full public API URL, HTTPS, **no** trailing slash. **Rebuild** the site if you change it. |

On **Render Blueprint** in this repo, `VITE_API_URL` is filled from the API’s `RENDER_EXTERNAL_URL` automatically for the static service.

---

## 6. Security guidelines (free tier still matters)

- Use **HTTPS** URLs only in production (`https://…`).  
- **Never** push `.env` files with real secrets to Git (`.gitignore` should keep them out).  
- Use a **strong** `JWT_SECRET` unique to this project.  
- **Atlas:** use a strong database password; restrict network access when you no longer need `0.0.0.0/0`.  
- **Render/Vercel/Netlify:** use **private** environment variables for secrets.

---

## 7. Troubleshooting (common free-host issues)

| Symptom | Likely cause | What to do |
|---------|----------------|------------|
| CORS error in browser | `CLIENT_URL` ≠ actual site origin | Fix `CLIENT_URL` on API to match the tab’s URL exactly; redeploy API. |
| “Cannot connect to API” from site | Wrong `VITE_API_URL` or old build | Set `VITE_API_URL` correctly; **trigger a new build** of the static site. |
| API very slow first time | Free tier **sleep** | Normal; wait or upgrade to a paid always-on instance. |
| Mongo connection failed | Wrong password in URI / IP not allowed | Fix `MONGO_URI`; in Atlas allow `0.0.0.0/0` for Render free. |
| 404 on `/auth/*` | Old API process or wrong service | Open `/health`; confirm `instituteAuth`; redeploy latest `server/` code. |
| React routes 404 on refresh | SPA rewrite missing | On Render static: rewrite `/*` → `/index.html` (already in `render.yaml`). |

---

## 8. File map in this repository

| File | Purpose |
|------|---------|
| [STEP-BY-STEP-DEPLOY.md](./STEP-BY-STEP-DEPLOY.md) | **Inch-by-inch** first deploy (GitHub, Atlas, Render, tests) |
| [FREE-HOSTING.md](./FREE-HOSTING.md) | This document — overview + alternatives + troubleshooting |
| [DEPLOY-RENDER.md](./DEPLOY-RENDER.md) | Render-only detailed deploy |
| [DEPLOY.md](./DEPLOY.md) | General production notes |
| [render.yaml](./render.yaml) | Render Blueprint (API + static) |

---

## 9. When free is not enough

Upgrade when you need: **no cold starts**, **more MongoDB storage**, **SLA**, **private networking**, or **compliance**. Typical upgrades: Render **paid** web instance, Atlas **M10+**, optional custom domains on all services.
