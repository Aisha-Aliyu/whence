import { defineConfig, devices } from "@playwright/test";

/*
 * End-to-end tests: the real web app, the real API and a real Postgres, with
 * local fakes for Supabase Auth and Workers AI (e2e/fakes.mjs). They need a
 * Postgres they may write to, in E2E_DATABASE_URL.
 */

const FAKES = "http://127.0.0.1:54321";
const API = "http://127.0.0.1:8100";
const WEB = "http://localhost:3100";
const database = process.env.E2E_DATABASE_URL ?? "";

export default defineConfig({
  testDir: "e2e",
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL: WEB, trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    { command: "node e2e/fakes.mjs", url: `${FAKES}/health`, reuseExistingServer: false },
    {
      command: "uv run alembic upgrade head && uv run uvicorn app.main:create_app --factory --port 8100",
      cwd: "../api",
      url: `${API}/healthz`,
      timeout: 120_000,
      reuseExistingServer: false,
      env: {
        DATABASE_URL: database,
        SUPABASE_URL: FAKES,
        CLOUDFLARE_ACCOUNT_ID: "e2e",
        CLOUDFLARE_API_TOKEN: "e2e",
        CLOUDFLARE_API_BASE: `${FAKES}/client/v4`,
      },
    },
    {
      command: "pnpm build && pnpm start --port 3100",
      url: WEB,
      timeout: 300_000,
      reuseExistingServer: false,
      env: {
        SUPABASE_URL: FAKES,
        SUPABASE_PUBLISHABLE_KEY: "e2e",
        API_URL: API,
        SITE_URL: WEB,
        NEXT_TELEMETRY_DISABLED: "1",
      },
    },
  ],
});
