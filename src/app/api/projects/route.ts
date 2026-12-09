import { NextResponse } from "next/server";
import { createProject, getAllState } from "@/lib/store";

export async function GET() {
  const data = await getAllState();
  return NextResponse.json(data.projects);
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (!body?.name || !body?.target) {
      return NextResponse.json({ error: "Nome e alvo são obrigatórios" }, { status: 400 });
    }
    const created = await createProject({
      name: String(body.name).trim(),
      type: String(body.type || "Aplicação Web"),
      target: String(body.target).trim(),
      environment: String(body.environment || "Homologação"),
      criticality: String(body.criticality || "Alta"),
      owner: String(body.owner || "").trim(),
      description: String(body.description || "").trim(),
    });
    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    console.error("POST /api/projects error:", err);
    return NextResponse.json({ error: "Erro ao criar projeto" }, { status: 500 });
  }
}
