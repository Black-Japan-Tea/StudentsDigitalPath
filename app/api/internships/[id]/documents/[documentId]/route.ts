import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { AuthorizationError } from "@/lib/authz";
import { getInternshipDocument } from "@/lib/repositories/internship-query-repository";
import { storageAdapter } from "@/lib/storage";
import { timestampedPdfFilename } from "@/lib/exports/filename";
import { ru } from "@/locales/ru";

interface Props {
  params: Promise<{ id: string; documentId: string }>;
}

export async function GET(
  _request: Request,
  { params }: Props,
): Promise<NextResponse> {
  const session = await auth();
  if (!session?.user)
    return NextResponse.json({ error: ru.auth.required }, { status: 401 });
  try {
    const { id, documentId } = await params;
    const document = await getInternshipDocument(
      {
        id: session.user.id,
        role: session.user.role,
        studentId: session.user.studentId,
        employerId: session.user.employerId,
        facultyId: session.user.facultyId,
      },
      id,
      documentId,
    );
    const content = await storageAdapter().read(document.filePath);
    const filename = timestampedPdfFilename(
      document.type.toLowerCase(),
      document.createdAt,
    );
    return new NextResponse(Buffer.from(content), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${filename}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error: unknown) {
    if (error instanceof AuthorizationError)
      return NextResponse.json({ error: error.message }, { status: 403 });
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : ru.common.unknownError,
      },
      { status: 404 },
    );
  }
}
