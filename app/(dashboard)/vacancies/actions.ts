"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { applicationSchema } from "@/lib/validation/application";
import { requireUser } from "@/lib/session";
import {
  applyToVacancy,
  respondToInvitation,
  toggleSavedVacancy,
} from "@/lib/repositories/vacancy-repository";

export async function applyToVacancyAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const input = applicationSchema.parse({
    vacancyId: formData.get("vacancyId"),
    resumeId: formData.get("resumeId"),
    coverLetter: formData.get("coverLetter"),
  });
  await applyToVacancy(user, input);
  revalidatePath(`/vacancies/${input.vacancyId}`);
  revalidatePath("/applications");
  redirect("/applications?created=1");
}

export async function toggleSavedVacancyAction(
  formData: FormData,
): Promise<void> {
  const user = await requireUser();
  const vacancyId = String(formData.get("vacancyId") ?? "");
  await toggleSavedVacancy(user, vacancyId);
  revalidatePath("/vacancies");
  revalidatePath(`/vacancies/${vacancyId}`);
}

export async function respondToInvitationAction(
  formData: FormData,
): Promise<void> {
  const user = await requireUser();
  const invitationId = String(formData.get("invitationId") ?? "");
  const accepted = formData.get("response") === "accept";
  await respondToInvitation(user, invitationId, accepted);
  revalidatePath("/applications");
}
