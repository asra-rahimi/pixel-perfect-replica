# AutoTech 🚗

A Persian, right-to-left web app for exploring car specifications, tracking daily prices and comparing vehicles in the Iranian market, with listings for buying and selling cars.

![Home page](screenshots/home.png)

![Car listing with filters](screenshots/cars.png)

## Features

- Browse cars, brands and engines with detailed specifications
- Market and factory prices with history and cited sources
- Car comparison, favorites, personal garage and purchase request cart
- Listings with photo upload, user accounts and an admin panel

## Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, TanStack Start, TypeScript, Tailwind CSS |
| Current backend | Supabase (via Lovable Cloud) |
| Python backend (in development) | Starlette, SQLite, Pydantic, JWT |

## Python Backend Status

- [x] Car data (home, list and detail pages) connected to the site
- [x] APIs for authentication, listings, photos, purchase requests, contact and administration
- [ ] Connect the frontend pages to these APIs

## Getting Started

**Prerequisites:** [Node.js](https://nodejs.org) 22, [Bun](https://bun.sh) and [Python](https://www.python.org/downloads/) 3.10+. Commands are for Windows PowerShell.

### 1. Clone the repository

```powershell
git clone https://github.com/asra-rahimi/pixel-perfect-replica.git
cd pixel-perfect-replica
```

### 2. Start the backend (first terminal)

```powershell
cd backend
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
.venv\Scripts\python.exe -m uvicorn app.main:app --port 8001
```

### 3. Start the frontend (second terminal, project root)

```powershell
$env:PY_API_URL="http://127.0.0.1:8001"
bun.cmd install
bun.cmd run dev
```

Open <http://localhost:8080>. Images are loaded from Lovable's servers, so an internet connection is required.

> **Note:** Without `SUPABASE_SERVICE_ROLE_KEY`, the listing, purchase, contact and admin features do not work locally. Never commit this key.

## Running Tests

```powershell
cd backend
.venv\Scripts\python.exe -m pip install pytest
.venv\Scripts\python.exe -m pytest
```

## Project Structure

```
├── src/        Frontend and server functions
├── backend/    Python backend (see backend/README.md)
├── data/       Seed data for cars
├── drizzle/    Supabase database schema
└── public/     Static assets
```

## Author

**Asra Rahimi** · [GitHub](https://github.com/asra-rahimi)
