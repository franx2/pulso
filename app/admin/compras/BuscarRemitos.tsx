"use client";

import { useState } from "react";
import { Mail } from "lucide-react";
import { Button } from "@/components/ui";

type Resultado = { revisados: number; guardados: number; duplicados: number; ilegibles: number; sinLocal: number; correo?: { omitidosPorTope?: number } };

/**
 * Lo mismo que el cron de cada dos horas, a pedido: baja los mails nuevos de
 * la casilla de remitos y carga los PDF. Sirve cuando el proveedor acaba de
 * mandar uno y no se quiere esperar.
 */
export default function BuscarRemitos({ onListo }: { onListo: () => void }) {
  const [buscando, setBuscando] = useState(false);
  const [mensaje, setMensaje] = useState<{ texto: string; error: boolean } | null>(null);

  async function buscar() {
    setBuscando(true);
    setMensaje(null);
    try {
      const res = await fetch("/api/compras/remitos", { method: "POST" });
      const d: Resultado & { error?: string } = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error ?? "No se pudo buscar en el correo");
      const partes = [
        d.guardados ? `${d.guardados} remito${d.guardados === 1 ? "" : "s"} nuevo${d.guardados === 1 ? "" : "s"}` : "Ningún remito nuevo",
        d.duplicados ? `${d.duplicados} ya estaban` : "",
        d.ilegibles ? `${d.ilegibles} no se pudieron leer` : "",
        d.sinLocal ? `${d.sinLocal} sin local asignado` : "",
        d.correo?.omitidosPorTope ? `quedan ${d.correo.omitidosPorTope} mails: volvé a tocar el botón` : "",
      ].filter(Boolean);
      setMensaje({ texto: partes.join(" · "), error: false });
      if (d.guardados) onListo();
    } catch (e) {
      setMensaje({ texto: e instanceof Error ? e.message : "No se pudo buscar en el correo", error: true });
    } finally {
      setBuscando(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <Button variant="ghost" onClick={buscar} disabled={buscando}>
        <Mail size={16} aria-hidden />
        {buscando ? "Buscando en el correo…" : "Buscar remitos en el correo"}
      </Button>
      {mensaje && (
        <p role="status" className={`max-w-xs text-right text-xs ${mensaje.error ? "text-rose-700" : "text-slate-600"}`}>
          {mensaje.texto}
        </p>
      )}
    </div>
  );
}
