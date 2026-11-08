import { getTranslations } from "next-intl/server";
import { ArrowUpRight, Plus } from "lucide-react";
import { archivedProjects, type Project } from "@/data/projects";
import { ProjectImage } from "./ProjectImage";

// Recovered from the V2.4 SelectedWork Git blob; provenance in docs/V2.5.1.md.
export async function SecondaryProjects() {
  const t = await getTranslations("work");
  const p = await getTranslations("projects");
  const a = await getTranslations("archive");
  function projectLink(project: Project) {
    const url = project.url || project.github || project.image;
    if (!url) return null;
    const label = project.url
      ? t("visit")
      : project.github
        ? t("source")
        : t("archive");
    return (
      <a
        className="text-link project-link"
        href={url}
        aria-label={label + " — " + project.name}
      >
        {label}
        <ArrowUpRight size={18} aria-hidden="true" />
      </a>
    );
  }
  function archiveLabel(project: Project) {
    return project.status === "archived" ? (
      <span className="archive-label">{t("archived")}</span>
    ) : null;
  }
  function collectionProject(project: Project) {
    return (
      <article
        key={project.id}
        id={project.id}
        aria-labelledby={project.id + "-title"}
        className={"collection-project project-" + project.id}
        data-project-id={project.id}
      >
        <div className="archive-image">
          <ProjectImage
            src={project.image}
            alt={p(project.id + ".alt")}
            width={project.width}
            height={project.height}
            sizes={
              project.archiveOrder
                ? "(min-width: 1024px) 240px, 112px"
                : "(min-width: 1600px) 700px, (min-width: 768px) 45vw, calc(100vw - 40px)"
            }
          />
        </div>
        <div className="collection-copy">
          <h4 id={project.id + "-title"}>{project.name}</h4>
          <p className="collection-description">
            {p(project.id + ".description")}
          </p>
          {archiveLabel(project)}
          {projectLink(project)}
        </div>
      </article>
    );
  }

  return (
    <div id="archive" className="archive wrap">
      <div className="archive-intro">
        <h3>{a("commercial")}</h3>
      </div>
      <div className="commercial-grid">
        {archivedProjects
          .filter((project) => project.group === "commercial")
          .map(collectionProject)}
      </div>
      <div className="archive-intro archive-collection-heading">
        <h3>{a("recovered")}</h3>
      </div>
      <div className="archive-grid">
        {archivedProjects
          .filter((project) => project.archiveOrder)
          .sort((a, b) => a.archiveOrder! - b.archiveOrder!)
          .map(collectionProject)}
      </div>
      <details className="experiments">
        <summary>
          <h3>{a("experiments")}</h3>
          <span className="summary-action">
            <span className="summary-expand">{a("expand")}</span>
            <span className="summary-collapse">{a("collapse")}</span>
            <Plus aria-hidden="true" className="plus" size={24} />
          </span>
        </summary>
        <p className="experiments-intro">{a("experimentsNote")}</p>
        {archivedProjects
          .filter(
            (project) => project.group === "personal" && !project.archiveOrder,
          )
          .map((project) => (
            <article
              className="experiment-row"
              key={project.id}
              id={project.id}
              aria-labelledby={project.id + "-title"}
              data-project-id={project.id}
            >
              <div className="experiment-image">
                <ProjectImage
                  src={project.image}
                  alt={p(project.id + ".alt")}
                  width={project.width}
                  height={project.height}
                  sizes="160px"
                />
              </div>
              <div>
                <h4 id={project.id + "-title"}>{project.name}</h4>
                <p>{p(project.id + ".description")}</p>
                {archiveLabel(project)}
              </div>
              {projectLink(project)}
            </article>
          ))}
      </details>
    </div>
  );
}
