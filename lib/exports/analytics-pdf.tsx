import {
  Document,
  Page,
  StyleSheet,
  Text,
  View,
  renderToBuffer,
} from "@react-pdf/renderer";
import React from "react";
import { PDF_FONT_FAMILY, registerPdfFonts } from "@/lib/pdf/fonts";
import { PDF_COLORS } from "@/lib/pdf/theme";
import type { AnalyticsData } from "@/lib/repositories/analytics-repository";
import { ru } from "@/locales/ru";

const styles = StyleSheet.create({
  page: {
    padding: 42,
    fontFamily: PDF_FONT_FAMILY,
    fontSize: 10,
    color: PDF_COLORS.foreground,
  },
  title: { fontSize: 20, fontWeight: 700, marginBottom: 8 },
  subtitle: { color: PDF_COLORS.muted, marginBottom: 20 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  card: {
    width: "48%",
    padding: 12,
    borderWidth: 1,
    borderColor: PDF_COLORS.border,
    borderRadius: 4,
  },
  label: { color: PDF_COLORS.muted, marginBottom: 5 },
  value: { fontSize: 16, fontWeight: 700 },
  section: { marginTop: 22, marginBottom: 8, fontSize: 13, fontWeight: 700 },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: PDF_COLORS.borderSubtle,
    paddingVertical: 6,
  },
});

export async function analyticsPdf(data: AnalyticsData): Promise<Uint8Array> {
  registerPdfFonts();
  const employed =
    typeof data.kpis.employedPercent === "number"
      ? `${data.kpis.employedPercent.toFixed(1)}%`
      : data.kpis.employedPercent;
  const closing =
    typeof data.kpis.closingDays === "number"
      ? `${data.kpis.closingDays.toFixed(1)} дн.`
      : data.kpis.closingDays;
  const labor =
    typeof data.kpis.laborSavedPercent === "number"
      ? `${data.kpis.laborSavedPercent.toFixed(1)}%`
      : data.kpis.laborSavedPercent;
  const buffer = await renderToBuffer(
    <Document>
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>
          {ru.brand.product} {ru.brand.shortAcademy}
        </Text>
        <Text style={styles.subtitle}>
          {ru.analytics.report} · {data.filters.from} — {data.filters.to}
        </Text>
        <View style={styles.grid}>
          <Kpi label={ru.analytics.employed} value={employed} />
          <Kpi label={ru.analytics.closingTime} value={closing} />
          <Kpi label={ru.analytics.laborSaved} value={labor} />
          <Kpi
            label={ru.exports.completedProfiles}
            value={`${data.kpis.completedProfiles} / ${data.kpis.totalStudents}`}
          />
        </View>
        <Text style={styles.section}>
          {ru.analytics.overdueSla}: {data.kpis.overdueSla}
        </Text>
        <Text style={styles.section}>{ru.analytics.funnel}</Text>
        {data.funnel.map((item) => (
          <View style={styles.row} key={item.label}>
            <Text>{item.label}</Text>
            <Text>
              {item.value} · {item.conversion.toFixed(1)}%
            </Text>
          </View>
        ))}
        <Text style={styles.section}>{ru.analytics.partners}</Text>
        {data.partners.map((item) => (
          <View style={styles.row} key={item.employer}>
            <Text>{item.employer}</Text>
            <Text>
              {item.vacancies} / {item.applications} / {item.internships}
            </Text>
          </View>
        ))}
      </Page>
    </Document>,
  );
  return new Uint8Array(buffer);
}
function Kpi({
  label,
  value,
}: {
  label: string;
  value: string;
}): React.ReactElement {
  return (
    <View style={styles.card}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}
