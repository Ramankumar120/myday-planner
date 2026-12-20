# Troubleshooting

## Web page does not open

- Confirm Vite prints `Local: http://localhost:5173/`.
- Start it from `apps\web` with `npm run dev`.
- If another Vite process owns port 5173, reuse its URL or stop that exact process before restarting; do not launch a duplicate.
- Run `npm run build` in `apps\web` to surface TypeScript errors.

## Login or task requests fail

- Confirm `http://localhost:3000/health` returns `{"status":"ok","database":"connected"}`.
- Check that `apps\api\.env` has a valid `DATABASE_URL` and `JWT_SECRET`, without sharing their values.
- Start PostgreSQL and apply migrations with `npx prisma migrate deploy` from `apps\api`.
- Confirm web `VITE_API_URL` and API `CORS_ORIGINS` match the local ports.

## Prisma migration fails

- Run `npx prisma migrate status` first.
- Keep existing migrations and database records; do not use `migrate reset` on a database with user data.
- Review the migration SQL and backup the database before any production change.

## PostgreSQL reports a read-only filesystem

- Do not run `prisma migrate reset`, `docker compose down -v`, `docker volume rm`, or filesystem repair against the live database.
- Preserve the Docker volume and take a verified backup/snapshot before attempting recovery.
- Inspect Docker Desktop disk/storage health and its filesystem logs. If the volume is mounted with `emergency_ro`, recovery may require stopping the database only after a backup and following Docker Desktop's supported repair/recovery procedure.

## Notifications are missing

Browser reminders currently require an open dashboard, a scheduled task, an enabled reminder, and browser notification permission. They are not delivered after the browser is closed.
