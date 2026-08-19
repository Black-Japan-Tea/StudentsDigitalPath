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
import { MutationForm } from "@/components/forms/mutation-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SelectField } from "@/components/ui/select-field";
import {
  getResumePublicationState,
  listResumes,
} from "@/lib/repositories/resume-repository";
import { requireUser } from "@/lib/session";
import { formatDate } from "@/lib/utils";
import { ru } from "@/locales/ru";

export default async function ResumePage(): Promise<React.ReactElement> {
  const user = await requireUser();
  const [resumes, publication] = await Promise.all([
    listResumes(user),
    getResumePublicationState(user),
  ]);
  return (
    <div className="page-shell space-y-6">
      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-end">
        <div>
          <h1 className="page-heading">{ru.resume.title}</h1>
          <p className="page-subtitle">{ru.resume.subtitle}</p>
        </div>
        <MutationForm action={createResumeAction} className="flex flex-wrap gap-2">
          <SelectField
            ariaLabel={ru.resume.template}
            className="bg-card"
            name="template"
            defaultValue="GENERAL"
            options={[
              { value: "GENERAL", label: ru.resume.generalTemplate },
              { value: "INTERNSHIP", label: ru.resume.internshipTemplate },
            ]}
          />
          <SelectField
            ariaLabel={ru.resume.language}
            className="bg-card"
            name="locale"
            defaultValue="RU"
            options={[
              { value: "RU", label: ru.resume.russian },
              { value: "EN", label: ru.resume.english },
            ]}
          />
          <Button type="submit">
            <Plus className="h-4 w-4" />
            {ru.resume.create}
          </Button>
        </MutationForm>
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
                <MutationForm action={toggleResumePublicationAction}>
                  <input type="hidden" name="resumeId" value={resume.id} />
                  <Button
                    disabled={!resume.isPublic && !publication.canPublish}
                    type="submit"
                    variant={resume.isPublic ? "secondary" : "default"}
                  >
                    <Globe2 className="h-4 w-4" />
                    {resume.isPublic ? ru.resume.revoke : ru.resume.publish}
                  </Button>
                </MutationForm>
                {!resume.isPublic && !publication.canPublish ? (
                  <p className="basis-full text-xs text-destructive" role="status">
                    {publication.reason}
                  </p>
                ) : null}
                {resume.isPublic && resume.publicSlug ? (
                  <Button asChild size="icon" variant="ghost">
                    <Link
                      aria-label={ru.resume.publicLink}
                      href={`/cv/${resume.publicSlug}`}
                      target="_blank"
                    >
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
