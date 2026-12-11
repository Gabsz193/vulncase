import { NextResponse } from "next/server";
import { parseJsonBody } from "@/lib/api-validation";
import { findingCreateSchema } from "@/lib/schemas";
import { createFinding, getAllState } from "@/lib/store";

export async function GET() {
  try {
    const data = await getAllState();
    return NextResponse.json(data.findings);
  } catch (err) {
    console.error("GET /api/findings error:", err);
    return NextResponse.json({ error: "Erro ao listar achados" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const parsed = await parseJsonBody(req, findingCreateSchema);
  if (!parsed.success) return parsed.response;

  try {
    const created = await createFinding(parsed.data);
    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    console.error("POST /api/findings error:", err);
    return NextResponse.json({ error: "Erro ao criar achado" }, { status: 500 });
  }
}
