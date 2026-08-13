"use server";
import { AchievementType } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  addStudentAchievement,
  addStudentProject,
  addStudentSkill,
  softDeleteOwnProfileItem,
} from "@/lib/repositories/profile-repository";
import { requireUser } from "@/lib/session";
import { moscowCalendarDate } from "@/lib/utils";

export async function addStudentSkillAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const input = z
    .object({
      skillId: z.string().optional(),
      rawText: z.string().max(120).optional(),
      level: z.coerce.number().int().min(1).max(3),
      evidenceUrl: z.string().url().optional(),
    })
    .parse({
      skillId: formData.get("skillId") || undefined,
      rawText: formData.get("rawText") || undefined,
      level: formData.get("level"),
      evidenceUrl: formData.get("evidenceUrl") || undefined,
    });
  await addStudentSkill(user, input);
  revalidatePath("/profile");
  revalidatePath("/profile/skills");
  revalidatePath("/vacancies");
}
export async function addStudentProjectAction(
  formData: FormData,
): Promise<void> {
  const user = await requireUser();
  const input = z
    .object({
      title: z.string().min(3).max(120),
      description: z.string().min(10).max(1_000),
      role: z.string().min(2).max(100),
      url: z.string().url().optional(),
    })
    .parse({
      title: formData.get("title"),
      description: formData.get("description"),
      role: formData.get("role"),
      url: formData.get("url") || undefined,
    });
  await addStudentProject(user, input);
  revalidatePath("/profile");
}
export async function addStudentAchievementAction(
  formData: FormData,
): Promise<void> {
  const user = await requireUser();
  const input = z
    .object({
      title: z.string().min(3).max(160),
      type: z.nativeEnum(AchievementType),
      date: z.string().transform((value, context) => {
        const date = moscowCalendarDate(value);
        if (!date) {
          context.addIssue({ code: "custom", message: "Некорректная дата" });
          return z.NEVER;
        }
        return date;
      }),
      evidenceUrl: z.string().url().optional(),
    })
    .parse({
      title: formData.get("title"),
      type: formData.get("type"),
      date: formData.get("date"),
      evidenceUrl: formData.get("evidenceUrl") || undefined,
    });
  await addStudentAchievement(user, input);
  revalidatePath("/profile");
}
export async function deleteOwnProfileItemAction(
  formData: FormData,
): Promise<void> {
  const user = await requireUser();
  const input = z
    .object({ kind: z.enum(["project", "achievement"]), id: z.string() })
    .parse({ kind: formData.get("kind"), id: formData.get("id") });
  await softDeleteOwnProfileItem(user, input.kind, input.id);
  revalidatePath("/profile");
}
