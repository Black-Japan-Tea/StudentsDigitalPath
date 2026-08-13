"use server";
import { InternshipStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  assignEmployerSupervisor,
  assignUniversitySupervisor,
  bulkTransitionInternships,
  evaluateAndCompleteInternship,
  transitionInternship,
} from "@/lib/repositories/internship-repository";
import { requireUser } from "@/lib/session";

export async function transitionInternshipAction(
  formData: FormData,
): Promise<void> {
  const user = await requireUser();
  const input = z
    .object({
      internshipId: z.string(),
      targetStatus: z.nativeEnum(InternshipStatus),
      comment: z.string().max(1_000).optional(),
    })
    .parse({
      internshipId: formData.get("internshipId"),
      targetStatus: formData.get("targetStatus"),
      comment: formData.get("comment") || undefined,
    });
  await transitionInternship(user, input);
  revalidatePath(`/internships/${input.internshipId}`);
  revalidatePath(`/employer/internships/${input.internshipId}`);
  revalidatePath("/office/inbox");
}
export async function evaluateInternshipAction(
  formData: FormData,
): Promise<void> {
  const user = await requireUser();
  const internshipId = z.string().parse(formData.get("internshipId"));
  const skillIds = formData.getAll("skillId").map(String);
  const scores = Object.fromEntries(
    skillIds.map((skillId) => [
      skillId,
      Number(formData.get(`score-${skillId}`) ?? 1),
    ]),
  );
  const input = z
    .object({
      overallScore: z.coerce.number().min(1).max(5),
      comment: z.string().min(10),
      wouldHire: z
        .enum(["true", "false"])
        .transform((value) => value === "true"),
    })
    .parse({
      overallScore: formData.get("overallScore"),
      comment: formData.get("comment"),
      wouldHire: formData.get("wouldHire"),
    });
  await evaluateAndCompleteInternship(user, { internshipId, scores, ...input });
  revalidatePath(`/employer/internships/${internshipId}`);
  revalidatePath("/employer/candidates");
}
export async function bulkTransitionInternshipsAction(
  formData: FormData,
): Promise<void> {
  const user = await requireUser();
  const ids = formData.getAll("internshipIds").map(String).filter(Boolean);
  if (!ids.length) return;
  await bulkTransitionInternships(user, ids);
  revalidatePath("/office/inbox");
  revalidatePath("/office/internships");
}
export async function assignEmployerSupervisorAction(
  formData: FormData,
): Promise<void> {
  const user = await requireUser();
  const input = z
    .object({
      internshipId: z.string(),
      supervisorName: z.string().trim().min(5).max(160),
    })
    .parse({
      internshipId: formData.get("internshipId"),
      supervisorName: formData.get("supervisorName"),
    });
  await assignEmployerSupervisor(
    user,
    input.internshipId,
    input.supervisorName,
  );
  revalidatePath(`/employer/internships/${input.internshipId}`);
}
export async function assignUniversitySupervisorAction(
  formData: FormData,
): Promise<void> {
  const user = await requireUser();
  const input = z
    .object({
      internshipId: z.string(),
      supervisorName: z.string().trim().min(5).max(160),
    })
    .parse({
      internshipId: formData.get("internshipId"),
      supervisorName: formData.get("supervisorName"),
    });
  await assignUniversitySupervisor(
    user,
    input.internshipId,
    input.supervisorName,
  );
  revalidatePath(`/office/internships/${input.internshipId}`);
  revalidatePath("/office/inbox");
}
