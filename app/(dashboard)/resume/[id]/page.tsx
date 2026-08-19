import Link from "next/link";
import {
  ArrowLeft,
  Download,
  ExternalLink,
  History,
  RefreshCw,
  RotateCcw,
  Save,
} from "lucide-react";
import {
  rollbackResumeVersionAction,
  toggleResumePublicationAction,
  updateResumeFromProfileAction,
  updateResumeTextAction,
} from "@/app/(dashboard)/resume/actions";
import { ResumePreview } from "@/components/resume/resume-preview";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MutationForm } from "@/components/forms/mutation-form";
import { FormActionButton } from "@/components/forms/form-action-button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  getResume,
  getResumePublicationState,
  getResumeProfileDiff,
} from "@/lib/repositories/resume-repository";
import { requireUser } from "@/lib/session";
import { formatDate } from "@/lib/utils";
import { formatRussianCount } from "@/lib/format/count";
import { ru } from "@/locales/ru";

interface ResumeEditorPageProps {
  params: Promise<{ id: string }>;
}
export default async function ResumeEditorPage({
  params,
}: ResumeEditorPageProps): Promise<React.ReactElement> {
  const { id } = await params;
  const user = await requireUser();
  const [resume, profileDiff, publication] = await Promise.all([
    getResume(user, id),
    getResumeProfileDiff(user, id),
    getResumePublicationState(user),
  ]);
  return (
    <div className="page-shell space-y-6">
      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
        <div className="flex items-center gap-3">
          <Button asChild size="icon" variant="ghost">
            <Link aria-label={ru.common.back} href="/resume">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <h1 className="text-2xl font-bold">{ru.resume.editor}</h1>
            <p className="text-sm text-muted-foreground">
              {resume.title} · {ru.resume.version} {resume.version}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <a href={`/api/resume/${resume.id}/pdf`} target="_blank">
              <Download className="h-4 w-4" />
              {ru.common.exportPdf}
            </a>
          </Button>
          <MutationForm action={toggleResumePublicationAction}>
            <input type="hidden" name="resumeId" value={resume.id} />
            <Button
              disabled={!resume.isPublic && !publication.canPublish}
              type="submit"
            >
              {resume.isPublic ? ru.resume.revoke : ru.resume.publish}
            </Button>
          </MutationForm>
          {!resume.isPublic && !publication.canPublish ? (
            <p className="w-full text-xs text-destructive" role="status">
              {publication.reason}
            </p>
          ) : null}
        </div>
      </div>
      <div className="grid gap-6 2xl:grid-cols-[420px_1fr]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>{ru.resume.changesFromProfile}</CardTitle>
            </CardHeader>
            <CardContent>
              {profileDiff.length ? (
                <div className="space-y-3">
                  {profileDiff.map((item) => (
                    <div
                      className="rounded-lg border border-border p-3 text-sm"
                      key={item.section}
                    >
                      <p className="font-semibold">{item.section}</p>
                      <p className="mt-2 line-clamp-2 text-destructive">
                        {ru.resume.before}: {item.current || "—"}
                      </p>
                      <p className="mt-1 line-clamp-2 text-success">
                        {ru.resume.after}: {item.next || "—"}
                      </p>
                    </div>
                  ))}
                  <MutationForm action={updateResumeFromProfileAction}>
                    <input type="hidden" name="resumeId" value={resume.id} />
                    <Button className="w-full" variant="outline" type="submit">
                      <RefreshCw className="h-4 w-4" />
                      {ru.resume.applyChanges}{" "}
                      {formatRussianCount(
                        profileDiff.length,
                        ru.resume.changesForms,
                      )}
                    </Button>
                  </MutationForm>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  {ru.resume.alreadySynced}
                </p>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>{ru.resume.wordings}</CardTitle>
            </CardHeader>
            <CardContent>
              <MutationForm action={updateResumeTextAction} className="space-y-4">
                <input type="hidden" name="resumeId" value={resume.id} />
                <div className="space-y-2">
                  <Label htmlFor="headline">{ru.resume.headline}</Label>
                  <input
                    className="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm"
                    id="headline"
                    name="headline"
                    defaultValue={resume.content.headline}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="summary">{ru.resume.about}</Label>
                  <textarea
                    className="min-h-40 w-full rounded-lg border border-input bg-background p-3 text-sm"
                    id="summary"
                    name="summary"
                    defaultValue={resume.content.summary}
                    required
                  />
                </div>
                <FormActionButton className="w-full" feedback="saved" type="submit">
                  <Save className="h-4 w-4" />
                  {ru.common.save}
                </FormActionButton>
              </MutationForm>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="h-5 w-5 text-primary" />
                {ru.resume.versions}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {resume.versions.map((version) => (
                <div
                  className="flex items-center justify-between gap-3 rounded-lg border border-border p-3"
                  key={version.id}
                >
                  <div>
                    <p className="text-sm font-semibold">
                      {ru.resume.version} {version.version}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {version.comment} · {formatDate(version.createdAt)}
                    </p>
                  </div>
                  {version.version !== resume.version ? (
                    <MutationForm action={rollbackResumeVersionAction}>
                      <input type="hidden" name="resumeId" value={resume.id} />
                      <input
                        type="hidden"
                        name="version"
                        value={version.version}
                      />
                      <Button
                        size="icon"
                        variant="ghost"
                        type="submit"
                        aria-label={ru.resume.rollback}
                      >
                        <RotateCcw className="h-4 w-4" />
                      </Button>
                    </MutationForm>
                  ) : (
                    <Badge>{ru.common.current}</Badge>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
          {resume.isPublic && resume.publicSlug ? (
            <Button asChild className="w-full" variant="outline">
              <Link href={`/cv/${resume.publicSlug}`} target="_blank">
                <ExternalLink className="h-4 w-4" />
                {ru.resume.publicLink}
              </Link>
            </Button>
          ) : null}
        </div>
        <div className="rounded-xl bg-secondary/60 p-4 lg:p-8">
          <div className="mb-4 flex items-center justify-between">
            <p className="font-semibold">{ru.resume.preview}</p>
            <Badge variant="secondary">
              {ru.statusLabels.resumeLocale[resume.locale]}
            </Badge>
          </div>
          <ResumePreview
            content={resume.content}
            locale={resume.locale}
            template={resume.template}
          />
        </div>
      </div>
    </div>
  );
}
