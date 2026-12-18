import { test, expect } from "@playwright/test";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";

for (const width of [360, 768, 1440]) {
  test("APK download " + width, async ({ page }) => {
    test.setTimeout(60000);
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ colorScheme: width === 768 ? "dark" : "light" });
    await page.goto("/");
    await page
      .locator("nav")
      .getByText("软件发布中心", { exact: true })
      .click();
    await expect(page).toHaveURL(/#releases$/);
    await expect(page.locator(".download")).toHaveCount(0);
    await page.getByRole("link", { name: /吃了吗/ }).click();
    await expect(page).toHaveURL(/#releases\/chilema$/);
    await page.reload();
    await expect(page.getByRole("heading", { name: /吃了吗/ })).toBeVisible();
    await expect(page.getByText("正在筹备中", { exact: false })).toHaveCount(0);
    await page.screenshot({
      animations: "disabled",
      path: "test-results/release-" + width + ".png",
      fullPage: true,
    });
    await page.locator("summary").click();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    const pending = page.waitForEvent("download");
    await page.getByRole("link", { name: "下载安卓 APK" }).click();
    const download = await pending;
    expect(download.suggestedFilename()).toBe("chilema-5.0.apk");
    const bytes = await readFile(await download.path());
    expect(bytes.byteLength).toBe(210807);
    await expect(page.locator("details")).toContainText(
      createHash("sha256").update(bytes).digest("hex"),
    );
    await page.route("https://**", (route) => route.abort());
    await page.getByRole("link", { name: "打开网页版" }).click();
    await expect(page).toHaveURL(/\/chilema\/$/);
    await expect(page).toHaveTitle("吃了吗");
    await page.locator("#guide-later").click();
    await page.locator("#messages-text .meal-row button").nth(2).click();
    await expect(page.locator("#messages-text")).toContainText("本地菜谱", { timeout: 40000 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
  });
}
