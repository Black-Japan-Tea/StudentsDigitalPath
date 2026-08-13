import { NextResponse } from "next/server";
import { checkDatabaseHealth } from "@/lib/repositories/system-repository";
import { ru } from "@/locales/ru";

export async function GET(): Promise<NextResponse> {
  try {
    await checkDatabaseHealth();
    return NextResponse.json({ status: "ok" });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : ru.common.unknownError;
    return NextResponse.json({ status: "error", message }, { status: 503 });
  }
}
