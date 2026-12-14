import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";

const published = [
  ["横屏", "Warfarin-Landscape-SR.png", 2560, 1440],
  ["竖屏", "Warfarin-Mobile-SR.png", 1440, 3168],
] as const;

for (const width of [360, 768, 1440]) {
  test("studio " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 860 });
    await page.emulateMedia({
      reducedMotion: "reduce",
      colorScheme: width === 768 ? "dark" : "light",
    });
    await page.goto("/#notes");
    await expect(page.locator("h1")).toHaveText("创作空间");
    for (const label of ["知识笔记", "其他创作"]) {
      await page.getByRole("button", { name: label }).click();
      await expect(page.locator(".studio-empty")).toContainText(label);
      await page.getByText("查看全部").click();
    }
    await page.getByRole("button", { name: "视觉作品" }).click();
    const thumbs = page.locator(".art-preview img");
    await expect(thumbs).toHaveCount(published.length);
    expect(
      await page.evaluate(() =>
        performance
          .getEntriesByType("resource")
          .some(
            (entry) =>
              entry.name.includes("Warfarin") && entry.name.endsWith(".png"),
          ),
      ),
    ).toBe(false);
    await expect
      .poll(() =>
        thumbs.evaluateAll((images) =>
          images.every((el) => (el as HTMLImageElement).naturalWidth > 0),
        ),
      )
      .toBe(true);
    await page.screenshot({
      path: "test-results/studio-" + width + ".png",
      fullPage: true,
      animations: "disabled",
    });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    for (const [label, file, w, h] of published) {
      const button = page.getByRole("button", {
        name: "预览Warfarin · " + label,
      });
      await button.click();
      const viewer = page.getByRole("dialog");
      await expect(viewer).toBeVisible();
      await expect
        .poll(() =>
          viewer
            .locator("img")
            .evaluate((img: HTMLImageElement) => [
              img.naturalWidth,
              img.naturalHeight,
            ]),
        )
        .toEqual([w, h]);
      if (width === 1440) {
        const pending = page.waitForEvent("download");
        await viewer.getByRole("link").click();
        const download = await pending;
        expect(download.suggestedFilename()).toBe(file);
        const hash = async (path: string) =>
          createHash("sha256")
            .update(await readFile(path))
            .digest("hex");
        expect(await hash(await download.path())).toBe(
          await hash("src/art/" + file),
        );
      }
      if (label === "横屏") await page.keyboard.press("Escape");
      else await viewer.getByRole("button").click();
      await expect(viewer).toBeHidden();
      await expect(button).toBeFocused();
    }
  });
}
