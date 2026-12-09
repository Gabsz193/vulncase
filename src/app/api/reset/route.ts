import { NextResponse } from "next/server";
import { resetToSeedData } from "@/lib/store";

export async function POST() {
  try {
    const data = await resetToSeedData();
    return NextResponse.json(data);
  } catch (err) {
    console.error("POST /api/reset error:", err);
    return NextResponse.json({ error: "Erro ao restaurar dados de demonstração" }, { status: 500 });
  }
}
