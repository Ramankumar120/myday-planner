import { defineRailway, github, project, service } from "railway/iac";

export const partial = "myday-planner";

export default defineRailway(() => {
  const api = service("myday-api", {
    source: github("Ramankumar120/myday-planner"),
    build: {
      buildEnvironment: "V3",
      builder: "DOCKERFILE",
      dockerfilePath: "apps/api/Dockerfile",
    },
    start: "node dist/main.js",
    healthcheck: "/health",
    healthcheckTimeout: 120,
    replicas: { ams: 1 },
  });

  const web = service("myday-web", {
    source: github("Ramankumar120/myday-planner"),
    build: {
      buildEnvironment: "V3",
      builder: "DOCKERFILE",
      dockerfilePath: "apps/web/Dockerfile",
    },
    healthcheck: "/",
    healthcheckTimeout: 120,
    replicas: { ams: 1 },
  });

  const migrate = service("myday-migrate", {
    source: github("Ramankumar120/myday-planner"),
    build: {
      buildEnvironment: "V3",
      builder: "DOCKERFILE",
      dockerfilePath: "apps/api/Dockerfile.migrate",
    },
    start: "npm run migrate:deploy",
    replicas: { ams: 1 },
  });

  return project("intelligent-growth", {
    variables: { managed: false },
    resources: [api, web, migrate],
  });
});
