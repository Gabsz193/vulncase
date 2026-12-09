import { NextResponse } from "next/server";
import { deleteFinding, updateFinding } from "@/lib/store";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const updated = await updateFinding(id, body);
    if (!updated) {
      return NextResponse.json({ error: "Achado não encontrado" }, { status: 404 });
    }
    return NextResponse.json(updated);
  } catch (err) {
    console.error("PATCH /api/findings/[id] error:", err);
    return NextResponse.json({ error: "Erro ao atualizar achado" }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    await deleteFinding(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/findings/[id] error:", err);
    return NextResponse.json({ error: "Erro ao excluir achado" }, { status: 500 });
  }
}
