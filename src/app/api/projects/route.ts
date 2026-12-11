import { NextResponse } from "next/server";
import { parseJsonBody } from "@/lib/api-validation";
import { projectCreateSchema } from "@/lib/schemas";
import { createProject, getAllState } from "@/lib/store";

export async function GET() {
  try {
    const data = await getAllState();
    return NextResponse.json(data.projects);
  } catch (err) {
    console.error("GET /api/projects error:", err);
    return NextResponse.json({ error: "Erro ao listar projetos" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const parsed = await parseJsonBody(req, projectCreateSchema);
  if (!parsed.success) return parsed.response;

  try {
    const created = await createProject(parsed.data);
    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    console.error("POST /api/projects error:", err);
    return NextResponse.json({ error: "Erro ao criar projeto" }, { status: 500 });
  }
}
