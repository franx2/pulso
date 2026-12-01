import { NextResponse } from "next/server";
import { buscarRemitos } from "@/lib/compras/buscarRemitos";

/** Bajar mails y leer PDF es I/O; 25 remitos entran holgados. */
export const maxDuration = 300;

/**
 * Busca remitos nuevos en la casilla y los carga.
 *
 *   curl -H "Authorization: Bearer $CRON_SECRET" https://…/api/cron/remitos
 *
 * Conviene correrlo cada una o dos horas: los remitos no son urgentes, y
 * llegan de a uno o dos por día. Desde la app, el botón de Compras hace lo
 * mismo (/api/compras/remitos).
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ error: "Cron no configurado" }, { status: 404 });
  if (request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  const params = new URL(request.url).searchParams;
  const { status, cuerpo } = await buscarRemitos({ reprocesar: params.get("reprocesar") === "1", dias: Number(params.get("dias")) || 0 });
  return NextResponse.json(cuerpo, { status });
}
