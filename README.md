# MyDay Planner

MyDay Planner is an existing React/Vite web app backed by NestJS, Prisma, and PostgreSQL. It preserves the dark dashboard and Three.js hero scene.

## Current implementation

- JWT registration, login, and user profile endpoints.
- User-scoped task create/read/update/delete with categories, priorities, schedule/due dates, estimated duration, and saved reminder preferences.
- Dashboard browser reminders while the dashboard is open and browser notifications are permitted.
- Authenticated weekly/monthly task and focus analytics based on database records.
- Focus timer with saved, idempotent session history.
- Priority/deadline-aware schedule preview with break suggestions; schedules are only written after explicit confirmation.
- Monthly/weekly/daily calendar views with explicit drag/drop or keyboard-accessible rescheduling and API overlap checks.
- Optional server-side AI task-order suggestions; no task data is sent until the user submits a prompt, and the AI never writes changes.
- Initial Expo mobile client for account registration/login, task CRUD, and a persisted focus timer; auth tokens are stored with SecureStore.
- Additive Prisma migration for task duration and focus sessions.
- Dockerfiles and a local Compose setup for PostgreSQL, API, and web app.
- Parameterized AWS CloudFormation starting template for ECS/Fargate, ECR, HTTPS ALB routing, task secrets, and logs; it does not provision a database or deploy itself.

## Local development (Windows PowerShell)

Prerequisites: Node.js 22+, npm, and Docker Desktop (or a local PostgreSQL 17 server).

1. Copy the API environment template and replace `JWT_SECRET` with a random value:

   ```powershell
   Copy-Item apps\api\.env.example apps\api\.env
   node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
   ```

   Put the generated value in `apps\api\.env`. Do not commit `.env` files.

2. Start the local database:

   ```powershell
   docker compose -f infra\docker-compose.yml up -d postgres
   ```

3. Install API dependencies, apply safe additive migrations, and start the API:

   ```powershell
   Set-Location apps\api
   npm ci
   npx prisma migrate deploy
   npm run start:dev
   ```

4. In another terminal, install and start the web app:

   ```powershell
   Set-Location apps\web
   npm ci
   npm run dev
   ```

   Open `http://localhost:5173`. The API health check is at `http://localhost:3000/health`.

To run the entire local Docker stack (including its PostgreSQL container):

```powershell
docker compose --env-file apps\api\.env -f infra\docker-compose.yml up --build
```

The Compose stack uses a local-only PostgreSQL password in `infra/docker-compose.yml`. Do not reuse it outside local development.

## Mobile development

```powershell
Copy-Item apps\mobile\.env.example apps\mobile\.env
Set-Location apps\mobile
npm ci
npm start
```

Set `EXPO_PUBLIC_API_URL` to an address reachable from the device. Android emulators generally use `http://10.0.2.2:3000`; a physical phone needs the development computer's LAN IP. This public URL is not a secret. The mobile app currently covers auth, basic task management, and focus sessions; it does not yet have web feature parity or a store-ready release configuration.

## Validation commands

```powershell
Set-Location apps\api
npm run build
npm test
npm run lint

Set-Location ..\web
npm run build
npm run lint
```

See [architecture](docs/architecture.md), [API reference](docs/api.md), [testing guide](docs/testing.md), [deployment guide](docs/deployment.md), and [troubleshooting](docs/troubleshooting.md).

## Not yet production-ready

The mobile app is an initial functional client, not feature-complete or store-ready. Persistent server-side reminders, Google Calendar OAuth/sync, a configured AI provider, refresh-token rotation, and rate limiting remain incomplete. Browser reminders require the dashboard to remain open. No external credentials, paid services, deployments, or production integrations have been configured or verified. The AWS template is un-deployed and requires account-specific review and infrastructure supplied by the owner.

## Human action checklist

- [ ] Create/approve Google Cloud OAuth credentials and configure the redirect URI before enabling Google Calendar sync.
- [ ] Create an AI provider account and configure `AI_BASE_URL`, `AI_MODEL`, and `AI_API_KEY` if enabling the optional AI endpoint.
- [ ] Configure Firebase project/service-account credentials before enabling mobile push delivery.
- [ ] Review AWS account, region, expected costs, and approve deployment before provisioning paid infrastructure.
- [ ] Prepare the VPC/subnets, NAT or VPC endpoints, managed PostgreSQL, Secrets Manager values, and ACM certificate required by [the AWS ECS/Fargate template](infra/aws/ecs-fargate.json).
- [ ] Configure a production domain, DNS, TLS certificates, and production CORS origins.
- [ ] Review production secrets and database backup/restore policy.
- [ ] Create Apple Developer and Google Play Console accounts; approve any enrollment or publishing fees.
- [ ] Set unique iOS bundle and Android package identifiers, build/sign the mobile app, and complete store review.
- [ ] Complete end-to-end testing against the production domain and external services before launch.
