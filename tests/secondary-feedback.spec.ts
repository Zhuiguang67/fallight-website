import { test, expect } from "@playwright/test";

test("second-level project and artwork cards lift on hover", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/#lab");
  const project = page.locator(".project-row");
  await project.hover();
  await expect(project).toHaveCSS("transform", "matrix(1, 0, 0, 1, 0, -8)");
  await page.mouse.down();
  await expect(project).toHaveCSS("transform", "matrix(0.97, 0, 0, 0.97, 0, -2)");
  await page.mouse.move(0, 0);
  await page.mouse.up();

  await page.goto("/#notes");
  const preview = page.locator(".art-preview").first();
  await preview.hover();
  await expect(page.locator(".art-grid article").first()).toHaveCSS(
    "transform",
    "matrix(1, 0, 0, 1, 0, -8)",
  );
  await preview.click();
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("second-level project cards give touch feedback", async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: "no-preference",
  });
  try {
    const page = await context.newPage();
    await page.goto("/#releases");
    const card = page.locator(".project-row");
    const box = (await card.boundingBox())!;
    const cdp = await context.newCDPSession(page);
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }],
    });
    await expect(card).toHaveCSS("transform", "matrix(0.96, 0, 0, 0.96, 2, 2)");
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchCancel",
      touchPoints: [],
    });
    await expect(card).not.toHaveAttribute("data-pressed", "true");
  } finally {
    await context.close();
  }
});
