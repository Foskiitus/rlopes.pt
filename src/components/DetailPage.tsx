import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { ArrowUpRight } from "lucide-react";
import { site } from "@/data/site";
import type { Locale } from "@/i18n/routing";

export type DetailCopy = {
  metaTitle: string;
  metaDescription: string;
  title: string;
  lead: string;
  sections: { title: string; text: string; items?: string[] }[];
};
export async function DetailPage({
  locale,
  path,
  parent,
  name,
  copy,
  schema,
  actions,
  media,
  related,
}: {
  locale: Locale;
  path: string;
  parent: { name: string; hash: string };
  name: string;
  copy: DetailCopy;
  schema: Record<string, unknown>;
  actions?: ReactNode;
  media?: ReactNode;
  related: { title: string; links: { href: string; label: string }[] }[];
}) {
  const t = await getTranslations("detail");
  const home = "/" + locale;
  const url = site.url + home + path;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      schema,
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { name: t("home"), item: site.url + home },
          { name: parent.name, item: site.url + home + parent.hash },
          { name, item: url },
        ].map((item, index) => ({
          "@type": "ListItem",
          position: index + 1,
          ...item,
        })),
      },
    ],
  };
  return (
    <main id="main" className="detail-page wrap">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <nav className="breadcrumb" aria-label={t("breadcrumb")}>
        <ol>
          <li>
            <a href={home}>{t("home")}</a>
          </li>
          <li>
            <a href={home + parent.hash}>{parent.name}</a>
          </li>
          <li aria-current="page">{name}</li>
        </ol>
      </nav>
      <header className="detail-header">
        <h1>{copy.title}</h1>
        <div>
          <p className="detail-lead">{copy.lead}</p>
          <div className="detail-actions">
            <a className="button button-dark" href={home + "#contact"}>
              {t("cta")}
              <ArrowUpRight aria-hidden="true" size={20} />
            </a>
            {actions}
          </div>
        </div>
      </header>
      {media}
      {copy.sections.map((section) => (
        <section key={section.title} className="detail-section">
          <h2>{section.title}</h2>
          <div>
            <p>{section.text}</p>
            {section.items && (
              <ul>
                {section.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
          </div>
        </section>
      ))}
      <aside className="detail-related">
        {related.map((group) => (
          <nav key={group.title} aria-label={group.title}>
            <h2>{group.title}</h2>
            <ul>
              {group.links.map((link) => (
                <li key={link.href}>
                  <a className="text-link" href={link.href}>
                    {link.label}
                    <ArrowUpRight size={18} aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </aside>
    </main>
  );
}
