import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { ru } from "@/locales/ru";
export async function PATCH(): Promise<NextResponse> {
  const session = await auth();
  if (!session?.user)
    return NextResponse.json({ error: ru.auth.required }, { status: 401 });
  return NextResponse.json(
    {
      error: ru.office.oneCReadOnlyError,
    },
    { status: 403 },
  );
}
