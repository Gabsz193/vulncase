import { NextResponse } from "next/server";
import { createFinding, getAllState } from "@/lib/store";

export async function GET() {
  const data = await getAllState();
  return NextResponse.json(data.findings);
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (!body?.title || !body?.projectId || !body?.description || !body?.remediation) {
      return NextResponse.json(
        { error: "Título, projeto, descrição e recomendação são obrigatórios" },
        { status: 400 }
      );
    }
    const created = await createFinding({
      projectId: String(body.projectId),
      title: String(body.title).trim(),
      severity: String(body.severity || "Alta"),
      status: String(body.status || "Aberto"),
      assignee: String(body.assignee || "").trim(),
      discipline: String(body.discipline || "Segurança de Aplicações Web e Móveis"),
      owasp: String(body.owasp || ""),
      cwe: String(body.cwe || ""),
      cve: String(body.cve || "").trim(),
      endpoint: String(body.endpoint || "").trim(),
      description: String(body.description).trim(),
      impact: String(body.impact || "").trim(),
      evidence: String(body.evidence || "").trim(),
      evidenceImage: String(body.evidenceImage || ""),
      remediation: String(body.remediation).trim(),
    });
    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    console.error("POST /api/findings error:", err);
    return NextResponse.json({ error: "Erro ao criar achado" }, { status: 500 });
  }
}
