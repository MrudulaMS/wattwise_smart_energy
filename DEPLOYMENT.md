# WattWise — Beginner Deployment & Setup Guide

Follow these steps in order to connect **Supabase** (Database + Auth), deploy the **Backend to Render**, and deploy the **Frontend to Vercel**.

---

## 1. How to Create a Supabase Project
1. Go to [https://supabase.com](https://supabase.com) and sign in with GitHub.
2. Click **New project**.
3. Choose your organization, name the project `wattwise`, create a strong **Database Password** (save it somewhere safe!), pick the region closest to you (e.g. Mumbai `ap-south-1`), and click **Create new project**.
4. Wait 1–2 minutes until the project finishes provisioning.

---

## 2. Where to Find Database Connection Details
1. In your Supabase dashboard, click **Connect** (top toolbar) or go to **Project Settings → Database**.
2. Copy the **Connection string** (choose **URI** under **Session pooler** or **Transaction pooler**, which works reliably with Render).
   - It looks like:
     `postgresql://postgres.<project-ref>:<YOUR-PASSWORD>@aws-0-<region>.pooler.supabase.com:6543/postgres`
3. Replace `[YOUR-PASSWORD]` with the database password you created in Step 1.
4. Also go to **Project Settings → API** (or **Data API**) and note:
   - **Project URL** (`https://<project-ref>.supabase.co`)
   - **anon public key** (safe for frontend)
5. Go to **Project Settings → API → JWT Settings** (or **JWT Keys**) and copy the **JWT Secret** (used only on your backend, never in frontend).

> **Important Security Note**: Never copy the `service_role` key into frontend files or commit `.env` files to GitHub.

---

## 3. How to Configure Supabase Auth
1. In Supabase, go to **Authentication → Providers → Email**.
2. Make sure **Enable Email provider** is turned ON.
3. For quick college demos, you may optionally toggle **Confirm email** OFF under **Authentication → Providers → Email** so newly registered test users can sign in immediately without waiting for confirmation emails.
4. Under **Authentication → URL Configuration**:
   - Set **Site URL** to `http://localhost:5173` while testing locally (later update to your Vercel URL `https://your-app.vercel.app`).
   - Add both `http://localhost:5173/**` and `https://your-app.vercel.app/**` to **Redirect URLs**.

---

## 4. How to Execute the SQL Migrations
1. In Supabase, click **SQL Editor** in the left sidebar and click **New query**.
2. Open the file `backend/supabase/schema.sql` from this project, copy all its contents, and paste it into the SQL Editor.
3. Click **Run**.
4. Verify in **Table Editor** that all 6 tables were created:
   - `profiles`
   - `rooms`
   - `appliances`
   - `energy_readings`
   - `bill_predictions`
   - `monthly_bills`
5. Confirm Row Level Security (RLS) is enabled on each table (you will see the RLS shield badge).

---

## 5. How to Run the Project Locally (With or Without Supabase)

### Option A: Local Offline Mode (Works Immediately with SQLite)
- Backend `backend/.env` uses:
  ```env
  ENVIRONMENT=development
  DATABASE_URL=sqlite:///./wattwise_local.db
  ENABLE_LOCAL_DEV_AUTH=true
  LOCAL_JWT_SECRET=any-local-dev-secret
  CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
  ```
- Frontend `.env` uses:
  ```env
  VITE_API_BASE_URL=http://127.0.0.1:8001
  ```

### Option B: Local Mode Connected to Cloud Supabase
- Put your Supabase values in `backend/.env`:
  ```env
  ENVIRONMENT=development
  DATABASE_URL=postgresql+psycopg://postgres.<project-ref>:<password>@aws-0-<region>.pooler.supabase.com:6543/postgres
  SUPABASE_URL=https://<project-ref>.supabase.co
  SUPABASE_JWT_SECRET=<your-supabase-jwt-secret>
  ENABLE_LOCAL_DEV_AUTH=false
  CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
  ```
- Put your public Supabase values in root `.env`:
  ```env
  VITE_API_BASE_URL=http://127.0.0.1:8001
  VITE_SUPABASE_URL=https://<project-ref>.supabase.co
  VITE_SUPABASE_PUBLISHABLE_KEY=<your-supabase-publishable-key>
  ```

Start backend & frontend in two terminals:
```powershell
# Terminal 1 (Backend)
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8001

# Terminal 2 (Frontend)
npm.cmd run dev
```

---

## 6. How to Deploy Backend to Render
1. Push your project to a GitHub repository (`.gitignore` automatically prevents `.env` and `.venv` from uploading).
2. Log in to [https://render.com](https://render.com) → **New +** → **Web Service**.
3. Connect your GitHub repository.
4. Set these options (or use the included `render.yaml`):
   - **Root Directory**: `backend`
   - **Runtime**: `Python 3`
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - **Health Check Path**: `/health`
5. Add **Environment Variables** in Render:
   - `ENVIRONMENT` = `production`
   - `ENABLE_LOCAL_DEV_AUTH` = `false`
   - `DATABASE_URL` = *(your Supabase PostgreSQL URI with `postgresql+psycopg://...`)*
   - `SUPABASE_URL` = `https://<project-ref>.supabase.co`
   - `SUPABASE_JWT_SECRET` = *(your Supabase JWT Secret)*
   - `CORS_ORIGINS` = `http://localhost:5173` *(update after Vercel deploy in Step 9)*
6. Click **Create Web Service** and wait for the deploy to show `Live`. Copy your Render URL (e.g., `https://wattwise-api.onrender.com`).

---

## 7. How to Configure the Frontend Environment Variable
Before deploying to Vercel, prepare these 3 frontend environment variables:
- `VITE_API_BASE_URL` = `https://wattwise-api.onrender.com` *(your Render URL without trailing slash)*
- `VITE_SUPABASE_URL` = `https://<project-ref>.supabase.co`
- `VITE_SUPABASE_PUBLISHABLE_KEY` = *(your Supabase Publishable Key — never the secret or `service_role` key)*

---

## 8. How to Deploy Frontend to Vercel
1. Go to [https://vercel.com](https://vercel.com) → **Add New → Project**.
2. Import the same GitHub repository.
3. Keep **Framework Preset** as `Vite` and **Root Directory** as `./`.
4. Expand **Environment Variables** and add `VITE_API_BASE_URL`, `VITE_SUPABASE_URL`, and `VITE_SUPABASE_PUBLISHABLE_KEY` from Step 7.
5. Click **Deploy** and copy your live Vercel URL (e.g., `https://wattwise-app.vercel.app`).

---

## 9. How to Configure Production CORS
1. Go back to your **Render** service → **Environment**.
2. Update `CORS_ORIGINS` to your live Vercel URL (comma-separated if you have multiple):
   ```text
   https://wattwise-app.vercel.app
   ```
3. Save changes so Render restarts with the updated CORS origin.
4. In **Supabase → Authentication → URL Configuration**, set **Site URL** to `https://wattwise-app.vercel.app`.

---

## 10. How to Test the Live Website
1. Visit `https://wattwise-api.onrender.com/health` in your browser — you should see `{"status":"ok","service":"wattwise-api","environment":"production","auth_mode":"supabase"}`.
2. Visit your Vercel URL `https://wattwise-app.vercel.app`.
3. Click **Enter Dashboard** → **Create Account** to sign up a real user in Supabase Auth.
4. Create a room (or click **Load Starter Home Template**), toggle appliances, log an energy reading, run the **Bill Predictor**, and add a **Monthly Bill** in History.
5. Refresh the page — your session and all saved data should persist directly from Supabase PostgreSQL!
