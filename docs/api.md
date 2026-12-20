# API reference

Base URL: `http://localhost:3000`. Protected endpoints require `Authorization: Bearer <accessToken>`.

## Public endpoints

- `GET /` — basic API response.
- `GET /health` — database connectivity health check.
- `POST /auth/register` — validates and creates an account.
- `POST /auth/login` — validates credentials and returns a short-lived access token.

## Authenticated endpoints

- `GET /auth/profile` — current user profile.
- `GET /tasks` — current user's tasks.
- `POST /tasks` — create a task. Optional dates are ISO-8601; estimated duration is 5–480 minutes.
- `PATCH /tasks/:id` — update an owned task; validates date order and input values.
- `DELETE /tasks/:id` — delete an owned task.
- `GET /analytics?period=week|month` — actual task counts, focus totals, categories, priorities, and daily trend.
- `GET /focus-sessions` — recent focus history (up to 50 entries).
- `POST /focus-sessions` — record a completed session: `{ "id": "<uuid>", "durationMinutes": 25, "taskId": "<optional-owned-task-uuid>" }`.
- `POST /schedule/preview` — preview task blocks and breaks from `{ "availableFrom": "<ISO date>", "availableUntil": "<ISO date>", "breakEveryMinutes": 90, "breakDurationMinutes": 10 }`.
- `POST /schedule/apply` — atomically apply chosen task starts: `{ "assignments": [{ "taskId": "<uuid>", "scheduledAt": "<ISO date>" }] }`.
- `POST /assistant/preview` — send an explicit user prompt and the current user's pending tasks to a configured AI provider; returns a validated order and rationale without modifying data.

AI calls require API-side `AI_BASE_URL`, `AI_MODEL`, and `AI_API_KEY`. The provider must implement the OpenAI-compatible chat-completions endpoint. The API does not expose the key to web/mobile clients.

DTO validation rejects unknown fields, malformed values, and invalid scheduling data. API schema updates are versioned in `apps/api/prisma/migrations`.
