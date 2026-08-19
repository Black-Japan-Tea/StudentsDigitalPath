"use server";

import { ResumeLocale, ResumeTemplate } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  createResume,
  rollbackResumeVersion,
  toggleResumePublication,
  updateResumeFromProfile,
  updateResumeText,
} from "@/lib/repositories/resume-repository";
import { requireUser } from "@/lib/session";

export async function createResumeAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const input = z
    .object({
      locale: z.nativeEnum(ResumeLocale),
      template: z.nativeEnum(ResumeTemplate),
    })
    .parse({
      locale: formData.get("locale"),
      template: formData.get("template"),
    });
  const id = await createResume(user, input.locale, input.template);
  redirect(`/resume/${id}?created=1`);
}
export async function updateResumeFromProfileAction(
  formData: FormData,
): Promise<void> {
  const user = await requireUser();
  const resumeId = z.string().min(1).parse(formData.get("resumeId"));
  await updateResumeFromProfile(user, resumeId);
  revalidatePath(`/resume/${resumeId}`);
}
export async function updateResumeTextAction(
  formData: FormData,
): Promise<void> {
  const user = await requireUser();
  const input = z
    .object({
      resumeId: z.string().min(1),
      headline: z.string().min(3).max(120),
      summary: z.string().min(20).max(1_000),
    })
    .parse({
      resumeId: formData.get("resumeId"),
      headline: formData.get("headline"),
      summary: formData.get("summary"),
    });
  await updateResumeText(user, input.resumeId, input.summary, input.headline);
  revalidatePath(`/resume/${input.resumeId}`);
}
export async function toggleResumePublicationAction(
  formData: FormData,
): Promise<void> {
  const user = await requireUser();
  const resumeId = z.string().min(1).parse(formData.get("resumeId"));
  await toggleResumePublication(user, resumeId);
  revalidatePath("/resume");
  revalidatePath(`/resume/${resumeId}`);
}
export async function rollbackResumeVersionAction(
  formData: FormData,
): Promise<void> {
  const user = await requireUser();
  const input = z
    .object({
      resumeId: z.string(),
      version: z.coerce.number().int().positive(),
    })
    .parse({
      resumeId: formData.get("resumeId"),
      version: formData.get("version"),
    });
  await rollbackResumeVersion(user, input.resumeId, input.version);
  revalidatePath(`/resume/${input.resumeId}`);
}
