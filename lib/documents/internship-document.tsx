import { readFile } from "node:fs/promises";
import path from "node:path";
import {
  Document,
  Page,
  StyleSheet,
  Text,
  View,
  renderToBuffer,
} from "@react-pdf/renderer";
import type { InternshipDocumentType } from "@prisma/client";
import React from "react";
import { PDF_FONT_FAMILY, registerPdfFonts } from "@/lib/pdf/fonts";
import { PDF_COLORS } from "@/lib/pdf/theme";
import { storageAdapter } from "@/lib/storage";
import { ru } from "@/locales/ru";

const academy = {
  name: process.env.ACADEMY_NAME ?? ru.brand.academy,
  address: process.env.ACADEMY_ADDRESS ?? ru.brand.address,
} as const;

const templateNames: Readonly<Record<InternshipDocumentType, string>> = {
  APPLICATION: "application.html",
  DEPT_APPROVAL: "dept-approval.html",
  CONTRACT: "contract.html",
  ASSIGNMENT: "assignment.html",
  REPORT: "report.html",
  EVALUATION: "evaluation.html",
};

export interface InternshipDocumentData {
  studentName: string;
  employerName: string;
  positionTitle: string;
  dateFrom: Date;
  dateTo: Date;
  universitySupervisorName: string | null;
  employerSupervisorName: string | null;
}

const styles = StyleSheet.create({
  page: {
    padding: 48,
    fontFamily: PDF_FONT_FAMILY,
    fontSize: 11,
    lineHeight: 1.55,
    color: PDF_COLORS.foreground,
  },
  brand: { fontSize: 9, color: PDF_COLORS.muted, marginBottom: 24 },
  title: {
    fontSize: 21,
    fontWeight: 700,
    color: PDF_COLORS.primary,
    marginBottom: 24,
  },
  row: { marginBottom: 11 },
  value: { marginTop: 3 },
  footer: {
    position: "absolute",
    left: 48,
    right: 48,
    bottom: 36,
    borderTopWidth: 1,
    borderTopColor: PDF_COLORS.border,
    paddingTop: 10,
    fontSize: 8,
    color: PDF_COLORS.muted,
  },
});

export async function generateInternshipDocument(
  internshipId: string,
  type: InternshipDocumentType,
  data: InternshipDocumentData,
): Promise<string> {
  const templatePath = path.join(
    process.cwd(),
    "templates",
    "internships",
    templateNames[type],
  );
  const template = await readFile(templatePath, "utf8");
  validateTemplate(template, type);
  const content = populateTemplate(template, data);
  registerPdfFonts();
  const buffer = await renderToBuffer(
    <Document>
      <Page size="A4" style={styles.page}>
        <Text style={styles.brand}>
          {ru.brand.shortAcademy} / {templateNames[type]}
        </Text>
        <Text style={styles.title}>{content.title}</Text>
        {content.paragraphs.map((paragraph, index) => (
          <View style={styles.row} key={`${type}-${index}`}>
            <Text style={styles.value}>{paragraph}</Text>
          </View>
        ))}
        <View style={styles.footer}>
          <Text>
            {academy.name}, {academy.address}
          </Text>
          <Text>{ru.documents.generatedFromTemplate}</Text>
        </View>
      </Page>
    </Document>,
  );
  return storageAdapter().write(
    `internships/${internshipId}/${type.toLowerCase()}.pdf`,
    new Uint8Array(buffer),
  );
}

function validateTemplate(
  template: string,
  type: InternshipDocumentType,
): void {
  if (
    !template.includes("{{studentName}}") ||
    !template.includes("{{employerName}}")
  ) {
    throw new Error(`Шаблон ${type} не содержит обязательные плейсхолдеры`);
  }
}

function populateTemplate(
  template: string,
  data: InternshipDocumentData,
): { title: string; paragraphs: string[] } {
  const values: Readonly<Record<string, string>> = {
    academyName: academy.name,
    academyAddress: academy.address,
    studentName: data.studentName,
    employerName: data.employerName,
    positionTitle: data.positionTitle,
    dateFrom: formatDocumentDate(data.dateFrom),
    dateTo: formatDocumentDate(data.dateTo),
    universitySupervisorName:
      data.universitySupervisorName ?? ru.common.notAssigned.toLowerCase(),
    employerSupervisorName:
      data.employerSupervisorName ?? ru.common.notAssigned.toLowerCase(),
  };
  const populated = template.replace(
    /\{\{([A-Za-z]+)\}\}/g,
    (placeholder, key: string) => {
      const value = values[key];
      if (value === undefined) {
        throw new Error(
          `В шаблоне остался неизвестный плейсхолдер ${placeholder}`,
        );
      }
      return escapeHtml(value);
    },
  );
  const titleMatch = populated.match(/<h1>(.*?)<\/h1>/s);
  if (!titleMatch?.[1]) {
    throw new Error("HTML-шаблон документа не содержит заголовок h1");
  }
  const paragraphs = [...populated.matchAll(/<p>(.*?)<\/p>/gs)].map((match) =>
    htmlToText(match[1] ?? ""),
  );
  return { title: htmlToText(titleMatch[1]), paragraphs };
}

function formatDocumentDate(date: Date): string {
  return new Intl.DateTimeFormat("ru-RU", { timeZone: "Europe/Moscow" }).format(
    date,
  );
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function htmlToText(value: string): string {
  return value
    .replace(/<[^>]+>/g, "")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&#039;", "'")
    .replaceAll("&amp;", "&")
    .trim();
}
