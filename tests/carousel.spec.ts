import { test, expect } from "@playwright/test";
for (const width of [360, 900, 1440]) {
  test("carousel " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 850 });
    await page.emulateMedia({
      reducedMotion: "reduce",
      colorScheme: width === 900 ? "dark" : "light",
    });
    await page.goto("/");
    const hero = page.locator(".carousel");
    const pager = hero.locator(".pager");
    if (width > 650) await hero.hover();
    await expect(hero.locator(".previous")).toHaveCSS("opacity", "1");
    await hero.getByRole("button", { name: "上一张" }).click();
    await expect(hero.locator(".releases-slide")).not.toHaveAttribute(
      "inert",
      "",
    );
    await hero.getByRole("button", { name: "下一张" }).click();
    await expect(hero.locator(".home-slide")).not.toHaveAttribute("inert", "");
    await expect(pager.getByRole("button")).toHaveCount(6);
    await expect(pager).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await expect(pager).toHaveCSS("backdrop-filter", "none");
    const frame = (await hero.boundingBox())!;
    for (const arrow of await hero.locator(".slide-arrow").all()) {
      const box = (await arrow.boundingBox())!;
      const center = box.y + box.height / 2;
      expect((frame.y + frame.height - center) / frame.height).toBeCloseTo(
        width <= 650 ? 0.4 : 0.5,
        3,
      );
    }
    const bar = (await pager.boundingBox())!;
    expect(bar.x + bar.width / 2).toBeCloseTo(frame.x + frame.width / 2);
    expect(frame.y + frame.height - bar.y - bar.height).toBeCloseTo(12);
    const drag = async (dx: number) => {
      const box = (await hero.boundingBox())!;
      await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.7);
      await page.mouse.down();
      await page.mouse.move(
        box.x + box.width / 2 + dx,
        box.y + box.height * 0.7,
        { steps: 6 },
      );
      await page.mouse.up();
    };
    await drag(-100);
    await expect(page.locator(".film-slide")).not.toHaveAttribute("inert", "");
    await drag(100);
    await expect(page.locator(".home-slide")).not.toHaveAttribute("inert", "");
    await expect(page).toHaveURL(/\/$/);
    for (const [name, route] of [
      ["工具箱", "tools"],
      ["创作空间", "notes"],
      ["实验室", "lab"],
      ["软件发布中心", "releases"],
    ]) {
      await page.getByRole("button", { name: "显示" + name }).click();
      if (width === 360) {
        const slide = page.locator("." + route + "-slide");
        const copy = (await slide.locator("p").boundingBox())!;
        const art = (await slide.locator(".hero-art").boundingBox())!;
        expect(art.y - copy.y - copy.height).toBeLessThan(40);
      }
      await hero.screenshot({ path: "test-results/" + route + width + ".png" });
      await page
        .locator("." + route + "-slide")
        .click({ position: { x: 30, y: 100 }, timeout: 2500 });
      await expect(page).toHaveURL(new RegExp("#" + route + "$"));
      await expect(page.locator("h1")).toHaveText(name);
      if (route === "lab" || route === "releases") {
        await page.locator(".project-row").click();
        await expect(page.locator("h1")).toHaveText(
          route === "lab" ? "串联 RLC 模拟器" : "吃了吗",
        );
        await page.getByText("返回" + name).click();
        await expect(page.locator(".project-row")).toBeVisible();
      }
      await page.getByText("返回首页").click();
    }
  });
}
test("5 second rotation", async ({ page }) => {
  await page.clock.install();
  await page.goto("/");
  await page.getByText("你好，我是坠光").waitFor();
  await page.clock.fastForward(5100);
  await expect(page.locator(".tools-slide")).toHaveCSS(
    "transition-duration",
    "0.7s",
  );
  await expect(
    page.getByRole("button", { name: "显示Fallight · 余晖" }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.clock.fastForward(5100);
  await expect(
    page.getByRole("button", { name: "显示工具箱" }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.locator(".carousel").hover();
  await page.getByRole("button", { name: "下一张" }).click();
  await expect(page.locator(".notes-slide")).toHaveCSS(
    "transition-duration",
    "0.5s",
  );
  await expect(page.locator(".notes-slide")).not.toHaveAttribute("inert", "");
});

test("desktop arrows fade when entering and leaving", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const hero = page.locator(".carousel");
  const arrows = hero.locator(".slide-arrow");
  const check = async (value: string) => {
    for (const arrow of await arrows.all())
      await expect(arrow).toHaveCSS("opacity", value);
  };
  await expect(arrows).toHaveCount(2);
  await expect(arrows.first()).toHaveCSS(
    "background-color",
    "rgba(0, 0, 0, 0)",
  );
  await expect(arrows.first()).toHaveCSS("transition-duration", "0.5s");
  await expect(arrows.first()).toHaveCSS("transition-delay", "0s");
  await check("0");
  await hero.hover();
  await expect(arrows.first()).toHaveCSS("transition-delay", "0s");
  await expect(arrows.first()).toHaveCSS("transition-duration", "0.5s");
  await check("1");
  await hero.getByRole("button", { name: "下一张" }).click();
  await page.mouse.move(10, 10);
  await expect(arrows.first()).toHaveCSS("pointer-events", "none");
  await expect(arrows.first()).toHaveCSS("transition-delay", "0s");
  await check("0");
  await hero.hover();
  await check("1");
  await page.mouse.move(10, 10);
  await check("0");
  await page.keyboard.press("Tab");
  await arrows.first().focus();
  await check("1");
});

test("desktop wheel only changes slides over the carousel", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 640 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const hero = page.locator(".carousel");
  await hero.hover();
  await page.mouse.wheel(0, 100);
  await page.mouse.wheel(0, 100);
  await expect(hero.locator(".film-slide")).not.toHaveAttribute("inert", "");
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await page.waitForTimeout(600);
  await page.mouse.wheel(0, -100);
  await expect(hero.locator(".home-slide")).not.toHaveAttribute("inert", "");
  await page.mouse.move(20, 300);
  await page.mouse.wheel(0, 120);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
  await expect(hero.locator(".home-slide")).not.toHaveAttribute("inert", "");
});
