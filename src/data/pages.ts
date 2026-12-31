import type { Locale } from "../i18n/routing";

// Dependency-free: shared by the app, the language switcher, tests and SEO checks.
export const serviceSlugs = {
  creation: {
    fr: "creation-site-internet",
    pt: "criacao-de-websites",
    en: "website-design",
  },
  hosting: {
    fr: "hebergement-site-internet",
    pt: "alojamento-de-websites",
    en: "website-hosting",
  },
  maintenance: {
    fr: "maintenance-site-internet",
    pt: "manutencao-de-websites",
    en: "website-maintenance",
  },
  applications: {
    fr: "application-web-sur-mesure",
    pt: "aplicacoes-web-a-medida",
    en: "custom-web-applications",
  },
} as const satisfies Record<string, Record<Locale, string>>;
export type ServiceId = keyof typeof serviceSlugs;
// Same order as services.items in the message files.
export const serviceIds = Object.keys(serviceSlugs) as ServiceId[];

export const caseStudyIds = ["spooliq", "loprim3d", "photocelos"] as const;
export type CaseStudyId = (typeof caseStudyIds)[number];

export type LocalizedPath = Record<Locale, string>;
export function servicePath(id: ServiceId): LocalizedPath {
  const slugs = serviceSlugs[id];
  return {
    fr: "/services/" + slugs.fr,
    pt: "/services/" + slugs.pt,
    en: "/services/" + slugs.en,
  };
}
export function projectPath(id: CaseStudyId): LocalizedPath {
  const path = "/projects/" + id;
  return { fr: path, pt: path, en: path };
}
export const detailPaths: LocalizedPath[] = [
  ...serviceIds.map(servicePath),
  ...caseStudyIds.map(projectPath),
];
// Service slugs are translated, so changing language needs more than a new prefix.
export function translatePathname(pathname: string, next: Locale) {
  const match = pathname.match(/^\/(fr|pt|en)(\/.*)?$/);
  if (!match) return "/" + next;
  const path = match[2] || "";
  const known = detailPaths.find((item) => item[match[1] as Locale] === path);
  return "/" + next + (known ? known[next] : path);
}
