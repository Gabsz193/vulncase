import { NextResponse } from "next/server";
import { parseJsonBody, parseRouteParams } from "@/lib/api-validation";
import { findingUpdateSchema, idParamSchema } from "@/lib/schemas";
import { deleteFinding, updateFinding } from "@/lib/store";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const params = await parseRouteParams(context.params, idParamSchema);
  if (!params.success) return params.response;

  const parsed = await parseJsonBody(req, findingUpdateSchema);
  if (!parsed.success) return parsed.response;

  try {
    const updated = await updateFinding(params.data.id, parsed.data);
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
  context: { params: Promise<{ id: string }> },
) {
  const params = await parseRouteParams(context.params, idParamSchema);
  if (!params.success) return params.response;

  try {
    const deleted = await deleteFinding(params.data.id);
    if (!deleted) {
      return NextResponse.json({ error: "Achado não encontrado" }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/findings/[id] error:", err);
    return NextResponse.json({ error: "Erro ao excluir achado" }, { status: 500 });
  }
}
