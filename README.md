# Todo App (React + Spring Boot + Supabase on Vercel)

A simple full-stack Todo List application designed to live in **one GitHub repo** and deploy as **two separate Vercel projects** (frontend + Spring Boot backend), powered by **Supabase**.

## Project Structure

```text
todo/
├── frontend/          # React + Vite frontend (deploy as Vercel Project #1)
├── backend/           # Spring Boot 3.4 + Java 21 API with Dockerfile (deploy as Vercel Project #2)
│   └── src/main/resources/static/index.html   # Demo API Health HTML page
└── supabase/
    └── schema.sql     # SQL to create the `todos` table + RLS policies
```

## 1. Set Up Supabase Database

1. Open your Supabase project dashboard: `https://wludmpkoajfqtsdzwkfs.supabase.co`
2. Go to **SQL Editor** → **New query**.
3. Copy and run the contents of [`supabase/schema.sql`](./supabase/schema.sql).

## 2. Push to GitHub

```bash
git init
git add .
git commit -m "Initial React + Spring Boot + Supabase todo app"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

## 3. Deploy Backend (Spring Boot) on Vercel

Vercel deploys the Spring Boot app as a container using `backend/Dockerfile` and `backend/vercel.json` (`"framework": "container"`).

1. Go to [vercel.com/new](https://vercel.com/new) and import your GitHub repo.
2. **Root Directory**: set to `backend`.
3. Add **Environment Variables**:
   - `SUPABASE_URL` = `https://wludmpkoajfqtsdzwkfs.supabase.co`
   - `SUPABASE_KEY` = `sb_publishable_VZGS77xo_6Cxb-2dBzGLcQ_CIYY4ORf`
   - `ALLOWED_ORIGINS` = `*` (or update later to your frontend Vercel URL)
4. Click **Deploy**.
5. Once live, open `https://<your-backend>.vercel.app/` to view the **Demo API Health Page**, or hit `https://<your-backend>.vercel.app/api/health` for raw JSON.

> **Note:** On Vercel's free Hobby plan, containerized functions scale to zero when idle, so the first request after inactivity may take a few seconds (JVM cold start).

## 4. Deploy Frontend (React) on Vercel

1. Go to [vercel.com/new](https://vercel.com/new) and import the **same** GitHub repo again.
2. **Root Directory**: set to `frontend`.
3. Add **Environment Variable**:
   - `VITE_API_BASE_URL` = `https://<your-backend>.vercel.app` (no trailing slash)
4. Click **Deploy**.
5. Optionally go back to your backend Vercel project and set `ALLOWED_ORIGINS` to `https://<your-frontend>.vercel.app`.

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/` | Demo API Health HTML page |
| `GET` | `/api/health` | JSON health check + Supabase connectivity |
| `GET` | `/api/todos` | List all todos |
| `POST` | `/api/todos` | Create a todo (`{ "title": "..." }`) |
| `PATCH` | `/api/todos/{id}` | Update `title` and/or `completed` |
| `DELETE` | `/api/todos/{id}` | Delete a todo |
| `DELETE` | `/api/todos/completed` | Delete all completed todos |

## Local Development

### Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

### Backend
Requires Java 21+ and Maven (`mvn`) or Docker:
```bash
cd backend
mvn spring-boot:run
```
Or with Docker:
```bash
cd backend
docker build -t todo-backend .
docker run -p 8080:8080 todo-backend
```
Then visit `http://localhost:8080` for the Demo API Health page.

> **Security Note:** The included `sb_publishable_...` key is Supabase's publishable key format and relies on Postgres Row Level Security (RLS). Never expose a `sb_secret_...` key in client code or public repositories.
