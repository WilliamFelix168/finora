import { expect, type Page, test } from "@playwright/test";
import { confirm, confirmationLink, signUp } from "./auth-helpers";

async function requestReset(page: Page, email: string) {
  await page.goto("/forgot-password");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Kirim link" }).click();
  await expect(page.getByRole("main").getByRole("status")).toHaveText(
    "Kalau email itu terdaftar, link atur ulang password sudah dikirim.",
  );
}

async function login(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Masuk" }).click();
}

async function setPassword(page: Page, link: string, password: string) {
  await page.goto(link);
  await page.getByLabel(/Password baru/).fill(password);
  await page.getByRole("button", { name: "Simpan password" }).click();
}

test("password reset", async ({ page, browser }) => {
  const email = `e2e-reset-${Date.now()}@mail.test`;
  await signUp(page, email);
  await confirm(page, await confirmationLink(page, email));
  await expect(page).toHaveURL("/");
  const oldDevice = page;

  const context = await browser.newContext();
  const phone = await context.newPage();
  await phone.goto("/login");
  await phone.getByRole("link", { name: "Lupa password?" }).click();
  await expect(phone).toHaveURL("/forgot-password");
  await requestReset(phone, `no-${email}`);
  await requestReset(phone, email);
  const link = await confirmationLink(phone, email, "password");

  // A short password must not use up the link.
  await setPassword(phone, link, "1234567");
  await expect(phone.getByRole("main").getByRole("alert")).toHaveText(
    "Password minimal 8 karakter.",
  );
  // Neither must one longer than Supabase accepts.
  await setPassword(phone, link, "x".repeat(73));
  await expect(phone.getByRole("main").getByRole("alert")).toHaveText(
    "Password maksimal 72 karakter.",
  );
  await setPassword(phone, link, "rahasia-baru");
  await expect(phone).toHaveURL("/");

  await oldDevice.reload();
  await expect(oldDevice).toHaveURL("/login");

  await context.clearCookies();
  await setPassword(phone, link, "rahasia-lain");
  await expect(phone).toHaveURL("/auth/invalid-link");
  await phone.getByRole("link", { name: "Ke halaman masuk" }).click();
  await expect(phone).toHaveURL("/login");

  await login(phone, email, "rahasia123");
  await expect(phone.getByRole("main").getByRole("alert")).toContainText(
    "Gagal masuk",
  );
  await login(phone, email, "rahasia-baru");
  await expect(phone).toHaveURL("/");
  await context.close();
});
