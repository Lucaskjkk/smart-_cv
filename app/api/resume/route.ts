import { NextResponse } from "next/server";
import { resumeFromUpload } from "@/lib/pdf";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Envie um arquivo de currículo" }, { status: 400 });
  }

  try {
    const text = await resumeFromUpload(file);
    return NextResponse.json({ text: text.slice(0, 20000) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Não foi possível ler o arquivo";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
