import { NextResponse } from "next/server";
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
  try {
    const body = await req.json();
    if (!Array.isArray(body?.projects) || !Array.isArray(body?.findings)) {
      return NextResponse.json({ error: "Formato de backup inválido" }, { status: 400 });
    }
    const data = await importBackup(body);
    return NextResponse.json(data);
  } catch (err) {
    console.error("POST /api/state error:", err);
    return NextResponse.json({ error: "Erro ao importar backup" }, { status: 500 });
  }
}
