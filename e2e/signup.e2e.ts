import { expect, test } from "@playwright/test";

test("sign-up rejects a short password, then asks to check email", async ({
  page,
}) => {
  await page.goto("/signup");
  // Creates a real user on the local stack; a unique address keeps reruns independent.
  await page.getByLabel("Email").fill(`e2e-${Date.now()}@mail.test`);
  await page.getByLabel(/Password/).fill("1234567");
  await page.getByRole("button", { name: "Daftar" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText(
    "Password minimal 8 karakter.",
  );

  await page.getByLabel(/Password/).fill("rahasia123");
  await page.getByRole("button", { name: "Daftar" }).click();
  await expect(page.getByRole("main").getByRole("status")).toContainText(
    "Cek email",
  );
});
