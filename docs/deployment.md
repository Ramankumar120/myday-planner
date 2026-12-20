# Deployment

## Railway demo deployment (recommended)

Railway is the shortest free/low-cost path for an interview demo because it can host the PostgreSQL, API, and web services in one project.

1. Create/login to Railway in the browser:

```powershell
railway login
```

2. Create a project and provision PostgreSQL:

```powershell
railway init
railway add --database postgres
```

3. Create two GitHub deployments in the Railway project:
   - API service: repository root, Dockerfile `apps/api/Dockerfile`, config `railway.toml`.
   - Web service: repository root, Dockerfile `apps/web/Dockerfile`, config `apps/web/railway.toml`.

Configure the API variables:

```text
DATABASE_URL=<Railway PostgreSQL DATABASE_URL>
JWT_SECRET=<generate with: node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))">
PORT=3000
CORS_ORIGINS=<public web URL, for example https://myday-web.up.railway.app>
```

Add a migration service in Railway using Dockerfile `apps/api/Dockerfile.migrate`. Set `DATABASE_URL` on this service and deploy it. Its command runs `npm run migrate:deploy` once. Then confirm the migration service exits successfully.

Alternatively, run migrations locally through the Railway CLI:

```powershell
railway run --service myday-api npm run migrate:deploy
```

After creating the API public domain, set the web build variable:

```text
VITE_API_URL=https://<public-api-domain>
```

Redeploy the web service, then set the API `CORS_ORIGINS` to the public web domain and redeploy the API.

Use these final smoke checks:

```powershell
curl.exe https://<public-api-domain>/health
curl.exe -I https://<public-web-domain>
```

## Local Docker

Copy `apps/api/.env.example` to `apps/api/.env`, generate a unique `JWT_SECRET`, then run:

```powershell
docker compose --env-file apps\api\.env -f infra\docker-compose.yml up --build
```

The web UI is served at `http://localhost:5173`; the API is at `http://localhost:3000`. The local Compose PostgreSQL credentials are development-only.

## AWS ECS/Fargate template

`infra/aws/ecs-fargate.json` defines ECR repositories, an ECS/Fargate cluster and services, an HTTPS application load balancer, CloudWatch log groups, task roles, and restricted security groups. It is a deployment template only; it has not been deployed or validated against an AWS account.

Before creating the stack, obtain approval for AWS cost and prepare:

- A VPC with at least two public subnets for the ALB and two private subnets for Fargate, across Availability Zones. Private subnets need NAT egress or suitable VPC endpoints for ECR, CloudWatch Logs, and Secrets Manager.
- A private managed PostgreSQL database in the same VPC, with backups/encryption enabled. Attach the stack's `DatabaseSecurityGroupId` output to the database.
- Two Secrets Manager secrets in the stack's region: one whose complete `SecretString` is the production `DATABASE_URL`, and one whose complete `SecretString` is a unique random `JWT_SECRET` of at least 32 characters. Pass their ARNs, never secret values, to CloudFormation.
- An ACM certificate in the same region covering both the app and API hostnames, plus the approved domain and DNS access.

Initial provisioning uses `DesiredCount=0`, so no tasks start before images exist. Deploy with `CAPABILITY_IAM`, then build and push:

```powershell
aws cloudformation deploy `
  --template-file infra\aws\ecs-fargate.json `
  --stack-name myday-planner `
  --region REPLACE_WITH_APPROVED_REGION `
  --capabilities CAPABILITY_IAM `
  --parameter-overrides `
    ServiceName=myday-planner `
    VpcId=vpc-REPLACE_ME `
    'PublicSubnetIds=subnet-PUBLIC1,subnet-PUBLIC2' `
    'PrivateSubnetIds=subnet-PRIVATE1,subnet-PRIVATE2' `
    CertificateArn=arn:aws:acm:REGION:ACCOUNT:certificate/REPLACE_ME `
    DomainName=example.com `
    DatabaseUrlSecretArn=arn:aws:secretsmanager:REGION:ACCOUNT:secret:REPLACE_ME `
    JwtSecretArn=arn:aws:secretsmanager:REGION:ACCOUNT:secret:REPLACE_ME `
    DesiredCount=0
```

Replace every placeholder with reviewed values; do not put secret contents on the command line. Read the resulting ECR repository URIs and cluster/task outputs with `aws cloudformation describe-stacks`.

1. The API runtime image from `apps/api/Dockerfile` target `runtime`, tagged with the chosen immutable `ImageTag`.
2. The API migration image from the same Dockerfile target `build`, tagged with `MigrationImageTag`.
3. The web image from `apps/web/Dockerfile`, passing `VITE_API_URL=https://<api-hostname>` at build time.

Run the stack's `MigrationTaskDefinitionArn` once in the private subnets using `ApiTaskSecurityGroupId`, and confirm the task exits successfully before setting `DesiredCount` to at least 1. Then create DNS aliases for both output hostnames to `LoadBalancerDnsName`, and verify the HTTPS web page and `/health` endpoint. Do not send traffic until database backups, restore procedures, logs, and production secrets have been reviewed.

The template does not create the VPC, NAT gateways, database, DNS records, ACM certificate, or secret values. It has no autoscaling, WAF, or automated rollback of database migrations; these remain infrastructure and release decisions.

## Production status

AWS deployment is **not deployed**. No AWS account, region, domain, ECR image, TLS certificate, or paid service has been assumed. The ECS/Fargate template is a starting configuration and is not a substitute for account-specific review; the local Compose file is not a production deployment configuration.

Before production, provision private PostgreSQL with backups, a managed secret store, HTTPS ingress, monitoring/logging, database migration execution as a release step, and an approved compute target such as ECS/Fargate. Configure `DATABASE_URL`, `JWT_SECRET`, `PORT`, `CORS_ORIGINS`, `VITE_API_URL`, and external provider credentials through secret management. Do not use the development Compose database password.

## Required manual approvals

1. Approve an AWS account/region and the monthly cost estimate before provisioning RDS, ECS, load balancing, or Redis.
2. Create and validate the production domain and DNS records.
3. Configure HTTPS certificates and production CORS/API URLs.
4. Create managed database and secret-store resources, then supply secrets through the platform.
5. Approve production migrations and verify backups/restore procedures.
6. Run smoke tests and confirm monitoring/alerting before public traffic.

Google OAuth consent, AI-provider billing, Firebase account setup, and mobile store signing/publishing are separate external steps and are not configured here.
