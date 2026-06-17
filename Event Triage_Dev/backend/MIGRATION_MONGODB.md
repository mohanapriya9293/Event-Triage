# Migrate from lowdb to MongoDB (Official Node Driver)

This replaces `lowdb` in `server/index.js` with a MongoDB-backed implementation using the official driver.

## What changed
- New file: `server/db.js` manages a single, reusable Mongo connection and ensures helpful indexes.
- `server/index.js` now:
  - Connects to Mongo on startup.
  - Implements `POST /api/triage` to upsert a submission (generates a Joblogic-style uniqueId if missing).
  - Implements `GET /api/triage?uniqueId=JL-25-XXXX` to fetch a single record.
  - Implements `GET /api/triage?q=rita` to search by name/email/uniqueId (fallback returns recent records).
- Keeps your existing `.env.development` variables (`MONGODB_URI`, `MONGODB_DB_NAME`, `MONGODB_SUBMISSIONS_COLLECTION`).

## Environment variables
Ensure the following are set (already present in `.env.development`):
```env
NODE_ENV=development
PORT=5178
MONGODB_URI=mongodb+srv://...   # your real URI
MONGODB_DB_NAME=eventtriage
MONGODB_SUBMISSIONS_COLLECTION=submissions
FRONTEND_URL=http://localhost:5174
```

## Run locally
```bash
cd backend
npm install
npm run dev
# API at http://localhost:5178
```

## Example requests
Save (upsert) a submission:
```bash
curl -X POST http://localhost:5178/api/triage \
-H "Content-Type: application/json" \
-d '{
  "name": "Rita",
  "email": "rita@yahoo.com",
  "company": "MSC Technology",
  "role": "business_owner",
  "issue_area": "lone_worker",
  "issue_details": "yes",
  "reasons": [],
  "csm_topics": ["topic1", "topic2"],
  "workflows_areas": ["x","y"],
  "efficiency_measurement": ["a","b"]
}'
```

Fetch by uniqueId:
```bash
curl "http://localhost:5178/api/triage?uniqueId=JL-25-ABCD"
```

Search by text:
```bash
curl "http://localhost:5178/api/triage?q=Rita"
```

## Notes
- Your original file is backed up to `server/index.lowdb.backup.js`.
- We kept the dependency on `mongodb` only (no Mongoose required).
- Next steps (when you’re ready): admin search, notes, attendance flags, staff login, booth-level reporting.
