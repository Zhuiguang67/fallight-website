import { test, expect } from "@playwright/test";

for (const width of [360, 768, 1440]) {
  test("RLC simulator " + width, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({
      reducedMotion: "reduce",
      colorScheme: width === 768 ? "dark" : "light",
    });
    await page.goto("/#lab");
    await expect(page.locator("canvas")).toHaveCount(0);
    await page.getByRole("link", { name: /串联 RLC/ }).click();
    await expect(page).toHaveURL(/#lab\/rlc$/);
    await expect(
      page.getByRole("heading", { name: "串联 RLC 模拟器" }),
    ).toBeVisible();
    const wave = page.locator(".wave canvas");
    const pixels = () =>
      wave.evaluate((el) => (el as HTMLCanvasElement).toDataURL());
    const initial = await pixels();
    await expect(page.getByText("欠阻尼 · ζ = 0.100")).toBeVisible();
    await expect(page.locator("dd").nth(4)).toHaveText("72.9 %");
    await page.screenshot({
      path: "test-results/lab-" + width + ".png",
      fullPage: true,
      animations: "disabled",
    });
    await page.getByRole("button", { name: "临界阻尼" }).click();
    await expect(page.locator("output").first()).toHaveText("20.00 Ω");
    await expect(page.locator("dd").last()).toHaveText("5.83 ms");
    expect(await pixels()).not.toEqual(initial);
    await page.getByLabel("对比三种阻尼").check();
    await expect(page.locator(".wave .legend span")).toHaveCount(3);
    await page.getByLabel("电感", { exact: true }).press("End");
    await page.getByLabel("电容", { exact: true }).press("Home");
    await page.getByRole("button", { name: "过阻尼" }).click();
    await expect(page.locator("output").first()).toHaveText("480.00 Ω");
    await expect(page.locator("dd").first()).toHaveText("2.400");
    await page.getByRole("button", { name: "临界阻尼" }).click();
    await expect(page.locator("output").first()).toHaveText("200.00 Ω");
    await page.getByRole("button", { name: /切换.*色模式/ }).click();
    await expect(page.getByText("临界阻尼 · ζ = 1.000")).toBeVisible();
    await page.getByRole("button", { name: "重置" }).click();
    await page.getByLabel("电阻", { exact: true }).press("ArrowRight");
    await expect(page.locator("output").first()).toHaveText("2.01 Ω");
    await page.getByLabel("衰减包络").uncheck();
    await page.setViewportSize({ width: 320, height: 680 });
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
      .toBe(320);
    await expect
      .poll(() =>
        page
          .locator("canvas")
          .evaluateAll(
            (els) =>
              els.filter(
                (c) => c.width === c.clientWidth && c.toDataURL().length > 4000,
              ).length,
          ),
      )
      .toBe(3);
    expect(errors).toEqual([]);
  });
}
