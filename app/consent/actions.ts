"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { acceptRequiredConsents } from "@/lib/repositories/profile-repository";
import { requireUser } from "@/lib/session";
export async function acceptConsentsAction(): Promise<void> {
  const user = await requireUser();
  const headerStore = await headers();
  const ip =
    headerStore.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  await acceptRequiredConsents(user, ip);
  redirect("/profile?consent=1");
}
