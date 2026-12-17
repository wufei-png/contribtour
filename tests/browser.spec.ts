import { test, expect } from "@playwright/test";
test("pause, inspect, return and share an exact step", async ({ page }) => {
  await page.goto("/preview/#lang=en");
  await page.locator(".hero .play").click();
  await page.locator(".path button").nth(1).click();
  const url = page.url();
  const caption = await page.locator(".caption").innerText();
  await page.locator(".controls .play").click();
  await expect
    .poll(() =>
      page
        .locator("progress")
        .first()
        .evaluate((x) => (x as HTMLProgressElement).value),
    )
    .toBeGreaterThan(0);
  await page.getByRole("button", { name: "Evidence", exact: true }).click();
  await page.locator("[data-view=sun]").click();
  await expect(page.locator("canvas").first()).toBeVisible();
  await page.locator("aside button").first().click();
  expect(page.url()).toBe(url);
  await expect(page.locator(".controls .play")).toContainText("Play");
  await page.reload();
  await expect(page.locator(".caption")).toHaveText(caption);
  await expect(page.locator(".caption")).toBeInViewport();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
});
test("filter by actor and query, then open the network", async ({ page }) => {
  await page.goto("/preview/#lang=en");
  await page.locator("[data-view=people]").click();
  await page.locator(".people g").first().click();
  await expect(page.locator("[aria-label=Collaborators]")).not.toHaveValue("");
  await page.locator("input[type=search]").fill("no-matches-test");
  await expect(page.locator(".entry")).toHaveCount(0);
  await page.locator("button").filter({ hasText: "Clear" }).click();
  await page.locator("[data-view=map]").click();
  await expect(page.locator("canvas").first()).toBeVisible();
});
test("editing cancels prior approval and private draft can be restored", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByText("Add case", { exact: false }).click();
  const box = page.locator("input[type=checkbox]");
  await box.check();
  await page.locator("textarea").first().fill("A changed claim");
  await expect(box).not.toBeChecked();
  await page.reload();
  await page.getByText("Restore browser draft").click();
  await expect(page.locator("textarea").first()).toHaveValue("A changed claim");
  await expect(page.getByText("Export approved tours")).toBeDisabled();
});
