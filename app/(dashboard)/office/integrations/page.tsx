import {
  CheckCircle2,
  Database,
  FileDiff,
  Play,
  UploadCloud,
} from "lucide-react";
import {
  runAggregatorImportAction,
  runOneCImportAction,
} from "@/app/(dashboard)/office/integrations/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MutationForm } from "@/components/forms/mutation-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FileInput } from "@/components/ui/file-input";
import { listIntegrationRuns } from "@/lib/repositories/integration-repository";
import { studentSyncHistory } from "@/lib/repositories/office-repository";
import { requireUser } from "@/lib/session";
import { formatDate } from "@/lib/utils";
import { ru } from "@/locales/ru";
export default async function IntegrationsPage(): Promise<React.ReactElement> {
  const user = await requireUser();
  const [runs, syncHistory] = await Promise.all([
    listIntegrationRuns(user),
    studentSyncHistory(user, "VAVT-00001"),
  ]);
  return (
    <div className="page-shell space-y-6">
      <div>
        <h1 className="page-heading">{ru.integration.title}</h1>
        <p className="page-subtitle">{ru.integration.subtitle}</p>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-5 w-5 text-primary" />
              {ru.office.oneC}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Badge variant="warning">{ru.office.mockFileImport}</Badge>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              {ru.office.oneCReadOnlyHint}
            </p>
            <MutationForm action={runOneCImportAction} className="mt-5 space-y-4">
              <FileInput
                ariaLabel={ru.integration.importFiles}
                name="files"
                multiple
                accept=".csv,.xlsx"
              />
              <Button type="submit">
                <UploadCloud className="h-4 w-4" />
                {ru.integration.run}
              </Button>
            </MutationForm>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{ru.office.vacancyAggregator}</CardTitle>
          </CardHeader>
          <CardContent>
            <Badge variant="warning">{ru.office.mockFortyVacancies}</Badge>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              {ru.office.aggregatorHint}
            </p>
            <MutationForm action={runAggregatorImportAction} className="mt-5">
              <Button type="submit">
                <Play className="h-4 w-4" />
                {ru.office.runMockAdapter}
              </Button>
            </MutationForm>
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>{ru.integration.history}</CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-border">
          {runs.map((run) => (
            <div
              className="grid gap-3 py-4 sm:grid-cols-[120px_120px_1fr_auto] sm:items-center"
              key={run.id}
            >
              <Badge>
                {ru.statusLabels.integrationSource[run.source]}
              </Badge>
              <Badge
                variant={run.status === "SUCCESS" ? "success" : "destructive"}
              >
                {ru.statusLabels.integration[run.status]}
              </Badge>
              <div>
                <p className="text-sm">
                  {ru.office.recordsIn}: {run.recordsIn} · {ru.office.created}:{" "}
                  {run.created} · {ru.office.updated}: {run.updated} ·{" "}
                  {ru.office.unchanged}: {run.skipped}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {formatDate(run.startedAt)}
                </p>
              </div>
              {run.diffReportPath?.includes("empty-diff") ||
              run.diffReportPath?.includes("reference-diff") ? (
                <span className="flex items-center gap-2 text-sm text-success">
                  <CheckCircle2 className="h-4 w-4" />
                  {ru.integration.zeroDiff}
                </span>
              ) : run.diffReportPath ? (
                <span className="flex items-center gap-2 text-sm text-warning">
                  <FileDiff className="h-4 w-4" />
                  {ru.office.hasDiff}
                </span>
              ) : (
                <FileDiff className="h-5 w-5 text-muted-foreground" />
              )}
            </div>
          ))}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{ru.integration.changeHistory}</CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-border">
          {syncHistory.map((change, index) => (
            <div className="py-3 text-sm" key={`${change.field}-${change.createdAt.toISOString()}-${index}`}>
              <p className="font-medium">{change.field}</p>
              <p className="mt-1 text-muted-foreground">
                {change.oldValue ?? "—"} → {change.newValue ?? "—"} ·{" "}
                {formatDate(change.createdAt)}
              </p>
            </div>
          ))}
          {syncHistory.length === 0 ? (
            <p className="py-3 text-sm text-muted-foreground">
              {ru.integration.noChanges}
            </p>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
