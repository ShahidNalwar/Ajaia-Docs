import { z } from "zod";

export class ImportError extends Error {}

export const MAX_IMPORT_BYTES = 2 * 1024 * 1024;
export const IMPORT_ACCEPT = ".txt,.md,.docx";
export const importFileSchema = z.object({
  name: z.string().min(1).max(255),
  size: z.number().int().positive("This file is empty.").max(MAX_IMPORT_BYTES, "Choose a file smaller than 2 MB."),
  type: z.string(),
}).superRefine((file, ctx) => {
  const extension = file.name.toLowerCase().split(".").pop();
  const types: Record<string, string[]> = {
    txt: ["", "text/plain", "application/octet-stream"],
    md: ["", "text/plain", "text/markdown", "text/x-markdown", "application/octet-stream"],
    docx: ["", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "application/zip", "application/octet-stream"],
  };
  if (!extension || !types[extension]) ctx.addIssue({ code: "custom", message: "Supported files: .txt, .md, and .docx." });
  else if (!types[extension].includes(file.type.toLowerCase())) ctx.addIssue({ code: "custom", message: "The file type doesn't match its extension. Choose a .txt, .md, or .docx file." });
});

export function titleFromFilename(name: string) {
  return name.replace(/\.(txt|md|docx)$/i, "").trim().slice(0, 200) || "Imported document";
}
