import { expect, type Page, test } from "@playwright/test";
import { confirm, confirmationLink, hasSession, signUp } from "./auth-helpers";

const sessionCookies = async (page: Page) =>
  (await page.context().cookies())
    .filter((c) => /-auth-token(\.\d+)?$/.test(c.name))
    .sort((a, b) => a.name.localeCompare(b.name));

const sessionValue = async (page: Page) =>
  (await sessionCookies(page)).map((c) => c.value).join("");

// Rewrites expires_at in the cookie ("base64-" + base64url JSON, maybe chunked).
async function expireAccessToken(page: Page) {
  const cookies = await sessionCookies(page);
  const json = Buffer.from(
    (await sessionValue(page)).slice("base64-".length),
    "base64url",
  ).toString();
  const expired = JSON.stringify({ ...JSON.parse(json), expires_at: 1 }); // not 0: supabase-js reads 0 as "no expiry"
  const value = `base64-${Buffer.from(expired).toString("base64url")}`;
  const size = cookies[0].value.length;
  await page.context().addCookies(
    cookies.map((c, i) => ({
      ...c,
      value: value.slice(i * size, (i + 1) * size),
    })),
  );
  return value;
}

async function login(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Masuk" }).click();
}

test("login: one generic error, then success, then logout", async ({
  page,
}) => {
  const email = `e2e-login-${Date.now()}@mail.test`;
  await signUp(page, email);
  await confirm(page, await confirmationLink(page, email));
  await page.context().clearCookies();

  const alert = page.getByRole("main").getByRole("alert");
  for (const [address, password] of [
    [email, "salah-salah"],
    [`no-${email}`, "rahasia123"],
  ]) {
    await login(page, address, password);
    await expect(alert).toHaveText(
      "Gagal masuk. Cek email, password, dan konfirmasi email kamu.",
    );
  }
  expect(await hasSession(page)).toBe(false);

  await login(page, email, "rahasia123");
  await expect(page).toHaveURL("/");
  expect(await hasSession(page)).toBe(true);

  // An expired access token is refreshed, not treated as signed out.
  const before = await expireAccessToken(page);
  await page.reload();
  await expect(page.getByText(`Masuk sebagai ${email}`)).toBeVisible();
  expect(await sessionValue(page)).not.toBe(before);

  await page.getByRole("button", { name: "Keluar" }).click();
  await expect(page).toHaveURL("/login");
  expect(await hasSession(page)).toBe(false);
  await page.goto("/");
  await expect(page).toHaveURL("/login");
});

test("logout on one device closes the others at once", async ({
  page,
  browser,
}) => {
  const email = `e2e-devices-${Date.now()}@mail.test`;
  await signUp(page, email);
  await confirm(page, await confirmationLink(page, email));
  await expect(page).toHaveURL("/");

  const otherDevice = await browser.newContext();
  const other = await otherDevice.newPage();
  await login(other, email, "rahasia123");
  await expect(other).toHaveURL("/");
  await other.getByRole("button", { name: "Keluar" }).click();
  await expect(other).toHaveURL("/login");

  await page.reload();
  await expect(page).toHaveURL("/login");
  await otherDevice.close();
});
