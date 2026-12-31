import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFileSync } from "node:fs";
import {
  caseStudyIds,
  detailPaths,
  projectPath,
  serviceIds,
  servicePath,
  translatePathname,
} from "../src/data/pages";
const locales = ["fr", "pt", "en"] as const;
const copy = Object.fromEntries(
  locales.map((locale) => [
    locale,
    JSON.parse(readFileSync("messages/" + locale + ".json", "utf8")),
  ]),
);
const pages = [
  ...serviceIds.map((id) => ({
    id,
    group: "servicePages",
    type: "Service",
    path: servicePath(id),
  })),
  ...caseStudyIds.map((id) => ({
    id,
    group: "projectPages",
    type: "CreativeWork",
    path: projectPath(id),
  })),
];
for (const locale of locales)
  for (const item of pages)
    test(
      locale + " " + item.id + " page is complete, accessible and responsive",
      async ({ page }) => {
        const content = copy[locale][item.group][item.id];
        const url = "/" + locale + item.path[locale];
        for (const width of [360, 768, 1440]) {
          await page.setViewportSize({ width, height: 900 });
          expect((await page.goto(url))?.status()).toBe(200);
          await page.evaluate(() => document.fonts.ready);
          expect(
            await page.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth,
            ),
          ).toBeTruthy();
        }
        await expect(page).toHaveTitle(content.metaTitle);
        await expect(page.locator("h1")).toHaveText(content.title);
        await expect(page.locator(".detail-section h2")).toHaveText(
          content.sections.map((section: { title: string }) => section.title),
        );
        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
          "href",
          "https://rlopes.pt" + url,
        );
        const graph = JSON.parse(
          (await page
            .locator('script[type="application/ld+json"]')
            .textContent())!,
        )["@graph"];
        expect(graph[0]["@type"]).toBe(item.type);
        expect(graph[1].itemListElement).toHaveLength(3);
        await expect(page.locator(".detail-actions .button")).toHaveAttribute(
          "href",
          "/" + locale + "#contact",
        );
        for (const img of await page.locator("main img").all()) {
          await img.scrollIntoViewIfNeeded();
          await expect
            .poll(() =>
              img.evaluate(
                (el: HTMLImageElement) => el.complete && el.naturalWidth > 0,
              ),
            )
            .toBeTruthy();
        }
        const axe = await new AxeBuilder({ page }).analyze();
        expect(axe.violations).toEqual([]);
      },
    );
test("homepages and detail pages link to every detail page without dead ends", async ({
  page,
  request,
}) => {
  for (const locale of locales) {
    const found = new Set<string>();
    await page.goto("/" + locale);
    for (const href of await page
      .locator("main a")
      .evaluateAll((els) => els.map((el) => el.getAttribute("href")!)))
      found.add(href);
    for (const path of detailPaths)
      expect(found).toContain("/" + locale + path[locale]);
    for (const path of detailPaths) {
      await page.goto("/" + locale + path[locale]);
      for (const href of await page
        .locator('main a[href^="/"]')
        .evaluateAll((els) => els.map((el) => el.getAttribute("href")!)))
        found.add(href);
    }
    for (const href of found)
      if (href.startsWith("/") && !href.includes("#"))
        expect((await request.get(href)).status(), href).toBe(200);
  }
});
test("Loprim3D before and after comparison works by keyboard and pointer", async ({
  page,
}) => {
  await page.goto("/pt" + projectPath("loprim3d").pt);
  const slider = page.getByRole("slider", {
    name: copy.pt.detail.compare.control,
  });
  const clip = () =>
    page
      .locator(".compare-before")
      .evaluate((el) => getComputedStyle(el).clipPath);
  await expect(slider).toHaveValue("50");
  await slider.press("Home");
  await expect(slider).toHaveValue("0");
  expect(await clip()).toContain("100%");
  await slider.press("End");
  await expect(slider).toHaveValue("100");
  const box = (await slider.boundingBox())!;
  await slider.click({ position: { x: box.width / 4, y: box.height / 2 } });
  expect(Number(await slider.inputValue())).toBeLessThan(35);
});
test("language switcher keeps the same service with its translated address", async ({
  page,
}) => {
  await page.goto("/fr" + servicePath("maintenance").fr);
  await page.locator('.site-footer a[hreflang="pt-PT"]').click();
  await expect(page).toHaveURL(new RegExp(servicePath("maintenance").pt + "$"));
  await expect(page.locator("h1")).toHaveText(
    copy.pt.servicePages.maintenance.title,
  );
  expect(translatePathname("/fr/legal", "en")).toBe("/en/legal");
  expect(translatePathname("/pt", "fr")).toBe("/fr");
});
test("unknown or untranslated detail addresses return a localized 404", async ({
  page,
}) => {
  for (const path of [
    "/pt/services/creation-site-internet",
    "/pt/projects/unknown",
  ]) {
    expect((await page.goto(path))?.status()).toBe(404);
    await expect(page.locator("h1")).toHaveText(copy.pt.error.title);
  }
});
