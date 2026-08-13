"use server";
import { EmployerStatus, SkillCategory, VacancyStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  createSkill,
  mapSkillCandidate,
  moderateEmployer,
  moderateVacancy,
  rejectSkillCandidate,
  setUserActive,
  updateNorm,
  updateSkill,
} from "@/lib/repositories/office-repository";
import { requireUser } from "@/lib/session";
export async function moderateEmployerAction(
  formData: FormData,
): Promise<void> {
  const user = await requireUser();
  const input = z
    .object({ id: z.string(), status: z.nativeEnum(EmployerStatus) })
    .parse({ id: formData.get("id"), status: formData.get("status") });
  await moderateEmployer(user, input.id, input.status);
  revalidatePath("/office/employers");
}
export async function moderateVacancyAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const input = z
    .object({
      id: z.string(),
      status: z.enum([VacancyStatus.PUBLISHED, VacancyStatus.ARCHIVED]),
    })
    .parse({ id: formData.get("id"), status: formData.get("status") });
  await moderateVacancy(user, input.id, input.status);
  revalidatePath("/office/employers");
  revalidatePath("/vacancies");
}
export async function createSkillAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const input = z
    .object({
      name: z.string().min(2),
      category: z.nativeEnum(SkillCategory),
      aliases: z.string(),
    })
    .parse({
      name: formData.get("name"),
      category: formData.get("category"),
      aliases: formData.get("aliases") ?? "",
    });
  await createSkill(
    user,
    input.name,
    input.category,
    input.aliases
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean),
  );
  revalidatePath("/office/skills");
}
export async function updateSkillAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const input = z
    .object({
      id: z.string(),
      name: z.string().min(2),
      category: z.nativeEnum(SkillCategory),
      aliases: z.string(),
      isActive: z
        .enum(["true", "false"])
        .transform((value) => value === "true"),
    })
    .parse({
      id: formData.get("id"),
      name: formData.get("name"),
      category: formData.get("category"),
      aliases: formData.get("aliases") ?? "",
      isActive: formData.get("isActive"),
    });
  await updateSkill(user, input.id, {
    name: input.name,
    category: input.category,
    aliases: input.aliases
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean),
    isActive: input.isActive,
  });
  revalidatePath("/office/skills");
}
export async function mapSkillCandidateAction(
  formData: FormData,
): Promise<void> {
  const user = await requireUser();
  const input = z
    .object({ candidateId: z.string(), skillId: z.string() })
    .parse({
      candidateId: formData.get("candidateId"),
      skillId: formData.get("skillId"),
    });
  await mapSkillCandidate(user, input.candidateId, input.skillId);
  revalidatePath("/office/skills");
}
export async function rejectSkillCandidateAction(
  formData: FormData,
): Promise<void> {
  const user = await requireUser();
  const candidateId = z.string().parse(formData.get("candidateId"));
  await rejectSkillCandidate(user, candidateId);
  revalidatePath("/office/skills");
}
export async function updateNormAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const input = z
    .object({
      id: z.string(),
      minutes: z.coerce.number().int().positive(),
      comment: z.string().min(3),
    })
    .parse({
      id: formData.get("id"),
      minutes: formData.get("minutes"),
      comment: formData.get("comment"),
    });
  await updateNorm(user, input.id, input.minutes, input.comment);
  revalidatePath("/office/norms");
}
export async function setUserActiveAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const input = z
    .object({
      userId: z.string(),
      active: z.enum(["true", "false"]).transform((value) => value === "true"),
    })
    .parse({ userId: formData.get("userId"), active: formData.get("active") });
  await setUserActive(user, input.userId, input.active);
  revalidatePath("/admin/users");
}
