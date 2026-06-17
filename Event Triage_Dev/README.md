# Split App

This repository has been split into two parts: `frontend/` (Vite + React) and `backend/` (Express + LowDB).

## Run locally

### Backend
```
cd backend
npm install
npm run dev
```
API served at http://localhost:5178

### Frontend
```
cd frontend
cp .env.example .env.local   # optional override
npm install
npm run dev
```
Vite runs at http://localhost:5174 and talks to the backend via `VITE_API_BASE`.
