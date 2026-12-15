import { test, expect } from "@playwright/test";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
const archives = [
  [
    "ChatMarks",
    "chatmarks.zip",
    "82b6f62d623bddeee728d2dd6b7b07ffbe9c974be0fb347dbabd59e6fb65898c",
    "START.txt",
  ],
  [
    "DSH 回答配图",
    "illustrate-answer.zip",
    "3b524ca10eb3db9e42029ebcffe6d908770141b72d4953d28accc556afa642e0",
    "illustrate-answer",
  ],
] as const;
for (const width of [360, 768, 1440]) {
  test("toolbox " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 860 });
    await page.emulateMedia({ colorScheme: width === 768 ? "dark" : "light" });
    await page.goto("/#tools");
    await expect(page.locator("h1")).toHaveText("工具箱");
    await expect(page.getByText("正在筹备中", { exact: false })).toHaveCount(0);
    await page.screenshot({
      path: "test-results/tools-" + width + ".png",
      fullPage: true,
      animations: "disabled",
    });
    for (const [name, file, hash, help] of archives) {
      const card = page.getByRole("article").filter({ hasText: name });
      await card.locator("summary").click();
      await expect(card.locator("ol")).toContainText(help);
      const pending = page.waitForEvent("download");
      await card.getByRole("link", { name: "下载 " + name + " ZIP" }).click();
      const fileDownload = await pending;
      expect(fileDownload.suggestedFilename()).toBe(file);
      const data = await readFile(await fileDownload.path());
      expect(createHash("sha256").update(data).digest("hex")).toBe(hash);
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
  });
}

test("instructions look like a button and open with a quick dropdown", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/#tools");
  const details = page.locator(".plugin-actions details").first();
  const summary = details.locator("summary");
  await expect(summary).toHaveCSS("border-radius", "10px");
  await summary.focus();
  await page.keyboard.press("Enter");
  await expect(details).toHaveAttribute("open", "");
  await expect(details.locator("ol")).toBeVisible();
  await page.keyboard.press("Space");
  await expect(details.locator("ol")).toBeHidden();
  for (const opening of [true, false, true, false]) {
    const timing = await summary.evaluate((el) => {
      (el as HTMLElement).click();
      const body = el.parentElement!.querySelector(".instructions-content")!;
      const animation = body.getAnimations()[0];
      return animation?.effect?.getTiming().duration;
    });
    expect(timing).toBe(220);
    await expect
      .poll(() => details.locator(".instructions-content").evaluate((el) => el.getAnimations().length))
      .toBe(0);
    await expect
      .poll(() => details.evaluate((el: HTMLDetailsElement) => el.open))
      .toBe(opening);
    await expect(details.locator("ol"))[opening ? "toBeVisible" : "toBeHidden"]();
  }
});
