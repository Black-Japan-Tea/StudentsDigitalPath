"use server";

import { PrivacyMode } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  revokePartnerSharing,
  setPrivacyMode,
  setSectionVisibility,
} from "@/lib/repositories/privacy-repository";
import { profileSectionKeys } from "@/lib/privacy/types";
import { requireUser } from "@/lib/session";

const modeSchema = z.enum([
  PrivacyMode.PRIVATE,
  PrivacyMode.ANONYMOUS,
  PrivacyMode.PUBLIC,
]);

const sectionSchema = z.object({
  section: z.enum(profileSectionKeys),
  audience: z.enum(["staff", "partners", "public"]),
  visible: z.enum(["true", "false"]).transform((value) => value === "true"),
});

export async function updatePrivacyModeAction(
  formData: FormData,
): Promise<void> {
  const user = await requireUser();
  const mode = modeSchema.parse(formData.get("mode"));
  await setPrivacyMode(user, mode);
  revalidatePath("/privacy");
  revalidatePath("/profile");
}

export async function updateSectionAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const input = sectionSchema.parse({
    section: formData.get("section"),
    audience: formData.get("audience"),
    visible: formData.get("visible"),
  });
  await setSectionVisibility(
    user,
    input.section,
    input.audience,
    input.visible,
  );
  revalidatePath("/privacy");
}

export async function revokePartnerSharingAction(): Promise<void> {
  const user = await requireUser();
  await revokePartnerSharing(user);
  revalidatePath("/privacy");
  revalidatePath("/resume");
}
