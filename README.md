# Vibelytics

Website and codebase auditor for AI-assisted web applications.

## Local Development (Frontend + Live FastAPI Backend)

### 1. Start the FastAPI backend

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Verify the backend health check at `http://localhost:8000/api/v1/health`.

### 2. Start the Next.js frontend

In the repository root (`d:\vibelytics`), create `.env.local` (or copy `.env.example`):

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
```

Then run:

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. When `NEXT_PUBLIC_API_BASE_URL` is set, submitting a GitHub repository and live URL queues a real HTTP & public GitHub metadata audit on FastAPI and streams progress over SSE (`/api/v1/scans/{scan_id}/stream`). When `NEXT_PUBLIC_API_BASE_URL` is unset, the frontend runs in demo mode with clearly labeled sample data.

---

## Production Deployment

1. **Deploy FastAPI Backend** (`backend/Dockerfile` or `render.yaml` on Render / Railway / Cloud Run):
   - Health check path: `/api/v1/health`
   - Environment variables:
     - `VIBELYTICS_CORS_ORIGINS=["https://your-domain.vercel.app"]`
     - `VIBELYTICS_CORS_ORIGIN_REGEX=https://.*\.vercel\.app`
2. **Deploy Next.js Frontend (Vercel)**:
   - Set environment variable `NEXT_PUBLIC_API_BASE_URL=https://<your-backend-host>` in Vercel Project Settings.
   - Redeploy (`vercel --prod` or push to `master`).
