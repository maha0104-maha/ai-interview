import fs from "fs";
import path from "path";
import { createRequire } from "module";
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";

const require = createRequire(import.meta.url);
const standardFontDataUrl =
  path.join(path.dirname(require.resolve("pdfjs-dist/package.json")), "standard_fonts") + path.sep;

// Reads a PDF from disk and returns all its text as one clean string.
export const extractPdfText = async (filepath) => {
  const fileBuffer = await fs.promises.readFile(filepath);
  const pdf = await pdfjsLib.getDocument({
    data: new Uint8Array(fileBuffer),
    standardFontDataUrl,
  }).promise;

  let text = "";
  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    text += content.items.map((item) => item.str).join(" ") + "\n";
  }
  return text.replace(/\s+/g, " ").trim();
};
