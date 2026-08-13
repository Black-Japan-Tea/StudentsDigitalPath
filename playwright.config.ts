import { defineConfig, devices } from "@playwright/test";
import path from "node:path";

const projectRoot = __dirname;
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
  use: {
    baseURL: "http://localhost:3000",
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
    command: "npm run dev",
    url: "http://localhost:3000/api/health",
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      ...process.env,
      DATABASE_URL: databaseUrl,
      AUTH_SECRET: "e2e-auth-secret-at-least-32-characters-long",
      AUTH_TRUST_HOST: "true",
      AUTH_URL: "http://localhost:3000",
      SIGNATURE_SECRET: "e2e-signature-secret",
      CRON_SECRET: "e2e-cron-secret",
      INTEGRATION_MODE: "mock",
      STORAGE_PATH: path.join(projectRoot, "storage"),
      TZ: "Europe/Moscow",
    },
  },
});
