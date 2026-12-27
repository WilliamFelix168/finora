import { expect, test } from "@playwright/test";

test("start page opens at 360 px without horizontal scroll", async ({
  page,
}) => {
  await page.goto("/login");
  await expect(page).toHaveTitle("Jadi Aset");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
