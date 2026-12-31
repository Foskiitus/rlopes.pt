import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import {
  projects,
  featuredProjects,
  archivedProjects,
} from "../src/data/projects";

for (const locale of ["fr", "pt", "en"]) {
  const copy = JSON.parse(readFileSync(`messages/${locale}.json`, "utf8"));
  for (const width of [390, 1440]) {
    test(`${locale}: recovered collections at ${width} keep every project once and disclose experiments by keyboard`, async ({
      page,
      request,
    }) => {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(`/${locale}`);
      const featured = page.locator(".work-gallery [data-project-id]");
      expect(
        await featured.evaluateAll((nodes) =>
          nodes.map((node) => node.getAttribute("data-project-id")),
        ),
      ).toEqual(["spooliq", "loprim3d", "photocelos"]);
      for (const [selector, ids] of [
        [".commercial-grid", ["tecniwall", "belofer"]],
        [".archive-grid", ["gestao-stocks"]],
        ["details.experiments", ["tarefas", "evently", "tempo"]],
      ] as const) {
        expect(
          await page
            .locator(selector + " [data-project-id]")
            .evaluateAll((nodes) =>
              nodes.map((node) => node.getAttribute("data-project-id")),
            ),
        ).toEqual(ids);
      }
      await expect(featured).toHaveCount(3);
      await expect(page.locator("#archive [data-project-id]")).toHaveCount(6);
      await expect(page.locator("#archive #photocelos")).toHaveCount(0);
      await expect(page.locator(".work-gallery #belofer")).toHaveCount(0);
      const photo = page.locator("#photocelos");
      await expect(photo.locator(".archive-label")).toHaveText(
        copy.work.archived,
      );
      await expect(photo.locator("a.project-link")).toHaveAttribute(
        "href",
        "/portfolio/web/photocelos.webp",
      );
      await expect(photo.locator(".project-description")).toContainText(
        {
          fr: "aujourd’hui arrêtée",
          pt: "foi descontinuada",
          en: "now discontinued",
        }[locale]!,
      );
      await expect(page.locator(".archive-grid #gestao-stocks")).toBeVisible();
      await expect(page.locator("#gestao-stocks img")).toHaveAttribute(
        "src",
        /gestao-stocks-dashboard/,
      );
      const rendered = await page
        .locator("main [data-project-id]")
        .evaluateAll((nodes) =>
          nodes.map((node) => node.getAttribute("data-project-id")),
        );
      expect(rendered).toHaveLength(9);
      expect(new Set(rendered).size).toBe(9);
      for (const project of projects) {
        const article = page.locator(`[data-project-id="${project.id}"]`);
        await expect(article).toHaveCount(1);
        await expect(article.locator("img")).toHaveAttribute(
          "alt",
          copy.projects[project.id].alt,
        );
        await expect(article.locator("a.project-link")).toHaveAttribute(
          "href",
          project.url || project.github || project.image,
        );
        await expect(article).not.toHaveAttribute("inert");
        if (!project.featuredOrder) {
          await expect(article).toContainText(
            copy.projects[project.id].description,
          );
          await expect(article.locator(".archive-label")).toHaveCount(
            project.status === "archived" ? 1 : 0,
          );
          expect((await request.get(project.image)).ok()).toBeTruthy();
        }
      }
      const disclosure = page.locator("details.experiments");
      const summary = disclosure.locator("summary");
      await expect(disclosure).not.toHaveAttribute("open");
      await expect(page.locator("#tarefas")).not.toBeVisible();
      await summary.focus();
      await page.keyboard.press("Enter");
      await expect(disclosure).toHaveAttribute("open", "");
      await page.keyboard.press("Tab");
      await expect(page.locator("#tarefas .project-link")).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(page.locator("#evently .project-link")).toBeFocused();
      await summary.focus();
      await page.keyboard.press("Space");
      await expect(disclosure).not.toHaveAttribute("open");
      await expect(summary).toBeFocused();

      const positions = await page
        .locator(".commercial-grid > article")
        .evaluateAll((nodes) =>
          nodes.map((node) => {
            const r = node.getBoundingClientRect();
            return { x: r.x, y: r.y, width: r.width };
          }),
        );
      if (width >= 768) {
        expect(Math.abs(positions[0].y - positions[1].y)).toBeLessThan(2);
        expect(Math.abs(positions[0].width - positions[1].width)).toBeLessThan(
          2,
        );
        expect(positions[1].x).toBeGreaterThan(
          positions[0].x + positions[0].width,
        );
      } else {
        expect(positions[1].y).toBeGreaterThan(positions[0].y);
      }
      for (const image of await page
        .locator(".archive-grid .archive-image")
        .all()) {
        const box = await image.boundingBox();
        expect(box!.width).toBeLessThanOrEqual(width < 1024 ? 112 : 240);
        expect(box!.height).toBeLessThanOrEqual(width < 1024 ? 71 : 151);
      }
      await summary.click();
      const results = await new AxeBuilder({ page })
        .include("#archive")
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(results.violations).toEqual([]);
      await page.addStyleTag({
        content: "html { font-size: 200% !important; }",
      });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
    });
  }
}

