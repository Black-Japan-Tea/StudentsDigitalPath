import * as XLSX from "xlsx";
import { ru } from "@/locales/ru";

export function createXlsxBuffer(
  sheetName: string,
  rows: readonly Record<string, string | number>[],
): Uint8Array {
  const worksheet = XLSX.utils.json_to_sheet([...rows]);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName.slice(0, 31));
  const output: unknown = XLSX.write(workbook, {
    type: "buffer",
    bookType: "xlsx",
  });
  if (!(output instanceof Uint8Array)) throw new Error(ru.exports.xlsxError);
  return output;
}
