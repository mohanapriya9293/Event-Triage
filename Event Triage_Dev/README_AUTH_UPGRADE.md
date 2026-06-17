
# Auth upgrade (admin + booth)

This patch adds a unified `/api/auth/login` endpoint backed by MongoDB `staffs` collection.

## Staff document shape

```json
{
  "username": "alice",
  "passwordHash": "<bcrypt>",
  "role": "admin" | "booth",
  "boothId": "1",              // optional for booth users
  "isActive": true
}
```

- If a user has a `password` (plaintext) and no `passwordHash`, the first successful login will hash and migrate it automatically.
- Unique index is created on `username`.

## Environment

Add to `backend/.env.development` (already patched if present):

```
MONGODB_STAFFS_COLLECTION=staffs
JWT_SECRET=change-me
```

## Frontend

- Admin login now asks for **username + password** (previous single password removed).
- Secure booth login now asks for **username + password** (plus booth selector for context).

## Backward compatibility

- Existing `/api/secure/booth-login` is updated to also consult the `staffs` collection.
- Tokens now include `role`, `username`, and optional `boothId`.
