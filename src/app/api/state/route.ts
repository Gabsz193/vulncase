import { NextResponse } from "next/server";
import { parseJsonBody } from "@/lib/api-validation";
import { backupImportSchema } from "@/lib/schemas";
import { getAllState, importBackup } from "@/lib/store";

export async function GET() {
  try {
    const data = await getAllState();
    return NextResponse.json(data);
  } catch (err) {
    console.error("GET /api/state error:", err);
    return NextResponse.json({ error: "Erro ao carregar dados" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const parsed = await parseJsonBody(req, backupImportSchema);
  if (!parsed.success) return parsed.response;

  try {
    const data = await importBackup(parsed.data);
    return NextResponse.json(data);
  } catch (err) {
    console.error("POST /api/state error:", err);
    return NextResponse.json({ error: "Erro ao importar backup" }, { status: 500 });
  }
}
