# Architecture

## Current layout

- `apps/web`: React 19, Vite, TypeScript, Tailwind CSS v4, React Router, and the existing React Three Fiber scene.
- `apps/api`: NestJS modules for authentication, tasks, analytics, schedule previews, focus sessions, and health.
- `apps/api/prisma`: PostgreSQL schema and ordered migrations.
- `apps/mobile`: initial Expo/React Native client for authentication, task CRUD, and focus sessions.
- `infra/docker-compose.yml`: local PostgreSQL, API, and static web container setup.

The API is a modular monolith. JWT-authenticated controllers obtain the user ID from the validated JWT strategy and pass it into every data query. Task records and focus sessions have user foreign keys; task updates/deletes and focus-task associations are scoped to that user.

## Scheduling and analytics

`POST /schedule/preview` is read-only. It orders pending unscheduled tasks by due date, then priority, reserves existing scheduled tasks, avoids overlaps, inserts configured break blocks, and reports tasks that do not fit. `POST /schedule/apply` only stores a user-confirmed preview and checks ownership, due dates, and overlaps inside a transaction. It does not silently move already scheduled tasks.

Analytics are calculated from persisted task and focus-session data. Empty accounts return zero counts and empty-valued trends rather than fabricated statistics.

## Current platform limitations

Reminder notifications use the browser Notification API and a browser-local deduplication key. They are checked while the dashboard is open; closing the browser stops scheduling. No Redis/BullMQ worker, Web Push subscription persistence, Firebase delivery, or service-worker push handler is implemented yet.

The web and mobile focus timers record completed sessions in PostgreSQL. A client-generated UUID makes retries idempotent; this is productivity tracking, not tamper-proof timekeeping. Mobile auth tokens use Expo SecureStore.

The AI assistant only works when `AI_BASE_URL`, `AI_MODEL`, and `AI_API_KEY` are configured on the API. A user must submit a prompt before pending task details are sent to that provider. Provider output is validated against that user's task IDs, and the assistant never writes a schedule.

## Planned integration boundaries

Google Calendar, an AI provider, Redis/BullMQ reminders, and Firebase should remain server-side integrations. Credentials belong in environment/secret stores, never in `VITE_*` variables or committed files. OAuth consent, provider billing, and external sync are not configured.
