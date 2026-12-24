import { extractText, getDocumentProxy } from "unpdf";

export async function resumeFromUpload(file: File): Promise<string> {
  const name = file.name.toLowerCase();
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes.byteLength === 0) throw new Error("Arquivo vazio");
  if (bytes.byteLength > 2_000_000) throw new Error("O arquivo precisa ter até 2 MB");

  if (name.endsWith(".txt") || name.endsWith(".md") || file.type.startsWith("text/")) {
    return new TextDecoder("utf-8").decode(bytes).trim();
  }

  if (name.endsWith(".pdf") || file.type === "application/pdf") {
    const pdf = await getDocumentProxy(bytes);
    const extracted = await extractText(pdf, { mergePages: true });
    const text = Array.isArray(extracted.text) ? extracted.text.join("\n") : extracted.text;
    const cleaned = text.replace(/\s+\n/g, "\n").trim();
    if (!cleaned) throw new Error("Não foi possível ler o texto deste PDF");
    return cleaned;
  }

  throw new Error("Envie um currículo em PDF, TXT ou MD");
}
