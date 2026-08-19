"use server";
import { WorkFormat } from "@prisma/client";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  archiveEmployerVacancy,
  createEmployerVacancy,
  updateEmployerVacancy,
} from "@/lib/repositories/employer-vacancy-repository";
import { requireUser } from "@/lib/session";
import {
  vacancyPublicationSchema,
  type VacancyPublicationInput,
} from "@/lib/validation/vacancy";
export async function createEmployerVacancyAction(
  rawInput: VacancyPublicationInput,
): Promise<string> {
  const user = await requireUser();
  const parsed = vacancyPublicationSchema.parse(rawInput);
  return createEmployerVacancy(user, parsed);
}
const updateSchema = z.object({
  id: z.string(),
  title: z.string().min(5),
  description: z.string().min(40),
  city: z.string().min(2),
  workFormat: z.nativeEnum(WorkFormat),
  minGpa: z.coerce.number().min(2).max(5).optional(),
});
export async function updateEmployerVacancyAction(
  formData: FormData,
): Promise<void> {
  const user = await requireUser();
  const input = updateSchema.parse({
    id: formData.get("id"),
    title: formData.get("title"),
    description: formData.get("description"),
    city: formData.get("city"),
    workFormat: formData.get("workFormat"),
    minGpa: formData.get("minGpa") || undefined,
  });
  await updateEmployerVacancy(user, input.id, input);
  redirect(`/employer/vacancies/${input.id}?saved=1`);
}
export async function archiveEmployerVacancyAction(
  formData: FormData,
): Promise<void> {
  const user = await requireUser();
  const id = z.string().parse(formData.get("id"));
  await archiveEmployerVacancy(user, id);
  redirect("/employer/vacancies?archived=1");
}
