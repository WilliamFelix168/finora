import { expect, test } from "@playwright/test";
import { confirm, confirmationLink, hasSession, signUp } from "./auth-helpers";

test("confirmation link signs the user in, only once", async ({ page }) => {
  const email = `e2e-confirm-${Date.now()}@mail.test`;
  await signUp(page, email);
  expect(await hasSession(page)).toBe(false);
  const link = await confirmationLink(page, email);

  // Opening alone (an email scanner) must not use up the token.
  await page.goto(link);
  await expect(page.getByRole("button", { name: "Konfirmasi" })).toBeVisible();
  expect(await hasSession(page)).toBe(false);

  await confirm(page, link);
  await expect(page).toHaveURL("/");
  await expect(page.getByText(`Masuk sebagai ${email}`)).toBeVisible();
  expect(await hasSession(page)).toBe(true);

  await page.context().clearCookies();
  await confirm(page, link);
  await expect(page).toHaveURL("/auth/invalid-link");
  expect(await hasSession(page)).toBe(false);
});

test("invalid link shows an error and creates no session", async ({ page }) => {
  const heading = page.getByRole("main").getByRole("heading");
  await page.goto("/auth/confirm");
  await expect(heading).toHaveText("Link tidak berlaku");
  await confirm(page, "/auth/confirm?token_hash=salah");
  await expect(heading).toHaveText("Link tidak berlaku");
  expect(await hasSession(page)).toBe(false);
});

test("registered email gets the same sign-up message", async ({ page }) => {
  const email = `e2e-again-${Date.now()}@mail.test`;
  await signUp(page, email);
  // Unconfirmed: wait past auth.email.max_frequency (1s).
  await page.waitForTimeout(1500);
  await signUp(page, email);

  await confirm(page, await confirmationLink(page, email));
  await page.context().clearCookies();
  await signUp(page, email);
});
