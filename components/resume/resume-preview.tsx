import { Mail } from "lucide-react";
import { ResumeTemplate } from "@prisma/client";
import { SkillList } from "@/components/profile/skill-list";
import type { ResumeContent } from "@/lib/resume/content";
import { ru } from "@/locales/ru";

export function ResumePreview({
  content,
  locale,
  template,
}: {
  content: ResumeContent;
  locale: "RU" | "EN";
  template: ResumeTemplate;
}): React.ReactElement {
  const labels =
    locale === "RU" ? ru.resume.sectionsRu : ru.resume.sectionsEn;
  const isInternship = template === ResumeTemplate.INTERNSHIP;
  return (
    <article className="mx-auto min-h-[900px] w-full max-w-[720px] bg-white p-6 text-slate-900 shadow-card sm:p-10">
      <header
        className={
          isInternship
            ? "rounded-xl bg-slate-100 p-7"
            : "border-b-4 border-blue-700 pb-7"
        }
      >
        <h1 className="text-3xl font-bold">{content.fullName}</h1>
        <p className="mt-2 text-lg font-semibold text-blue-700">
          {content.headline}
        </p>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-600">
          {content.summary}
        </p>
      </header>
      <div
        className={
          isInternship
            ? "mt-7 grid gap-7 md:grid-cols-[0.7fr_1fr]"
            : "mt-7 grid gap-7 md:grid-cols-[1fr_0.7fr]"
        }
      >
        {isInternship ? (
          <aside className="space-y-7 rounded-xl border border-slate-200 p-5">
            <ResumeSidebar content={content} labels={labels} locale={locale} />
          </aside>
        ) : null}
        <div className="space-y-7">
          <ResumeSection title={labels.experience}>
            {content.experience.length ? (
              content.experience.map((item) => (
                <div className="mb-3" key={`${item.employer}-${item.title}`}>
                  <p className="font-semibold">{item.title}</p>
                  <p className="text-sm text-slate-500">{item.employer}</p>
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-500">—</p>
            )}
          </ResumeSection>
          <ResumeSection title={labels.projects}>
            {content.projects.map((project) => (
              <div className="mb-4" key={project.title}>
                <p className="font-semibold">{project.title}</p>
                <p className="text-xs font-medium uppercase text-blue-700">
                  {project.role}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">
                  {project.description}
                </p>
              </div>
            ))}
          </ResumeSection>
        </div>
        {!isInternship ? (
          <aside className="space-y-7">
            <ResumeSidebar content={content} labels={labels} locale={locale} />
          </aside>
        ) : null}
      </div>
      <footer className="mt-10 flex items-center gap-2 border-t border-slate-200 pt-4 text-xs text-slate-500">
        <Mail className="h-3 w-3" />
        {locale === "RU" ? ru.resume.generatedBy : ru.resume.generatedByEn}
      </footer>
    </article>
  );
}

interface ResumeLabels {
  education: string;
  skills: string;
  languages: string;
  achievements: string;
}

function ResumeSidebar({
  content,
  labels,
  locale,
}: {
  content: ResumeContent;
  labels: ResumeLabels;
  locale: "RU" | "EN";
}): React.ReactElement {
  return (
    <>
      <ResumeSection title={labels.education}>
        <p className="text-sm leading-relaxed">{content.education}</p>
      </ResumeSection>
      <ResumeSection title={labels.skills}>
        <SkillList
          locale={locale}
          skills={content.skills}
          tone="resume"
        />
      </ResumeSection>
      <ResumeSection title={labels.languages}>
        <ul className="space-y-1 text-sm">
          {content.languages.map((language) => (
            <li key={language}>• {language}</li>
          ))}
        </ul>
      </ResumeSection>
      <ResumeSection title={labels.achievements}>
        <ul className="space-y-1 text-sm">
          {content.achievements.map((achievement) => (
            <li key={achievement}>• {achievement}</li>
          ))}
        </ul>
      </ResumeSection>
    </>
  );
}

function ResumeSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}): React.ReactElement {
  return (
    <section>
      <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-blue-700">
        {title}
      </h2>
      {children}
    </section>
  );
}
