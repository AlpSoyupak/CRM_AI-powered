# Construction CRM

AI-powered project management for residential design & build companies. Paste your Monday morning meeting transcript and Claude automatically updates the dashboard — zero manual data entry.

---

## Run anywhere with Docker

### Prerequisites

- [Docker](https://docs.docker.com/get-docker/) (includes Docker Compose)
- An [Anthropic API key](https://console.anthropic.com)

That's it. No Node.js, no PostgreSQL, nothing else needed on the host machine.

---

### Step 1 — Get the files

Download just two files from this repo:

| File | Purpose |
|------|---------|
| `docker-compose.yml` | Defines the three services (app, API, database) |
| `.env.example` | Template for your configuration |

```bash
# If you have git:
git clone <repo-url> crm-app && cd crm-app

# Or download the two files manually and put them in the same folder.
```

---

### Step 2 — Create your `.env` file

```bash
cp .env.example .env
```

Open `.env` and fill in the required values:

```env
# REQUIRED — get yours at https://console.anthropic.com
ANTHROPIC_API_KEY=sk-ant-...

# REQUIRED — choose any strong password for the database
DB_PASSWORD=pick_a_strong_password

# REQUIRED — long random string used to sign login tokens
# Generate one with: openssl rand -hex 64
JWT_SECRET=replace_with_a_long_random_secret

# Port the app will be available on (default 3031)
APP_PORT=3031
```

Everything else (email, report recipients) is optional and can be left blank for now.

---

### Step 3 — Start the app

```bash
docker compose up -d
```

Docker will pull the images and start three containers:

| Container | Role |
|-----------|------|
| `frontend` | React app served by Nginx (the port you access) |
| `backend` | Node.js API + Claude integration |
| `db` | PostgreSQL database (data persists across restarts) |

On first boot the database schema is created and demo data is seeded automatically. This takes about 15–20 seconds.

---

### Step 4 — Open the app

```
http://localhost:3031
```

**Default login**

| Field | Value |
|-------|-------|
| Email | `admin@crm.local` |
| Password | `Admin1234!` |

> Change this password after your first login.

---

## Stopping and starting

```bash
# Stop (keeps your data)
docker compose down

# Start again
docker compose up -d

# Stop AND delete all data (full reset)
docker compose down -v
```

---

## Updating to a new version

```bash
docker compose pull
docker compose up -d
```

---

## Running on a different machine or server

Copy your `docker-compose.yml` and `.env` to the target machine, then run the same `docker compose up -d`. Requirements are identical — just Docker.

If the machine has a domain name or fixed IP, set `APP_PORT=80` and access it at `http://your-server-ip`.

---

## Email reports (optional)

To enable the weekly email report, add these to your `.env`:

```env
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=you@gmail.com
EMAIL_PASS=your_gmail_app_password   # not your login password — create one at myaccount.google.com/apppasswords
EMAIL_FROM=CRM <you@gmail.com>
REPORT_RECIPIENTS=manager@company.com,director@company.com
```

Then use the **Reports** page in the app to send on demand.

---

## Troubleshooting

**App not loading after startup**
The backend takes ~15 seconds on first boot to push the schema. Wait, then refresh.

**Check container status**
```bash
docker compose ps
```

All three containers should show `Up`. If the backend is `Restarting`, check logs:
```bash
docker compose logs backend
```

**Reset everything and start fresh**
```bash
docker compose down -v   # deletes the database volume
docker compose up -d
```

---

## What's inside

```
Browser
  └── Nginx :APP_PORT
        ├── Serves React SPA (static files)
        └── Proxies /api/* → backend:3001
              ├── JWT authentication
              ├── PostgreSQL via Prisma ORM
              ├── Anthropic Claude API (transcript parsing)
              └── Nodemailer (email reports)
```

**Tech stack:** React 18 · TypeScript · Tailwind CSS · Node.js · Express · Prisma · PostgreSQL 15 · Claude claude-opus-4-7 · Docker
