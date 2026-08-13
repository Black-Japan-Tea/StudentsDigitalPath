import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { ResumePreview } from "@/components/resume/resume-preview";
import { getPublicProfileBySlug } from "@/lib/repositories/profile-repository";
import { ru } from "@/locales/ru";

export const metadata: Metadata = {
  title: ru.publicResume.title,
  robots: { index: false, follow: false },
};

interface PublicResumePageProps {
  params: Promise<{ slug: string }>;
}

export default async function PublicResumePage({
  params,
}: PublicResumePageProps): Promise<React.ReactElement> {
  const { slug } = await params;
  const resume = await getPublicProfileBySlug(slug);
  if (!resume) notFound();
  return (
    <main className="min-h-screen bg-secondary/40">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
          <div>
            <p className="font-bold text-primary">{ru.brand.product}</p>
            <p className="text-xs text-muted-foreground">{ru.brand.academy}</p>
          </div>
          <Badge variant="secondary">
            {resume.locale === "EN"
              ? ru.publicResume.badgeEn
              : ru.publicResume.badge}
          </Badge>
        </div>
      </header>
      <div className="mx-auto max-w-5xl px-6 py-10">
        <ResumePreview
          content={resume.content}
          locale={resume.locale}
          template={resume.template}
        />
      </div>
    </main>
  );
}
