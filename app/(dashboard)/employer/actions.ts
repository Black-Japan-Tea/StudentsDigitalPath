"use server";

import { ApplicationStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  inviteCandidate,
  updateApplicationStatus,
} from "@/lib/repositories/employer-repository";
import { requireUser } from "@/lib/session";

export async function inviteCandidateAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const input = z
    .object({
      studentId: z.string().min(1),
      vacancyId: z.string().min(1),
      message: z.string().min(10).max(1_000),
    })
    .parse({
      studentId: formData.get("studentId"),
      vacancyId: formData.get("vacancyId"),
      message: formData.get("message"),
    });
  await inviteCandidate(user, input.studentId, input.vacancyId, input.message);
  redirect("/employer/applications?invited=1");
}
export async function updateApplicationStatusAction(
  formData: FormData,
): Promise<void> {
  const user = await requireUser();
  const input = z
    .object({
      applicationId: z.string(),
      status: z.nativeEnum(ApplicationStatus),
    })
    .parse({
      applicationId: formData.get("applicationId"),
      status: formData.get("status"),
    });
  await updateApplicationStatus(user, input.applicationId, input.status);
  revalidatePath("/employer/applications");
}
