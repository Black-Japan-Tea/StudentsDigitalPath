"use server";
import { revalidatePath } from "next/cache";
import {
  runAggregatorImport,
  runOneCImport,
} from "@/lib/repositories/integration-repository";
import { requireUser } from "@/lib/session";
export async function runOneCImportAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const files = formData
    .getAll("files")
    .filter((item): item is File => item instanceof File && item.size > 0);
  await runOneCImport(user, files);
  revalidatePath("/office/integrations");
}
export async function runAggregatorImportAction(): Promise<void> {
  const user = await requireUser();
  await runAggregatorImport(user);
  revalidatePath("/office/integrations");
}
