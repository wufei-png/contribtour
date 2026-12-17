import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.spec.ts",
  timeout: 30000,
  use: {
    baseURL: "http://127.0.0.1:4256",
    locale: "en-US",
    reducedMotion: "reduce",
  },
  webServer: {
    command: "npm run studio",
    url: "http://127.0.0.1:4256",
    env: {
      STUDIO_PORT: "4256",
      ATLAS_SNAPSHOT: "apps/site/dist/data.json",
      MODEL_URL: "",
      MODEL: "",
    },
  },
  projects: [
    {
      name: "chromium",
      use: {
        browserName: "chromium",
        channel: process.env.SYSTEM_CHROME ? "chrome" : undefined,
      },
    },
    { name: "firefox", use: { browserName: "firefox" } },
    {
      name: "webkit",
      use: { browserName: "webkit", viewport: { width: 390, height: 844 } },
    },
  ],
});
