import { defineConfig, devices } from "@playwright/test";
import path from "node:path";

const projectRoot = __dirname;
const port = Number(process.env.PLAYWRIGHT_PORT ?? "3100");
const baseURL = `http://127.0.0.1:${port}`;
const useProductionServer =
  process.env.PLAYWRIGHT_USE_PRODUCTION_SERVER === "1";
const databaseUrl =
  process.env.DATABASE_URL ??
  "postgresql://student_path:student_path@127.0.0.1:5433/student_path?schema=public";
process.env.DATABASE_URL ??= databaseUrl;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  globalSetup: "./tests/e2e/global-setup.ts",
  reporter: [["list"], ["html", { open: "never" }]],
  expect: { timeout: 20_000 },
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        channel:
          process.env.PLAYWRIGHT_USE_SYSTEM_CHROME === "1"
            ? "chrome"
            : undefined,
      },
    },
  ],
  webServer: {
    command: `npm run ${useProductionServer ? "start" : "dev"} -- --port ${port}`,
    url: `${baseURL}/api/health`,
    reuseExistingServer: process.env.PLAYWRIGHT_REUSE_SERVER === "1",
    timeout: 120_000,
    env: {
      ...process.env,
      DATABASE_URL: databaseUrl,
      AUTH_SECRET: "e2e-auth-secret-at-least-32-characters-long",
      AUTH_TRUST_HOST: "true",
      AUTH_URL: baseURL,
      SIGNATURE_SECRET: "e2e-signature-secret",
      CRON_SECRET: "e2e-cron-secret",
      INTEGRATION_MODE: "mock",
      STORAGE_PATH: path.join(projectRoot, "storage"),
      TZ: "Europe/Moscow",
    },
  },
});
