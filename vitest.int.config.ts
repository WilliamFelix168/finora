import { existsSync } from "node:fs";
import { defineConfig } from "vitest/config";

// Workers inherit this, so src/db/client.ts finds DATABASE_URL.
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

export default defineConfig({
  test: { include: ["**/*.int.test.ts"], fileParallelism: false },
});
