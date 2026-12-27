import { expect, test } from "@playwright/test";

test("signed-out visitor is sent to login", async ({ page }) => {
  for (const path of ["/", "/halaman-apa-saja"]) {
    await page.goto(path);
    await expect(page).toHaveURL("/login");
  }
});

test("image requests are not redirected to login", async ({ request }) => {
  const response = await request.get("/tidak-ada.png", { maxRedirects: 0 });
  expect(response.status()).toBe(404);
});
