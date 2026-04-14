# Inch-by-inch: deploy this app for free (Atlas + Render)

Follow **in order**. Do not skip parts. Approximate time: **45–90 minutes** the first time.

**What you will have at the end:** a public website + a public API + a cloud database, all on free tiers (with normal free-tier limits like API “sleep” on Render).

---

## Part A — What you need before Part B

1. A **computer** with a web browser (Chrome, Edge, or Firefox is fine).
2. An **email address** you can access (for sign-ups).
3. Create or use these **free accounts** (you can do this as you go):
   - **[GitHub](https://github.com/signup)** — to store your code online.
   - **[MongoDB Atlas](https://www.mongodb.com/cloud/atlas)** — free database.
   - **[Render](https://render.com)** — free API + free static website (this guide uses Render’s **Blueprint** with the file `render.yaml` in this project).

4. Have this **project folder** on your PC (the folder that contains `client/`, `server/`, and `render.yaml`).  
   **Do not** put passwords inside files you upload to GitHub. We will type secrets only in Atlas and Render websites.

---

## Part B — Put the project on GitHub (inch by inch)

Render deploys **from GitHub** (or GitLab). Your code must be in a repository.

### B1. Create a new empty repository on GitHub

1. Open **[github.com](https://github.com)** and sign in.
2. Top right: click the **+** icon → **New repository**.
3. **Repository name:** type anything, e.g. `academic-authenticity-validator`.
4. Choose **Public** (simplest for free tier; private also works on free GitHub).
5. **Do not** add a README, .gitignore, or license (your project already has files).
6. Click **Create repository**.
7. Leave the tab open — GitHub will show you commands like `git remote add origin …`. You will use your repo URL (looks like `https://github.com/YOUR_USERNAME/academic-authenticity-validator.git`).

### B2. Open a terminal in your project folder (Windows)

1. Open **File Explorer** and go to your project folder (the one containing `server` and `client`).
2. Click in the address bar, type `powershell`, press **Enter**.  
   A PowerShell window opens **in that folder**.

### B3. Initialize Git and push (if this folder is not already a Git repo)

Run **each line** below. Replace `YOUR_REPO_URL` with the **HTTPS** URL from GitHub (from step B1).

```powershell
git status
```

- If you see **“not a git repository”**, run:

```powershell
git init
git add .
git commit -m "Initial commit for deploy"
git branch -M main
git remote add origin YOUR_REPO_URL
git push -u origin main
```

- If GitHub asks for login, use a **Personal Access Token** as the password (GitHub → Settings → Developer settings → Personal access tokens), not your GitHub account password.

- If `git status` already shows a repo and `git remote -v` shows `origin`, you may only need:

```powershell
git add .
git commit -m "Prepare for Render deploy"
git push -u origin main
```

### B4. Confirm on GitHub

1. Refresh your repository page in the browser.
2. You should see folders **`client`**, **`server`**, and file **`render.yaml`**.  
   If you do not see them, the push failed — fix the error shown in PowerShell and push again.

**Stop here until GitHub shows your files.** Render cannot deploy without this.

---

## Part C — MongoDB Atlas (free database), inch by inch

### C1. Create an Atlas account and organization

1. Go to **[mongodb.com/cloud/atlas/register](https://www.mongodb.com/cloud/atlas/register)**.
2. Sign up with Google or email. Complete any verification email.

### C2. Create a Project

1. After login, Atlas may ask to **Create a project**.  
   **Project name:** e.g. `AcademicAuth` → **Next** → **Create project**.

### C3. Create a free cluster (M0)

1. Click **Build a Database** (or **Create** if shown).
2. Choose **M0** / **FREE** / **Shared** (wording may vary — pick the **free** tier).
3. **Provider:** AWS (default is fine).
4. **Region:** pick **Oregon (us-west-2)** if you will use Render’s default region (matches `render.yaml`). Any US region usually works.
5. **Cluster name:** leave default or rename — not critical.
6. Click **Create** / **Create deployment**. Wait until the cluster shows **Active** (can take a few minutes).

### C4. Create a database user (username + password)

1. Left sidebar: **Security** → **Database Access** (or use the wizard if it appears).
2. **Add New Database User**.
3. **Authentication method:** Password.
4. **Username:** e.g. `appuser` (write it down).
5. **Password:** click **Autogenerate Secure Password** **or** type your own (write it down).  
   **Important:** If your password has special characters like `@ # /`, you may need to **URL-encode** them later inside the connection string (Atlas sometimes shows an encoded password in the URI — use that if offered).
6. **Database User Privileges:** **Read and write to any database** (or “Atlas admin” is overkill; “Read and write any database” is enough).
7. Click **Add user**.

### C5. Allow network access (so Render can connect)

1. Left sidebar: **Security** → **Network Access**.
2. **Add IP Address**.
3. Click **Allow access from anywhere** — this fills **`0.0.0.0/0`**.  
   **Why:** Render’s free servers use **changing** outbound IPs; a single IP would break the connection.
4. **Comment:** e.g. `Render free tier` → **Confirm**.

### C6. Get the connection string (`MONGO_URI`)

1. Left sidebar: **Deployment** → **Database** (or **Browse Collections**).
2. Click **Connect** on your cluster.
3. Choose **Drivers** (or “Connect your application”).
4. **Driver:** Node.js, **Version:** 5.5 or similar (any recent 4.x/5.x/6.x is fine).
5. Copy the **connection string**. It looks like:

   `mongodb+srv://appuser:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority`

6. Replace **`<password>`** with your database user’s **actual password** (not the word `password`).  
   If the password has special characters, use Atlas’s “**encode password**” option if shown, or encode manually (e.g. `@` → `%40`).

7. **Add a database name** in the URI (recommended). Change the part after `.net/` to include a database name, for example:

   `mongodb+srv://appuser:YOURPASSWORD@cluster0.xxxxx.mongodb.net/academic_authenticity?retryWrites=true&w=majority`

8. Paste the **final full string** into **Notepad** on your PC. Label it **`MONGO_URI`**.  
   You will paste this **once** into Render in Part E. **Never** commit it to GitHub.

**Stop here until you have one long `mongodb+srv://...` line saved.**

---

## Part D — Create a JWT secret (inch by inch)

Your API uses **`JWT_SECRET`** to sign institute login tokens.

1. Open **PowerShell** (any folder is fine).
2. Run:

```powershell
[Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Maximum 256 }))
```

3. Copy the **long random string** that appears.
4. Paste it into Notepad. Label it **`JWT_SECRET`**.

**Rules:** at least **16 characters** (your generated string will be longer — good). **Never** put this in GitHub; only in Render in the next part.

---

## Part E — Deploy on Render with Blueprint (inch by inch)

This uses the file **`render.yaml`** in your repository. It creates **two** services: **API** + **static website**.

### E1. Sign up for Render

1. Go to **[render.com](https://render.com)** → **Get Started for Free**.
2. Sign up with **GitHub** (recommended so Render can read your repo).
3. Authorize Render when GitHub asks.

### E2. Create a new Blueprint

1. Open **[dashboard.render.com](https://dashboard.render.com)**.
2. Top right: **New +** → **Blueprint**.
3. **Connect a repository:** pick **GitHub** → choose the **repository** you pushed in Part B.
4. **Branch:** usually **`main`**.
5. Render should detect **`render.yaml`**. If it asks for a **root directory**, leave it **empty** (repo root — where `render.yaml` lives).
6. Click **Apply** / **Continue** (wording may be **Connect** then **Apply**).

### E3. Enter environment variables when Render asks

Render will show fields for variables marked **`sync: false`** in `render.yaml`. You must set:

| Name | What to paste |
|------|----------------|
| **`MONGO_URI`** | The full Atlas string from **Part C6** (one line, starts with `mongodb+srv://`). |
| **`JWT_SECRET`** | The string from **Part D**. |
| **`CLIENT_URL`** | For the **first** deploy only, you may type a placeholder like `https://example.com` **temporarily** so the form accepts a URL. **You will change this in Part F** to your real website URL — this is required for QR codes and CORS to work. |

Click **Create Blueprint** / **Deploy** and wait.

### E4. Wait for both services to become “Live”

1. On the Render dashboard you should see **two** services, for example:
   - **`academic-authenticity-api`** (Web Service)
   - **`academic-authenticity-web`** (Static Site)
2. Click each one and watch **Logs** until the deploy finishes without errors.
3. **Static site:** if the build fails, read the log — common issues: `npm` errors (delete `package-lock` conflicts rare), or env `VITE_API_URL` missing (Blueprint should set it from the API — ensure API deployed first; if needed, **Manual Deploy** → **Clear build cache & deploy** on the static site).

### E5. Copy your two public URLs

1. Click **`academic-authenticity-web`** (static site).  
   At the top you see the URL, e.g. **`https://academic-authenticity-web.onrender.com`**.  
   **Copy it exactly** (including `https://`, no trailing slash at the end).
2. Click **`academic-authenticity-api`** (Web Service).  
   Copy its URL, e.g. **`https://academic-authenticity-api.onrender.com`**.

Keep both in Notepad.

---

## Part F — Set `CLIENT_URL` correctly (do not skip)

`CLIENT_URL` must equal the **website** URL where users open your React app.

1. Render dashboard → open **`academic-authenticity-api`**.
2. Left menu: **Environment**.
3. Find **`CLIENT_URL`** → **Edit** → replace the placeholder with your **static site URL** from Part E5 (example: `https://academic-authenticity-web.onrender.com`).
4. **No trailing slash** at the end.
5. Click **Save Changes**. Render will **redeploy** the API automatically.

**Wait until the API finishes redeploying.**

---

## Part G — Test everything (order matters)

### G1. Test the API health

1. In the browser, open:  
   `https://YOUR-API-URL.onrender.com/health`  
   (replace with your real API hostname.)
2. You should see JSON like: `{"ok":true,"instituteAuth":true}`.  
   - If you get **timeout** on first try: free tier may be **starting** — wait 60 seconds and refresh.  
   - If **404**: wrong URL or wrong service — recheck Render.

### G2. Test the website loads

1. Open your **static site URL** (from Part E5).
2. You should see the **Academic Authenticity Validator** home page.
3. Click **Check a document** — the verify page should load.

### G3. Test institute registration

1. On the site, click **Institute sign up**.
2. Fill **Official institution name**, optional short name, **email**, **password** (8+ characters).
3. Submit. You should land on **Register documents** signed in.

### G4. Test document registration

1. While signed in, upload a **small PDF** (or image).
2. You should see a **verification number** and optionally a QR code.

### G5. Test public verification

1. Sign out or open the site in a **private/incognito** window (not logged in).
2. Go to **Check a document**.
3. Either **upload the same file** or paste the **verification number**.
4. You should see a **match** and (if you registered while logged in as an institute) the **institution** block.

**If G3 fails with a network error:** open browser **Developer Tools** (F12) → **Console** / **Network** — look for **CORS** errors. That usually means **`CLIENT_URL`** still does not match the exact URL in the address bar — repeat **Part F**.

---

## Part H — What to do when something goes wrong

| Problem | What to check |
|---------|----------------|
| **Git push failed** | Read the red error in PowerShell; fix Git remote or GitHub login/token. |
| **Atlas: cannot connect** | User password correct in URI? Network Access includes `0.0.0.0/0`? Cluster **Active**? |
| **Render: build failed** | Open **Logs** on the failed service; scroll to first `npm ERR!` line. |
| **Render API: sleeps** | First request after idle is slow — normal on free tier. |
| **CORS in browser** | `CLIENT_URL` on API must match the **website** URL character-for-character (https, hostname, no trailing `/`). |
| **“Not found” on sign up** | API not latest code or wrong URL — open `/health`; see **FREE-HOSTING.md** troubleshooting. |
| **React page blank on refresh on a deep link** | Static site must rewrite `/*` to `/index.html` — already in `render.yaml`; if you created the static site manually, add that rewrite in Render’s static site settings. |

---

## Part I — After you succeed

- Bookmark your **website URL** as the link you share with users.
- Keep **`MONGO_URI`**, **`JWT_SECRET`**, and **`CLIENT_URL`** saved in a **password manager** or secure note — not in email if you can avoid it.
- When you change API URL or site URL, update **`CLIENT_URL`** and rebuild the client if **`VITE_API_URL`** changes.

---

## Quick file reference

| Document | Use when |
|----------|----------|
| **This file (`STEP-BY-STEP-DEPLOY.md`)** | First-time deploy, every small step |
| [FREE-HOSTING.md](./FREE-HOSTING.md) | Overview, alternatives (Vercel/Netlify), env table |
| [DEPLOY-RENDER.md](./DEPLOY-RENDER.md) | Extra Render-only detail + manual (non-Blueprint) setup |
| [render.yaml](./render.yaml) | What Render Blueprint creates |

You are done when **Part G** passes.
