import { test, expect } from "@playwright/test";

for (const width of [320, 390, 1440]) {
  test("contact dropdown " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const trigger = page.getByRole("button", { name: "联系我" });
    await expect(trigger.locator("img")).toHaveJSProperty("complete", true);
    await trigger.click();
    const panel = page.locator("#contact-panel");
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await expect(panel.locator("dt")).toHaveCount(7);
    await expect(panel.locator('a[href^="tel:"]')).toHaveCount(1);
    await expect(panel.locator('a[href^="mailto:"]')).toHaveCount(2);
    const box = (await panel.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width);
    await page.keyboard.press("Escape");
    await expect(panel).toHaveCount(0);
    await expect(trigger).toBeFocused();
    await trigger.click();
    await page.locator("h2").first().click();
    await expect(panel).toHaveCount(0);
  });
}
