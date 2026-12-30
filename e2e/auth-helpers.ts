import { expect, type Page } from "@playwright/test";

const MAILBOX = "http://127.0.0.1:54324/api/v1";

export async function signUp(page: Page, email: string) {
  await page.goto("/signup");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel(/Password/).fill("rahasia123");
  await page.getByRole("button", { name: "Daftar" }).click();
  await expect(page.getByRole("main").getByRole("status")).toContainText(
    "Cek email",
  );
}

export async function confirmationLink(
  page: Page,
  email: string,
  subject = "Konfirmasi",
) {
  let id: string | undefined;
  await expect
    .poll(async () => {
      const res = await page.request.get(`${MAILBOX}/search`, {
        params: { query: `to:${email} subject:${subject}` },
      });
      id = (await res.json()).messages[0]?.ID;
      return id;
    })
    .toBeTruthy();
  const mail = await page.request.get(`${MAILBOX}/message/${id}`);
  return (await mail.json()).HTML.match(/href="([^"]+)"/)[1].replaceAll(
    "&amp;",
    "&",
  );
}

export const hasSession = async (page: Page) =>
  (await page.context().cookies()).some((c) =>
    /-auth-token(\.\d+)?$/.test(c.name),
  ); // not the PKCE code-verifier cookie

export async function confirm(page: Page, link: string) {
  await page.goto(link);
  await page.getByRole("button", { name: "Konfirmasi" }).click();
}
