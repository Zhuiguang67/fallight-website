import { test, expect } from "@playwright/test";
for (const width of [360, 768, 1440]) {
  test("homepage " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/");
    await expect(page).toHaveTitle("Fallight · 坠光的个人主页");
    await expect(page.getByText("你好，我是坠光")).toBeVisible();
    await page.getByRole("button", { name: "切换浅色模式" }).click();
    await page.reload();
    await expect(
      page.getByRole("button", { name: "切换深色模式" }),
    ).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    await page.screenshot({
      animations: "disabled",
      path: "test-results/" + width + ".png",
      fullPage: true,
    });
    for (const name of ["工具箱", "创作空间", "实验室", "软件发布中心"]) {
      await page.locator("nav").getByText(name).click();
      await expect(page.locator("h1")).toHaveText(name);
      await page.getByText("返回首页").click();
      await expect(page.locator("h1")).toHaveText("Fallight.");
      await expect(page).toHaveTitle("Fallight · 坠光的个人主页");
    }
  });
}

test("theme colors and directional transition", async ({ page }) => {
  await page.emulateMedia({
    colorScheme: "light",
    reducedMotion: "no-preference",
  });
  await page.goto("/");
  await page.getByRole("button", { name: "切换深色模式" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("h1 span")).toHaveCSS(
    "color",
    "rgb(168, 201, 255)",
  );
  await expect(page.locator(".pager button[aria-pressed=true]")).toHaveCSS(
    "color",
    "rgb(247, 245, 239)",
  );
  await page.getByRole("button", { name: "切换浅色模式" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(page.locator("h1 span")).toHaveCSS("color", "rgb(242, 133, 64)");
  await page.locator(".carousel").hover();
  await page.locator(".next").hover();
  await expect(page.locator(".next")).toHaveCSS("color", "rgb(255, 255, 255)");
});

test("section cards lift and respond to press", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  for (const card of await page.locator("nav a").all()) {
    await card.hover();
    await expect(card).toHaveCSS("transform", "matrix(1, 0, 0, 1, 0, -8)");
    await page.mouse.down();
    await expect(card).toHaveCSS(
      "transform",
      "matrix(0.97, 0, 0, 0.97, 0, -2)",
    );
    await page.mouse.move(1, 1);
    await page.mouse.up();
  }
});

test("homepage elements reappear in order on return", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await page.locator("nav a").first().click();
  await page.getByText("返回首页").click();
  await expect(page.locator(".home-sequence")).toBeVisible();
  const delays = await page
    .locator(
      ".home-sequence > .carousel, .home-sequence > h2, .home-sequence > nav a",
    )
    .evaluateAll((els) => els.map((el) => getComputedStyle(el).animationDelay));
  expect(delays).toEqual(["0s", "0.2s", "0.38s", "0.56s", "0.74s", "0.92s"]);
  await expect(page.locator(".home-sequence > .carousel")).toHaveCSS(
    "animation-duration",
    "0.6s",
  );
  await page.locator("nav a").nth(2).click();
  await page.goBack();
  await expect(page.locator(".home-sequence")).toBeVisible();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator(".home-sequence > .carousel")).toHaveCSS(
    "animation-name",
    "none",
  );
});

test("section icons use matching illustration artwork", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("nav a img")).toHaveCount(4);
  await expect(page.locator("nav a img").first()).toHaveAttribute("src", /toolbox\.svg/);
  await expect(page.locator("nav a img").nth(1)).toHaveAttribute("src", /pencil\.svg/);
  await expect(page.locator("nav a img").nth(2)).toHaveAttribute("src", /rlc-vt\.svg/);
  await expect(page.locator("nav a img").nth(3)).toHaveAttribute("src", /chilema\.png/);
});

test("touch cards press down and mobile theme reveal is slower", async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: "no-preference",
  });
  const page = await context.newPage();
  try {
    await page.goto("/");
    await page.locator(".home-sequence").evaluate(async (el) => {
      await Promise.all(
        el.getAnimations({ subtree: true }).map((a) => a.finished),
      );
    });
    const card = page.locator("nav a").first();
    await expect(card).toHaveCSS("-webkit-tap-highlight-color", "rgba(0, 0, 0, 0)");
    await card.scrollIntoViewIfNeeded();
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
    const duration = await page.evaluate(() => {
      const html = document.documentElement;
      html.dataset.wipe = "dark";
      const value = getComputedStyle(
        html,
        "::view-transition-new(root)",
      ).animationDuration;
      delete html.dataset.wipe;
      return value;
    });
    expect(duration).toBe("1.333s");
  } finally {
    await context.close();
  }
});

test("theme button gives touch feedback without a blue highlight", async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    colorScheme: "light",
    reducedMotion: "no-preference",
  });
  try {
    const page = await context.newPage();
    await page.goto("/");
    const button = page.getByRole("button", { name: "切换深色模式" });
    await expect(button).toHaveCSS("-webkit-tap-highlight-color", "rgba(0, 0, 0, 0)");
    const box = (await button.boundingBox())!;
    const cdp = await context.newCDPSession(page);
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }],
    });
    await expect(button).toHaveCSS("transform", "matrix(0.92, 0, 0, 0.92, 1, 1)");
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchCancel",
      touchPoints: [],
    });
    await expect(button).not.toHaveAttribute("data-pressed", "true");
    await button.tap();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  } finally {
    await context.close();
  }
});
