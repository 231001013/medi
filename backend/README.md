# MediGuide AI — FastAPI Backend (no database)

Python FastAPI service for report upload/analysis and chat. **No database and no disk persistence** — report metadata lives in an in-memory dict for the life of the process.

## Storage model

| What | Where |
|---|---|
| Report metadata + analysis | Python `dict` in RAM (`app/services/storage.py`) |
| Uploaded file bytes | Validated in memory, then discarded |
| Chat | Stateless request/response |

Restarting the server clears all reports.

## Endpoints

- `POST /api/v1/reports/upload` — multipart upload + structured analysis
- `POST /api/v1/reports/analyse` — analyse (also stores metadata in RAM)
- `GET /api/v1/reports/summary?report_id=` — fetch stored analysis
- `GET /api/v1/reports` / `GET|DELETE /api/v1/reports/{id}` — list / get / delete
- `POST /api/v1/chat/message` — plain-language Q&A with emergency triage
- `GET /health` — health check

## Setup

```bash
cd backend
python -m venv .venv
.\.venv\Scripts\python -m pip install -r requirements.txt
copy .env.example .env
```

## Run

```bash
cd backend
.\.venv\Scripts\python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Docs: [http://localhost:8000/docs](http://localhost:8000/docs)

Frontend expects `VITE_API_BASE_URL=http://localhost:8000/api/v1` in `project/.env`.
