import Link from "next/link";
import {
  ExternalLink,
  FilePenLine,
  FileText,
  Globe2,
  Plus,
} from "lucide-react";
import {
  createResumeAction,
  toggleResumePublicationAction,
} from "@/app/(dashboard)/resume/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { listResumes } from "@/lib/repositories/resume-repository";
import { requireUser } from "@/lib/session";
import { formatDate } from "@/lib/utils";
import { ru } from "@/locales/ru";

export default async function ResumePage(): Promise<React.ReactElement> {
  const user = await requireUser();
  const resumes = await listResumes(user);
  return (
    <div className="page-shell space-y-6">
      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-end">
        <div>
          <h1 className="page-heading">{ru.resume.title}</h1>
          <p className="page-subtitle">{ru.resume.subtitle}</p>
        </div>
        <form action={createResumeAction} className="flex flex-wrap gap-2">
          <select
            className="h-11 rounded-lg border border-input bg-card px-3 text-sm"
            name="template"
            defaultValue="GENERAL"
          >
            <option value="GENERAL">{ru.resume.generalTemplate}</option>
            <option value="INTERNSHIP">{ru.resume.internshipTemplate}</option>
          </select>
          <select
            className="h-11 rounded-lg border border-input bg-card px-3 text-sm"
            name="locale"
            defaultValue="RU"
          >
            <option value="RU">{ru.resume.russian}</option>
            <option value="EN">English</option>
          </select>
          <Button type="submit">
            <Plus className="h-4 w-4" />
            {ru.resume.create}
          </Button>
        </form>
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        {resumes.map((resume) => (
          <Card key={resume.id}>
            <CardHeader className="flex-row items-start justify-between space-y-0">
              <div className="flex items-start gap-4">
                <span className="rounded-xl bg-primary/10 p-3 text-primary">
                  <FileText className="h-6 w-6" />
                </span>
                <div>
                  <CardTitle>{resume.title}</CardTitle>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {ru.statusLabels.resumeTemplate[resume.template]} ·{" "}
                    {ru.statusLabels.resumeLocale[resume.locale]} ·{" "}
                    {ru.resume.version}{" "}
                    {resume.version}
                  </p>
                </div>
              </div>
              <Badge variant={resume.isPublic ? "success" : "secondary"}>
                {resume.isPublic ? ru.common.published : ru.common.draft}
              </Badge>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground">
                {ru.resume.updated} {formatDate(resume.updatedAt)}
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                <Button asChild variant="outline">
                  <Link href={`/resume/${resume.id}`}>
                    <FilePenLine className="h-4 w-4" />
                    {ru.common.open}
                  </Link>
                </Button>
                <form action={toggleResumePublicationAction}>
                  <input type="hidden" name="resumeId" value={resume.id} />
                  <Button
                    type="submit"
                    variant={resume.isPublic ? "secondary" : "default"}
                  >
                    <Globe2 className="h-4 w-4" />
                    {resume.isPublic ? ru.resume.revoke : ru.resume.publish}
                  </Button>
                </form>
                {resume.isPublic && resume.publicSlug ? (
                  <Button asChild size="icon" variant="ghost">
                    <Link href={`/cv/${resume.publicSlug}`} target="_blank">
                      <ExternalLink className="h-4 w-4" />
                    </Link>
                  </Button>
                ) : null}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
