import { NextResponse } from "next/server";
import { parseJsonBody, parseRouteParams } from "@/lib/api-validation";
import { idParamSchema, projectUpdateSchema } from "@/lib/schemas";
import { deleteProject, updateProject } from "@/lib/store";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const params = await parseRouteParams(context.params, idParamSchema);
  if (!params.success) return params.response;

  const parsed = await parseJsonBody(req, projectUpdateSchema);
  if (!parsed.success) return parsed.response;

  try {
    const updated = await updateProject(params.data.id, parsed.data);
    if (!updated) {
      return NextResponse.json({ error: "Projeto não encontrado" }, { status: 404 });
    }
    return NextResponse.json(updated);
  } catch (err) {
    console.error("PATCH /api/projects/[id] error:", err);
    return NextResponse.json({ error: "Erro ao atualizar projeto" }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const params = await parseRouteParams(context.params, idParamSchema);
  if (!params.success) return params.response;

  try {
    const deleted = await deleteProject(params.data.id);
    if (!deleted) {
      return NextResponse.json({ error: "Projeto não encontrado" }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/projects/[id] error:", err);
    return NextResponse.json({ error: "Erro ao excluir projeto" }, { status: 500 });
  }
}
