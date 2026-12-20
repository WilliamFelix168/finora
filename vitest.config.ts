import { defineConfig } from "vitest/config";

// Integration tests need a running local Supabase, so `npm test` skips them; use `npm run test:int`.
export default defineConfig({
  test: { exclude: ["**/node_modules/**", "**/*.int.test.ts"] },
});
