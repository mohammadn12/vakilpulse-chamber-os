# VakilPulse Chamber OS — Free Cloud Deployment Guide (All-India)

This app is pre-configured with `render.yaml`, `backend/Dockerfile`, `frontend/vercel.json`, and `psycopg2-binary` for permanent free PostgreSQL (Neon / Supabase) + Render + Vercel hosting.

## Step 1: Push to GitHub
Create an empty repository on GitHub (e.g. `vakilpulse-chamber-os`), then push:
```bash
git remote add origin https://github.com/<your-username>/vakilpulse-chamber-os.git
git push -u origin main
```

## Step 2: Deploy Backend to Render (Free)
1. Go to https://dashboard.render.com → **Blueprints** → **New Blueprint Instance** → Connect `vakilpulse-chamber-os`.
2. Enter your **`GROQ_API_KEY`** (`GROQ_MODEL` is already `openai/gpt-oss-120b`).
3. *(Optional for permanent data)* Paste a free Neon/Supabase PostgreSQL URL into `DATABASE_URL` in Render Environment Variables.
4. Click **Deploy Blueprint** and copy your live `.onrender.com` URL.

## Step 3: Deploy Frontend to Vercel (Free)
1. Go to https://vercel.com/new → Import `vakilpulse-chamber-os` → click **`Import single project →`** next to **`frontend (Next.js)`**.
2. Add Environment Variable:
   - `NEXT_PUBLIC_API_URL` = your Render backend URL (no trailing `/`)
3. Click **Deploy** and copy your live `.vercel.app` URL.

## Step 4: Connect CORS on Render
In Render → Service → **Environment**, set `CORS_ORIGINS` to your live `.vercel.app` URL and click **Save, rebuild, and deploy**.
