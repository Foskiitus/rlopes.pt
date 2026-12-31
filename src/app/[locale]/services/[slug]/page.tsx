import { getTranslations, setRequestLocale } from "next-intl/server";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { routing, type Locale } from "@/i18n/routing";
import { DetailPage, type DetailCopy } from "@/components/DetailPage";
import {
  caseStudyIds,
  projectPath,
  serviceIds,
  servicePath,
  serviceSlugs,
} from "@/data/pages";
import { projects } from "@/data/projects";
import { site } from "@/data/site";
import { pageMetadata } from "@/lib/metadata";
type Props = { params: Promise<{ locale: string; slug: string }> };
export function generateStaticParams({
  params,
}: {
  params: { locale: string };
}) {
  return serviceIds.map((id) => ({
    slug: serviceSlugs[id][params.locale as Locale],
  }));
}
async function resolve(params: Props["params"]) {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const id = serviceIds.find((item) => serviceSlugs[item][locale] === slug);
  if (!id) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale });
  return { locale, id, t, copy: t.raw("servicePages." + id) as DetailCopy };
}
export async function generateMetadata({ params }: Props) {
  const { locale, id, copy } = await resolve(params);
  return pageMetadata(
    locale,
    copy.metaTitle,
    copy.metaDescription,
    servicePath(id),
  );
}
export default async function ServicePage({ params }: Props) {
  const { locale, id, t, copy } = await resolve(params);
  const names = (t.raw("services.items") as { title: string }[]).map(
    (item) => item.title,
  );
  const name = names[serviceIds.indexOf(id)];
  const path = servicePath(id)[locale];
  const url = site.url + "/" + locale + path;
  return (
    <DetailPage
      locale={locale}
      path={path}
      parent={{ name: t("nav.services"), hash: "#services" }}
      name={name}
      copy={copy}
      schema={{
        "@type": "Service",
        "@id": url + "#service",
        name,
        description: copy.metaDescription,
        url,
        provider: {
          "@type": "Person",
          "@id": site.url + "/#person",
          name: site.name,
          url: site.url + "/" + locale,
        },
        areaServed: site.areasServed.map((city) => ({
          "@type": "City",
          name: city,
        })),
      }}
      related={[
        {
          title: t("detail.otherServices"),
          links: serviceIds.flatMap((item, index) =>
            item === id
              ? []
              : [
                  {
                    href: "/" + locale + servicePath(item)[locale],
                    label: names[index],
                  },
                ],
          ),
        },
        {
          title: t("detail.projects"),
          links: caseStudyIds.map((item) => ({
            href: "/" + locale + projectPath(item)[locale],
            label: projects.find((project) => project.id === item)!.name,
          })),
        },
      ]}
    />
  );
}
