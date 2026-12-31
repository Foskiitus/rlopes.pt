import { getTranslations, setRequestLocale } from "next-intl/server";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { routing } from "@/i18n/routing";
import { DetailPage, type DetailCopy } from "@/components/DetailPage";
import { BeforeAfter } from "@/components/BeforeAfter";
import { ProjectImage } from "@/components/ProjectImage";
import {
  caseStudyIds,
  projectPath,
  serviceIds,
  servicePath,
} from "@/data/pages";
import { projects } from "@/data/projects";
import { site } from "@/data/site";
import { pageMetadata } from "@/lib/metadata";
type Props = { params: Promise<{ locale: string; slug: string }> };
export function generateStaticParams() {
  return caseStudyIds.map((slug) => ({ slug }));
}
async function resolve(params: Props["params"]) {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const id = caseStudyIds.find((item) => item === slug);
  if (!id) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale });
  return {
    locale,
    id,
    t,
    copy: t.raw("projectPages." + id) as DetailCopy,
    project: projects.find((item) => item.id === id)!,
  };
}
export async function generateMetadata({ params }: Props) {
  const { locale, id, copy } = await resolve(params);
  return pageMetadata(
    locale,
    copy.metaTitle,
    copy.metaDescription,
    projectPath(id),
  );
}
export default async function ProjectPage({ params }: Props) {
  const { locale, id, t, copy, project } = await resolve(params);
  const names = (t.raw("services.items") as { title: string }[]).map(
    (item) => item.title,
  );
  const path = projectPath(id)[locale];
  const url = site.url + "/" + locale + path;
  const mainSizes = "(min-width: 1100px) 1000px, 100vw";
  const mainImage = (
    <ProjectImage
      priority
      src={project.image}
      alt={t("projects." + id + ".alt")}
      width={project.width}
      height={project.height}
      sizes={mainSizes}
    />
  );
  return (
    <DetailPage
      locale={locale}
      path={path}
      parent={{ name: t("nav.work"), hash: "#work" }}
      name={project.name}
      copy={copy}
      schema={{
        "@type": "CreativeWork",
        "@id": url + "#project",
        name: project.name,
        description: copy.metaDescription,
        url,
        image: site.url + project.image,
        ...(project.url && { sameAs: project.url }),
        creator: {
          "@type": "Person",
          "@id": site.url + "/#person",
          name: site.name,
          url: site.url + "/" + locale,
        },
      }}
      actions={
        project.url ? (
          <a className="text-link" href={project.url}>
            {t("work.visit")}
            <ArrowUpRight size={18} aria-hidden="true" />
          </a>
        ) : (
          <span className="archive-label">{t("work.archived")}</span>
        )
      }
      media={
        <div className={"detail-media media-" + id}>
          {project.before ? (
            <BeforeAfter
              before={
                <ProjectImage
                  eager
                  src={project.before.src}
                  alt={t(project.before.alt)}
                  width={project.before.width}
                  height={project.before.height}
                  sizes={mainSizes}
                />
              }
              after={mainImage}
              labels={{
                before: t("detail.compare.before"),
                after: t("detail.compare.after"),
                control: t("detail.compare.control"),
                caption: t("detail.compare.caption"),
              }}
            />
          ) : (
            mainImage
          )}
          {project.gallery?.map((image) => (
            <ProjectImage
              key={image.src}
              src={image.src}
              alt={t(image.alt)}
              width={image.width}
              height={image.height}
              sizes="(min-width: 768px) 60vw, 100vw"
            />
          ))}
        </div>
      }
      related={[
        {
          title: t("detail.otherProjects"),
          links: caseStudyIds
            .filter((item) => item !== id)
            .map((item) => ({
              href: "/" + locale + projectPath(item)[locale],
              label: projects.find((entry) => entry.id === item)!.name,
            })),
        },
        {
          title: t("detail.services"),
          links: serviceIds.map((item, index) => ({
            href: "/" + locale + servicePath(item)[locale],
            label: names[index],
          })),
        },
      ]}
    />
  );
}