test("three-stage desktop motion exits to archives and restores archived deep links", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/fr");
  await expect(page.locator(".work-gallery")).toHaveClass(/is-animated/);
  await page.locator('.project-nav a[href="#loprim3d"]').click();
  await expect(
    page.locator('.project-nav a[aria-current="true"]'),
  ).toHaveAttribute("href", "#loprim3d");
  await expect(page.locator(".gallery-controls button").last()).toBeEnabled();
  await page.locator('.project-nav a[href="#photocelos"]').click();
  await expect(
    page.locator('.project-nav a[aria-current="true"]'),
  ).toHaveAttribute("href", "#photocelos");
  await expect(page.locator("#photocelos")).toHaveCSS("opacity", "1");
  await expect(page.locator(".gallery-controls button").last()).toBeDisabled();
  await page.goto("/fr#photocelos");
  await expect(page.locator(".work-gallery")).toHaveClass(/is-animated/);
  await expect(
    page.locator('.project-nav a[aria-current="true"]'),
  ).toHaveAttribute("href", "#photocelos");
  await expect(page.locator("#photocelos")).not.toHaveAttribute("inert");
  await page.locator("#belofer").scrollIntoViewIfNeeded();
  await expect(page.locator("#belofer")).toBeInViewport();
  await expect(page.locator("#belofer")).not.toHaveAttribute("inert");
  await page.goto("/pt#belofer");
  await expect(page.locator(".work-gallery")).toHaveClass(/is-animated/);
  await expect(page.locator("#belofer")).toBeInViewport();
  await page.locator("details.experiments summary").click();
  await page.locator('.gallery-footer a[href="#contact"]').click();
  await expect(page.locator("#name")).toBeVisible();
  await expect(page.locator("#contact")).toBeInViewport();
});

test("typed collections partition all nine projects without losing historical facts", () => {
  expect(featuredProjects.map((p) => p.id)).toEqual([
    "spooliq",
    "loprim3d",
    "photocelos",
  ]);
  expect(archivedProjects.map((p) => p.id)).toEqual([
    "tecniwall",
    "belofer",
    "gestao-stocks",
    "tarefas",
    "evently",
    "tempo",
  ]);
  expect(
    new Set([...featuredProjects, ...archivedProjects].map((p) => p.id)).size,
  ).toBe(9);
  const photo = featuredProjects[2];
  expect(photo.status).toBe("archived");
  expect(photo.url).toBeUndefined();
  expect(photo.archiveOrder).toBeUndefined();
  expect(photo.image).toBe("/portfolio/web/photocelos.webp");
  expect(photo.history?.approximateActiveYears).toBe(4);
  expect(photo.history?.plannedOnly).toContain(
    "Expansion to other municipalities",
  );
  expect(projects).toHaveLength(9);
});

test("desktop scroll traverses all three stages and reverses without duplicating triggers", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/en");
  await expect(page.locator(".work-gallery")).toHaveClass(/is-animated/);
  await page.evaluate(() => document.fonts.ready);
  for (const [progress, id] of [
    [0, "spooliq"],
    [0.5, "loprim3d"],
    [1, "photocelos"],
    [0.5, "loprim3d"],
    [0, "spooliq"],
  ] as const) {
    await page.locator(".pin-spacer").evaluate((spacer, progress) => {
      const gallery = spacer.querySelector<HTMLElement>(".work-gallery")!;
      const start = spacer.getBoundingClientRect().top + scrollY - 88;
      const distance =
        (spacer as HTMLElement).offsetHeight - gallery.offsetHeight;
      scrollTo({ top: start + distance * progress, behavior: "instant" });
    }, progress);
    await expect(
      page.locator('.project-nav a[aria-current="true"]'),
    ).toHaveAttribute("href", "#" + id);
    await expect(page.locator("#" + id)).toHaveCSS("opacity", "1");
    await expect(page.locator("#" + id)).not.toHaveAttribute("inert");
    await expect(page.locator(".project-panel[inert]")).toHaveCount(2);
  }
  await expect(page.locator(".pin-spacer")).toHaveCount(1);
});
