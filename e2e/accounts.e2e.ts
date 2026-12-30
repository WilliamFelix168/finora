import { expect, test } from "@playwright/test";
import postgres from "postgres";
import { confirm, confirmationLink, signUp } from "./auth-helpers";

test("create, edit, archive and reopen an account", async ({ page }) => {
  const email = `e2e-accounts-${Date.now()}@mail.test`;
  await signUp(page, email);
  await confirm(page, await confirmationLink(page, email));
  await page.getByRole("link", { name: "Akun dan saldo" }).click();
  await expect(page.getByText("Belum ada akun aktif.")).toBeVisible();

  const add = page.locator("section");
  const name = `Rekening${"x".repeat(42)}`;
  await add.getByLabel("Nama akun").fill(name);
  await add.getByLabel("Tunai").check();
  await add.getByLabel("Saldo awal").fill("1.5rb");
  await add.getByRole("button", { name: "Simpan" }).click();
  await expect(add.getByRole("alert")).toContainText("Nominal tidak valid");
  // A rejected form keeps what the user typed.
  await expect(add.getByLabel("Nama akun")).toHaveValue(name);
  await expect(add.getByLabel("Tunai")).toBeChecked();

  await add.getByLabel("Saldo awal").fill("50rb");
  await add.getByRole("button", { name: "Simpan" }).click();
  await expect(add.getByRole("status")).toHaveText("Akun tersimpan.");
  await expect(add.getByLabel("Nama akun")).toHaveValue("");

  const card = page.getByRole("listitem").filter({ hasText: name });
  await expect(card).toContainText("Tunai");
  await expect(card).toContainText("Rp50.000");
  await card.getByText("Ubah").click();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);

  await card.getByRole("button", { name: "Arsipkan" }).click();
  await expect(card.getByRole("alert")).toContainText("Saldo belum Rp0");

  // No entry form exists yet (T5.2), so the expense goes in directly.
  process.loadEnvFile(".env.local");
  const sql = postgres(process.env.DATABASE_URL as string, { max: 1 });
  await sql`insert into entries (user_id, type, date, amount, account_id, category_id)
    select a.user_id, 'expense', a.opening_date, 60000, a.id, c.id
    from accounts a join auth.users u on u.id = a.user_id
    join categories c on c.user_id = a.user_id and c.name = 'Makan'
    where u.email = ${email}`;
  await sql.end();
  await page.reload();
  await expect(card).toContainText("-Rp10.000");
  await expect(card).toContainText("Saldo di bawah Rp0");

  await card.getByText("Ubah").click();
  await card.getByLabel("Saldo awal").fill("60.000");
  await card.getByRole("button", { name: "Simpan" }).click();
  await expect(card.getByRole("status")).toHaveText("Akun tersimpan.");
  await expect(card).not.toContainText("Saldo di bawah Rp0");
  await card.getByRole("button", { name: "Arsipkan" }).click();
  await expect(page.getByText("Belum ada akun aktif.")).toBeVisible();

  await page.getByText("Diarsipkan (1)").click();
  await page.getByRole("button", { name: "Buka lagi" }).click();
  await expect(card.getByText("Ubah")).toBeVisible();
});
