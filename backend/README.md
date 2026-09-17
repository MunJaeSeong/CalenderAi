# CalenderAi API

## Setup

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
```

Fill `.env` with the Supabase connection values:

- `DATABASE_URL`: Project Settings → Database → Connection string (URI). Prefer the session pooler or transaction pooler URL.
- `SUPABASE_URL`: Project Settings → API → Project URL
- `SUPABASE_SERVICE_ROLE_KEY`: Project Settings → API → `service_role` key (server-side only)

`public.users.id` references `auth.users.id`, so user creation goes through Supabase Auth first, then upserts the public profile.

## Run locally

```powershell
uvicorn app.main:app --reload
```

The API is available at `http://127.0.0.1:8000`. Interactive docs are available at `/docs`.

## Endpoints

| Method | Path | Description |
| :--- | :--- | :--- |
| POST | `/users` | Create auth user + public profile |
| GET | `/users/{user_id}` | Get a user |
| DELETE | `/users/{user_id}` | Delete user, events, categories, and auth user |
| GET | `/users/{user_id}/events` | List events (`start_time`, `end_time` optional) |
| POST | `/users/{user_id}/events` | Create an event |
| GET | `/events/{event_id}` | Get an event |
| PATCH | `/events/{event_id}` | Update an event |
| DELETE | `/events/{event_id}` | Delete an event |
