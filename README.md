# KnowFlow AI

A production-oriented AI knowledge management SaaS platform.

## Milestone 1: Project Foundation
This milestone establishes the full-stack foundation:
- **Frontend**: React, TypeScript, Vite, Tailwind CSS, React Router
- **Backend**: Python, FastAPI, SQLAlchemy, Pydantic Settings
- **Database**: PostgreSQL via Docker Compose

## Prerequisites
- **Node.js** 20+ and **npm** 10+
- **Python** 3.11+
- **Docker** and **Docker Compose**

## Setup

1. **Configure environment variables**:
   ```bash
   cp .env.example .env
   ```

2. **Start PostgreSQL**:
   ```bash
   docker compose up -d
   ```

3. **Start the Backend**:
   ```bash
   cd backend
   python -m venv .venv
   # Windows:
   .venv\Scripts\activate
   # macOS/Linux:
   # source .venv/bin/activate
   pip install -r requirements.txt
   uvicorn app.main:app --reload --port 8000
   ```
   The API will be available at `http://localhost:8000`, and health check at `http://localhost:8000/health`.

4. **Start the Frontend**:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   The dashboard will be available at `http://localhost:5173`.

## Running Tests

### Backend Tests
```bash
cd backend
pytest
```

### Frontend Checks
```bash
cd frontend
npm run build
```
