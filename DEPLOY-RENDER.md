# Deploy on Render

This guide deploys **two Render services** from one repo: the **Node API** (`server/`) and a **static site** (`client/`). MongoDB should be **[MongoDB Atlas](https://www.mongodb.com/cloud/atlas)** (Render does not include MongoDB on the free tier).

---

## Prerequisites

1. Push this project to **GitHub** or **GitLab** (Render connects to Git).
2. Create a **MongoDB Atlas** cluster, database user, and allow **`0.0.0.0/0`** in Network Access (needed because Render’s outbound IPs change on free web services).
3. Copy your Atlas **`MONGO_URI`** (SRV connection string with password filled in).

---

## Option A — Blueprint (recommended)

1. In the [Render Dashboard](https://dashboard.render.com), click **New** → **Blueprint**.
2. Connect your repository and select the branch (e.g. `main`).
3. Render will detect **`render.yaml`** at the repo root.
4. When prompted, set:
   - **`MONGO_URI`** — your Atlas connection string  
   - **`JWT_SECRET`** — a long random string (e.g. run `openssl rand -hex 32` locally)  
   - **`CLIENT_URL`** — for the **first** deploy you can temporarily use `https://example.com`; **immediately after** the static site is live, change it to your **real static site URL** (see step 5 below).
5. Create the Blueprint and wait until **both** services are **Live**.
6. Open service **`academic-authenticity-web`** → copy the URL (e.g. `https://academic-authenticity-web.onrender.com`).
7. Open **`academic-authenticity-api`** → **Environment** → set **`CLIENT_URL`** to that URL **exactly** (HTTPS, **no** trailing slash) → **Save Changes** (API redeploys).

**Why `CLIENT_URL` matters:** QR codes and CORS use it. It must be the URL users use to open the website.

**Free tier note:** The API may **spin down** after ~15 minutes of no traffic; the first request after that can take ~30–60 seconds (cold start).

---

## Option B — Manual (no Blueprint)

### 1. Web service (API)

1. **New** → **Web Service** → connect repo.
2. **Root Directory:** `server`
3. **Build Command:** `npm install`  
4. **Start Command:** `npm start`
5. **Instance type:** Free (or paid for always-on).
6. **Environment** → add:

| Key | Value |
|-----|--------|
| `NODE_VERSION` | `20` |
| `MONGO_URI` | Your Atlas URI |
| `JWT_SECRET` | Long random secret (≥ 16 characters) |
| `CLIENT_URL` | Set **after** step 2 to your static site URL |

7. **Health Check Path:** `/health`

Deploy and copy the service URL (e.g. `https://academic-authenticity-api.onrender.com`).

### 2. Static site (React)

1. **New** → **Static Site** → same repo.
2. **Root Directory:** `client`
3. **Build Command:** `npm install && npm run build`
4. **Publish directory:** `dist`
5. **Environment** → add:

| Key | Value |
|-----|--------|
| `VITE_API_URL` | Your **API** URL from step 1 (HTTPS, no trailing slash) |

6. Under **Redirects/Rewrites**, add a **rewrite**:  
   - **Source:** `/*`  
   - **Destination:** `/index.html`  
   - **Action:** Rewrite (so React Router works on refresh).

Redeploy the static site after setting `VITE_API_URL`.

### 3. Finish API `CLIENT_URL`

Set **`CLIENT_URL`** on the API to the **static site’s** public URL, save, and let the API redeploy.

---

## Verify production

1. Open `https://<your-api>.onrender.com/health` → JSON with `"ok": true`, `"instituteAuth": true`.
2. Open your **static site** → **Institute sign up** → register a test institute.
3. Register a small PDF → QR/link should use your **`CLIENT_URL`** domain.

---

## Files in this repo

| File | Role |
|------|------|
| `render.yaml` | Defines API + static site for Blueprint deploy |
| `DEPLOY.md` | General hosting notes |
| `DEPLOY-RENDER.md` | This file — Render-only |

If the Blueprint fails validation (e.g. `plan` or `routes`), adjust fields to match [Render’s current blueprint spec](https://render.com/docs/blueprint-spec) or use **Option B**.
