import path from "node:path";
import { Font } from "@react-pdf/renderer";

export const PDF_FONT_FAMILY = "DejaVu Sans";

let fontsRegistered = false;

export function registerPdfFonts(): void {
  if (fontsRegistered) {
    return;
  }

  const fontsDirectory = path.join(
    process.cwd(),
    "node_modules",
    "dejavu-fonts-ttf",
    "ttf",
  );
  Font.register({
    family: PDF_FONT_FAMILY,
    fonts: [
      {
        src: path.join(fontsDirectory, "DejaVuSans.ttf"),
        fontWeight: 400,
      },
      {
        src: path.join(fontsDirectory, "DejaVuSans-Bold.ttf"),
        fontWeight: 700,
      },
    ],
  });
  fontsRegistered = true;
}
