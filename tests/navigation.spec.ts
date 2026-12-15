import { test, expect, type Page } from "@playwright/test";

async function settled(page: Page, title: string) {
  await expect(page.locator("h1")).toHaveText(title);
  await expect(page.locator(".page")).toHaveCSS("opacity", "1");
}

test("initial fade, section-to-section navigation and browser history", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => {
    document.addEventListener("animationstart", (e) => {
      if (e.target === document.getElementById("root"))
        document.documentElement.dataset.entry = e.animationName;
    });
  });
  await page.goto("/");
  await expect(page.locator("#root")).toHaveCSS("animation-duration", "1s");
  await expect(page.locator("html")).toHaveAttribute(
    "data-entry",
    "first-visit",
  );
  await expect(page.locator("#root")).toHaveCSS("opacity", "1");

  // Sample real rendered frames on either side of the content swap.
  const { frames, durations } = await page.evaluate(async () => {
    const page = document.querySelector(".page")!;
    const samples: [string, number][] = [];
    const durations = new Set<number>();
    document.querySelector<HTMLAnchorElement>('a[href="#tools"]')!.click();
    const deadline = performance.now() + 3000;
    while (performance.now() < deadline) {
      await new Promise(requestAnimationFrame);
      const title = document.querySelector("h1")!.textContent!;
      const opacity = Number(getComputedStyle(page).opacity);
      for (const animation of page.getAnimations()) {
        durations.add(Number(animation.effect?.getTiming().duration));
      }
      samples.push([title, opacity]);
      if (title === "工具箱" && opacity === 1) break;
    }
    return { frames: samples, durations: [...durations] };
  });
  expect(durations).toEqual([400, 600]);
  for (const name of ["Fallight.", "工具箱"]) {
    expect(
      frames.some(
        ([title, opacity]) => title === name && opacity > 0 && opacity < 1,
      ),
    ).toBe(true);
  }
  await page.getByText("创作空间", { exact: true }).click();
  await settled(page, "创作空间");
  await page.getByText("软件发布中心", { exact: true }).click();
  await settled(page, "软件发布中心");
  await page.goBack();
  await settled(page, "创作空间");
  await page.goForward();
  await settled(page, "软件发布中心");
  await page.locator(".brand").click();
  await settled(page, "Fallight.");
});

test("rapid navigation ends on the last selected section", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 360, height: 670 });
  await page.goto("/");
  await page.evaluate(async () => {
    for (const id of ["tools", "notes", "lab", "releases"]) {
      location.hash = id;
      await new Promise(requestAnimationFrame);
    }
  });
  await settled(page, "软件发布中心");
  await expect(page).toHaveURL(/#releases$/);
  await page.getByText("返回首页").click();
  await settled(page, "Fallight.");
});

test("reduced motion keeps content visible", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#notes");
  await expect(page.locator("#root")).toHaveCSS("animation-name", "none");
  await page.getByText("实验室", { exact: true }).click();
  await settled(page, "实验室");
  expect(
    await page.locator(".page").evaluate((el) => el.getAnimations().length),
  ).toBe(0);
});

test("return links and browser back use half-duration fades", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/#lab/rlc");
  await page.evaluate(() => {
    const container = document.querySelector<HTMLElement>(".page")!;
    const animate = container.animate.bind(container);
    container.animate = (frames, options) => {
      const animation = animate(frames, options);
      container.dataset.timings =
        (container.dataset.timings ?? "") +
        animation.effect!.getTiming().duration +
        ",";
      return animation;
    };
  });
  await page.locator(".back").click();
  await settled(page, "实验室");
  await page.locator("nav a[href='#notes']").click();
  await settled(page, "创作空间");
  await page.goBack();
  await settled(page, "实验室");
  await page.locator(".back").click();
  await settled(page, "Fallight.");
  await expect(page.locator(".page")).toHaveAttribute(
    "data-timings",
    "200,300,400,600,200,300,200,300,",
  );
});
