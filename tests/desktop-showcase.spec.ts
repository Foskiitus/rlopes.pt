import { test, expect } from "@playwright/test";

// One focused desktop regression: geometry, panel handoff, reverse scroll and teardown.
test("desktop GSAP fills the stage without overlapping projects or leaving pin space", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/fr");
  await expect(page.locator(".work-gallery")).toHaveClass(/is-animated/);
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      Array.from(
        document.querySelectorAll<HTMLImageElement>(".project-panel img"),
      ).map(async (img) => {
        img.loading = "eager";
        await img.decode();
      }),
    );
  });
  const geometry = await page.evaluate(() => {
    const hero = document.querySelector(".hero")!.getBoundingClientRect();
    const gallery = document
      .querySelector(".work-gallery")!
      .getBoundingClientRect();
    const stage = document
      .querySelector(".project-stage")!
      .getBoundingClientRect();
    const image = document
      .querySelector("#spooliq img")!
      .getBoundingClientRect();
    return {
      gap: gallery.top - hero.bottom,
      stageWidth: stage.width,
      imageWidth: image.width,
    };
  });
  expect(geometry.gap).toBeLessThanOrEqual(1);
  expect(geometry.stageWidth).toBe(1440);
  expect(geometry.imageWidth).toBe(1280);

  await page.evaluate(() => {
    const state = window as typeof window & {
      overlapFrames: string[][];
      watchProjects: boolean;
    };
    state.overlapFrames = [];
    state.watchProjects = true;
    const sample = () => {
      if (!state.watchProjects) return;
      const visible = [
        ...document.querySelectorAll<HTMLElement>(".project-panel"),
      ]
        .filter((panel) => {
          const style = getComputedStyle(panel);
          return style.visibility !== "hidden" && Number(style.opacity) > 0.01;
        })
        .map((panel) => panel.id);
      if (visible.length > 1) state.overlapFrames.push(visible);
      requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  });
  for (const progress of [
    0, 0.24, 0.27, 0.3, 0.5, 0.64, 0.67, 0.7, 1, 0.7, 0.67, 0.64, 0.5, 0.3,
    0.27, 0.24, 0,
  ]) {
    await page.locator(".pin-spacer").evaluate((spacer, progress) => {
      const gallery = spacer.querySelector<HTMLElement>(".work-gallery")!;
      const start = spacer.getBoundingClientRect().top + scrollY - 88;
      const distance =
        (spacer as HTMLElement).offsetHeight - gallery.offsetHeight;
      scrollTo({ top: start + distance * progress, behavior: "instant" });
    }, progress);
    await page.waitForTimeout(380);
    if ([0, 0.5, 1].includes(progress)) {
      const id = ["spooliq", "loprim3d", "photocelos"][progress * 2];
      await expect(
        page.locator('.project-nav a[aria-current="true"]'),
      ).toHaveAttribute("href", "#" + id);
      await expect(page.locator("#" + id)).toHaveCSS("opacity", "1");
      await expect(page.locator("#" + id)).not.toHaveAttribute("inert");
      await expect(page.locator(".project-panel[inert]")).toHaveCount(2);
    }
  }
  const overlaps = await page.evaluate(() => {
    const state = window as typeof window & {
      overlapFrames: string[][];
      watchProjects: boolean;
    };
    state.watchProjects = false;
    return state.overlapFrames;
  });
  expect(overlaps).toEqual([]);
  await expect(page.locator(".pin-spacer")).toHaveCount(1);
  await page.locator('.project-nav a[href="#photocelos"]').click();
  await expect(page.locator("#photocelos")).toHaveCSS("opacity", "1");
  await expect(page.locator(".gallery-controls button").last()).toBeDisabled();
  const exitGap = await page.evaluate(() => {
    const spacer = document
      .querySelector(".pin-spacer")!
      .getBoundingClientRect();
    return (
      document.querySelector(".gallery-footer")!.getBoundingClientRect().top -
      spacer.bottom
    );
  });
  expect(Math.abs(exitGap)).toBeLessThanOrEqual(1);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator(".pin-spacer")).toHaveCount(0);
  await expect(page.locator(".project-panel[inert]")).toHaveCount(0);
  for (const id of ["loprim3d", "photocelos"]) {
    await expect(page.locator("#" + id + " .project-image")).toHaveCSS(
      "clip-path",
      "none",
    );
    await expect(page.locator("#" + id)).toHaveCSS("visibility", "visible");
  }
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(page.locator(".work-gallery")).toHaveClass(/is-animated/);
  await page.evaluate(() => {
    history.replaceState(null, "", location.pathname);
    scrollTo({ top: 0, behavior: "instant" });
  });
  await expect(
    page.locator('.project-nav a[aria-current="true"]'),
  ).toHaveAttribute("href", "#spooliq");
  await expect(page.locator("#spooliq")).toHaveCSS("opacity", "1");
  await page.addStyleTag({ content: "nextjs-portal { display: none; }" });
  await page.screenshot({
    path: ".impeccable/review/v251-desktop/1440-desktop.png",
  });
});
