# Free Public Deployment Guide (Neon + Render + Vercel + Expo APK)

## Step 1: Free PostgreSQL Database (Neon)
1. Sign up at https://neon.tech (free, no credit card).
2. Create a project named `miyxmoto-shop` and copy the **Connection String** (`postgresql://...`).

## Step 2: Push Code to GitHub
1. Create a private or public GitHub repository.
2. Push this folder to GitHub:
   ```bash
   git init
   git add .
   git commit -m "Initial MiyxMoto Shop platform"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/miyxmoto-shop.git
   git push -u origin main
   ```

## Step 3: Free Backend API (Render)
1. Sign up at https://render.com with GitHub.
2. Click **New +** -> **Blueprint** -> select your `miyxmoto-shop` repo (uses `render.yaml`).
3. Paste your Neon `DATABASE_URL` when prompted, and deploy.
4. Copy your live API URL (e.g. `https://miyxmoto-api.onrender.com`).
5. Once live, run the one-time seed from Render Shell (or locally with `DATABASE_URL` set):
   ```bash
   npm --workspace=@miyxmoto/api run seed
   ```

## Step 4: Free Website & Admin Web Dashboard (Vercel)
1. Sign up at https://vercel.com with GitHub.
2. Import your `miyxmoto-shop` repo and set **Root Directory** to `apps/web`.
3. Add Environment Variable:
   - `NEXT_PUBLIC_API_URL` = `https://miyxmoto-api.onrender.com`
4. Click **Deploy**. Copy your live website URL (e.g. `https://miyxmoto-shop.vercel.app`).
5. Go back to Render -> Environment Variables and set:
   - `CORS_ORIGIN` = `https://miyxmoto-shop.vercel.app`
   - `PUBLIC_WEB_URL` = `https://miyxmoto-shop.vercel.app`
   - `PUBLIC_API_URL` = `https://miyxmoto-api.onrender.com`

## Step 5: Standalone Android App APK (Expo EAS - No Hosting Needed)
1. Update `apps/mobile/app.json` -> `extra.apiUrl` to `https://miyxmoto-api.onrender.com`.
2. In `apps/mobile`, run:
   ```bash
   npx eas-cli login
   npx eas-cli build -p android --profile preview
   ```
3. Download the `.apk` link from Expo and install it on your Android phone!
