import { NextResponse } from "next/server";
import { buscarRemitos } from "@/lib/compras/buscarRemitos";
import { requireAdminApi } from "@/lib/session";

export const maxDuration = 300;

/** El botón "Buscar remitos en el correo" de Compras: lo mismo que el cron, a pedido del admin. */
export async function POST() {
  if (!(await requireAdminApi())) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const { status, cuerpo } = await buscarRemitos();
  return NextResponse.json(cuerpo, { status });
}
