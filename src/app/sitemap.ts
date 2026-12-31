import type { MetadataRoute } from "next";
import { detailPaths, type LocalizedPath } from "@/data/pages";
import { site } from "@/data/site";
import { routing, type Locale } from "@/i18n/routing";
const same = (path: string): LocalizedPath => ({
  fr: path,
  pt: path,
  en: path,
});
export default function sitemap(): MetadataRoute.Sitemap {
  const entries = [
    { path: same(""), priority: 1 },
    ...detailPaths.map((path) => ({ path, priority: 0.8 })),
    { path: same("/legal"), priority: 0.2 },
    { path: same("/privacy"), priority: 0.2 },
  ];
  return entries.flatMap(({ path, priority }) => {
    const url = (locale: Locale) => site.url + "/" + locale + path[locale];
    return routing.locales.map((locale) => ({
      url: url(locale),
      alternates: {
        languages: {
          fr: url("fr"),
          "pt-PT": url("pt"),
          en: url("en"),
          "x-default": url("fr"),
        },
      },
      changeFrequency: "monthly" as const,
      priority,
    }));
  });
}
