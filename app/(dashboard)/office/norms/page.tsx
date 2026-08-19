import { Save } from "lucide-react";
import { updateNormAction } from "@/app/(dashboard)/office/actions";
import { FormActionButton } from "@/components/forms/form-action-button";
import { MutationForm } from "@/components/forms/mutation-form";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { officeNorms } from "@/lib/repositories/office-repository";
import { requireUser } from "@/lib/session";
import { formatDate } from "@/lib/utils";
import { ru } from "@/locales/ru";
export default async function OfficeNormsPage(): Promise<React.ReactElement> {
  const user = await requireUser();
  const norms = await officeNorms(user);
  return (
    <div className="page-shell space-y-6">
      <div>
        <h1 className="page-heading">{ru.office.normsTitle}</h1>
        <p className="page-subtitle">{ru.office.normsSubtitle}</p>
      </div>
      <div className="space-y-4">
        {norms.map((norm) => (
          <Card key={norm.id}>
            <CardContent className="p-6">
              <MutationForm
                action={updateNormAction}
                className="grid gap-4 lg:grid-cols-[100px_1fr_130px_1fr_auto] lg:items-end"
              >
                <input type="hidden" name="id" value={norm.id} />
                <div>
                  <p className="text-xs text-muted-foreground">
                    {ru.common.code}
                  </p>
                  <p className="mt-2 font-bold">{norm.code}</p>
                </div>
                <div>
                  <p className="font-semibold">{norm.title}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {ru.office.measured} {formatDate(norm.measuredAt)}
                  </p>
                </div>
                <label className="space-y-2 text-sm">
                  <span>{ru.common.minutes}</span>
                  <Input
                    name="minutes"
                    type="number"
                    min="1"
                    defaultValue={norm.minutes}
                  />
                </label>
                <label className="space-y-2 text-sm">
                  <span>{ru.common.comment}</span>
                  <Input name="comment" defaultValue={norm.comment} />
                </label>
                <FormActionButton
                  feedback="saved"
                  size="icon"
                  type="submit"
                  aria-label={ru.common.save}
                >
                  <Save className="h-4 w-4" />
                </FormActionButton>
              </MutationForm>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
