import { test, expect } from "@playwright/test";

test("film appears between home and toolbox and opens the studio", async ({ page, request }) => {
  await page.goto("/");
  const hero = page.locator(".carousel");
  await hero.getByRole("button", { name: "显示Fallight · 余晖" }).click();
  await expect(hero.locator(".film-slide")).not.toHaveAttribute("inert", "");
  await hero.locator(".film-slide").click();
  await expect(page).toHaveURL(/#notes$/);
  const video = page.locator(".film-feature video");
  await expect(video).toBeVisible();
  await expect(video).toHaveAttribute("poster", "/films/afterlight-cover.jpg");
  const response = await request.get("/films/afterlight-1080p.mp4", { headers: { Range: "bytes=0-1023" } });
  expect([200, 206]).toContain(response.status());
  expect(response.headers()["content-type"]).toContain("video/mp4");
  await page.getByRole("button", { name: "知识笔记" }).click();
  await expect(video).toHaveCount(0);
  await page.getByRole("button", { name: "视觉作品" }).click();
  await expect(video).toBeVisible();
});
