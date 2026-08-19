import {
  Document,
  Page,
  StyleSheet,
  Text,
  View,
  renderToBuffer,
} from "@react-pdf/renderer";
import { ResumeLocale, ResumeTemplate } from "@prisma/client";
import { NextResponse } from "next/server";
import React from "react";
import { auth } from "@/auth";
import { PDF_FONT_FAMILY, registerPdfFonts } from "@/lib/pdf/fonts";
import { PDF_COLORS } from "@/lib/pdf/theme";
import { timestampedPdfFilename } from "@/lib/exports/filename";
import { getResume } from "@/lib/repositories/resume-repository";
import type { ResumeSkillContent } from "@/lib/resume/content";
import { ru } from "@/locales/ru";

const styles = StyleSheet.create({
  page: {
    padding: 42,
    fontFamily: PDF_FONT_FAMILY,
    fontSize: 10,
    color: PDF_COLORS.foreground,
  },
  header: {
    borderBottomWidth: 3,
    borderBottomColor: PDF_COLORS.primary,
    paddingBottom: 16,
    marginBottom: 20,
  },
  internshipHeader: {
    backgroundColor: PDF_COLORS.borderSubtle,
    padding: 16,
    marginBottom: 20,
    borderRadius: 6,
  },
  name: { fontSize: 24, fontWeight: 700 },
  headline: { marginTop: 7, color: PDF_COLORS.primary, fontSize: 14 },
  summary: { marginTop: 12, lineHeight: 1.5 },
  columns: { flexDirection: "row", gap: 24 },
  column: { flexGrow: 1, flexBasis: 0 },
  section: { marginBottom: 18 },
  title: {
    color: PDF_COLORS.primary,
    fontSize: 10,
    fontWeight: 700,
    marginBottom: 8,
    textTransform: "uppercase",
  },
  item: { marginBottom: 5, lineHeight: 1.4 },
  skillRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 5,
    marginBottom: 5,
  },
  skillText: { flexGrow: 1, flexBasis: 0, lineHeight: 1.4 },
  verifiedSkill: {
    color: PDF_COLORS.success,
    fontSize: 10,
    fontWeight: 700,
  },
});

interface PdfRouteProps {
  params: Promise<{ id: string }>;
}
export async function GET(
  _request: Request,
  { params }: PdfRouteProps,
): Promise<NextResponse> {
  const session = await auth();
  if (!session?.user)
    return NextResponse.json({ error: ru.auth.required }, { status: 401 });
  const { id } = await params;
  const resume = await getResume(
    {
      id: session.user.id,
      role: session.user.role,
      studentId: session.user.studentId,
      employerId: session.user.employerId,
      facultyId: session.user.facultyId,
    },
    id,
  );
  const filename = timestampedPdfFilename(
    `resume-${resume.locale.toLowerCase()}`,
  );
  const labels =
    resume.locale === ResumeLocale.RU
      ? ru.resume.sectionsRu
      : ru.resume.sectionsEn;
  const isInternship = resume.template === ResumeTemplate.INTERNSHIP;
  const primaryColumn = isInternship ? (
    <View style={styles.column}>
      <PdfSection title={labels.education} items={[resume.content.education]} />
      <PdfSkillSection title={labels.skills} skills={resume.content.skills} />
      <PdfSection title={labels.languages} items={resume.content.languages} />
    </View>
  ) : (
    <View style={styles.column}>
      <PdfSection
        title={labels.projects}
        items={resume.content.projects.map(
          (item) => `${item.title} — ${item.role}\n${item.description}`,
        )}
      />
      <PdfSection
        title={labels.achievements}
        items={resume.content.achievements}
      />
    </View>
  );
  const secondaryColumn = isInternship ? (
    <View style={styles.column}>
      <PdfSection
        title={labels.projects}
        items={resume.content.projects.map(
          (item) => `${item.title} — ${item.role}\n${item.description}`,
        )}
      />
      <PdfSection
        title={labels.experience}
        items={resume.content.experience.map(
          (item) => `${item.title} — ${item.employer}`,
        )}
      />
      <PdfSection
        title={labels.achievements}
        items={resume.content.achievements}
      />
    </View>
  ) : (
    <View style={styles.column}>
      <PdfSection title={labels.education} items={[resume.content.education]} />
      <PdfSkillSection title={labels.skills} skills={resume.content.skills} />
      <PdfSection title={labels.languages} items={resume.content.languages} />
    </View>
  );
  registerPdfFonts();
  const buffer = await renderToBuffer(
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={isInternship ? styles.internshipHeader : styles.header}>
          <Text style={styles.name}>{resume.content.fullName}</Text>
          <Text style={styles.headline}>{resume.content.headline}</Text>
          <Text style={styles.summary}>{resume.content.summary}</Text>
        </View>
        <View style={styles.columns}>
          {primaryColumn}
          {secondaryColumn}
        </View>
      </Page>
    </Document>,
  );
  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${filename}"`,
      "Cache-Control": "private, no-store",
    },
  });
}

function PdfSkillSection({
  title,
  skills,
}: {
  title: string;
  skills: ResumeSkillContent[];
}): React.ReactElement {
  return (
    <View style={styles.section}>
      <Text style={styles.title}>{title}</Text>
      {skills.map((skill, index) => (
        <View style={styles.skillRow} key={`${skill.name}-${index}`}>
          <Text style={styles.skillText}>
            {skill.name} · {skill.level}
          </Text>
          {skill.verified ? <Text style={styles.verifiedSkill}>✓</Text> : null}
        </View>
      ))}
    </View>
  );
}

function PdfSection({
  title,
  items,
}: {
  title: string;
  items: string[];
}): React.ReactElement {
  return (
    <View style={styles.section}>
      <Text style={styles.title}>{title}</Text>
      {items.map((item, index) => (
        <Text style={styles.item} key={`${title}-${index}`}>
          • {item}
        </Text>
      ))}
    </View>
  );
}
