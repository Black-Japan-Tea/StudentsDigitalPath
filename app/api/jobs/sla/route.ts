import { NextResponse } from "next/server";
import { notifyOverdueInternships } from "@/lib/repositories/system-repository";
import { ru } from "@/locales/ru";
export async function POST(request: Request): Promise<NextResponse> {
  if (
    request.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`
  )
    return NextResponse.json({ error: ru.common.forbidden }, { status: 403 });
  return NextResponse.json({
    status: "ok",
    overdue: await notifyOverdueInternships(),
  });
}
