import { test, expect } from "@playwright/test";
test.use({ channel: "chrome" });
test("Локальный тренажёр и офлайн", async ({ page, context }) => {
  await page.goto("http://localhost:4173");
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await expect(page.locator(".card")).toHaveCount(10);
  await page.screenshot({ path: "test-results/home.png" });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.reload();
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator(".card")).toHaveCount(10);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    375,
  );
  await page.locator(".card").nth(1).click();
  await page.getByText("Встреча поездов").click();
  await page.getByPlaceholder("Числовой ответ").fill("3");
  await page.getByText("Проверить", { exact: true }).click();
  await page.reload();
  await page.locator("aside button").nth(2).click();
  await page.locator(".row").click();
  await page.getByPlaceholder("Числовой ответ").fill("2");
  await page.getByText("Проверить", { exact: true }).click();
  await expect(page.locator("article")).toContainText("Верно!");
  await page.locator("aside button").first().click();
  await page.locator(".card").nth(4).click();
  await page.getByText("Исчезнувшая выручка").click();
  for (const i of [0, 2, 3]) await page.locator(".option").nth(i).click();
  await expect(page.locator(".option").nth(1)).toBeDisabled();
  await page.getByText("Сбой выгрузки", { exact: true }).click();
  await page
    .locator("textarea")
    .fill(
      "Чеки и банк в норме, вторая касса не синхронизирована. Повторить выгрузку для проверки.",
    );
  await page.getByText("Сравнить с разбором").click();
  for (const c of await page.getByRole("checkbox").all()) await c.check();
  await page.getByText("Сохранить самооценку").click();
  await expect(page.locator("article")).toContainText("Верно!");
  await page.locator("aside button").last().click();
  await page.reload();
  await expect(page.locator(".shell")).toHaveClass(/dark/);
  await page.locator("aside button").nth(4).click();
  await expect(page.locator("details")).toHaveCount(3);
  await page.locator("aside button").first().click();
  await page.locator(".card").nth(9).click();
  await page.getByText("Накопительный отчёт").click();
  await expect(page.locator("figure svg").first()).toBeVisible();
  await page.locator("aside button").first().click();
  await page.locator(".card").nth(2).click();
  await page.getByText("Кофе на вокзале").click();
  await expect(page.getByText("Сравнить с разбором")).toBeDisabled();
  await page.locator("textarea").fill("12000 × 0,1 × 1,1 = 1320 чашек");
  await page.getByText("Сравнить с разбором").click();
  await page.getByText("Сохранить самооценку").click();
  await expect(page.locator("article")).toContainText("Стоит повторить");
  await page.locator("aside button").nth(3).click();
  await expect(page.locator("article")).toContainText("из 200");
});
