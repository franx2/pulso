import { advertencias, configDesdeEntorno, traerRemitosSinLeer } from "@/lib/compras/correo";
import { ingerirRemito } from "@/lib/compras/ingesta";

/**
 * Busca remitos nuevos en la casilla y los carga. Lo usan el cron (cada dos
 * horas) y el botón de Compras, así que el resultado es el mismo por los dos
 * caminos.
 *
 * `reprocesar` vuelve a mirar mails ya etiquetados (cuando el lector mejora y
 * hay que releer lo viejo; no duplica: la carga descarta los ya cargados por
 * número). `dias` amplía la ventana hacia atrás; el tope por corrida sigue y
 * `omitidosPorTope` dice si quedan.
 */
export async function buscarRemitos({ reprocesar = false, dias = 0 }: { reprocesar?: boolean; dias?: number } = {}) {
  const config = configDesdeEntorno();
  if (!config) {
    return {
      status: 503,
      cuerpo: { error: "Falta configurar la casilla: REMITOS_IMAP_HOST, REMITOS_IMAP_USER y REMITOS_IMAP_PASSWORD" },
    };
  }
  const diasAtras = Math.min(Math.max(dias || 0, 0), 400);

  let adjuntos, diagnostico;
  try {
    ({ adjuntos, diagnostico } = await traerRemitosSinLeer(config, { reprocesar, diasAtras: diasAtras > 0 ? diasAtras : undefined }));
  } catch (error) {
    // Que falle el correo no es lo mismo que no haber remitos: se distingue,
    // o un problema de credenciales pasaría meses sin que nadie lo note.
    return { status: 502, cuerpo: { error: `No pude leer la casilla: ${error instanceof Error ? error.message : "error"}` } };
  }

  const resultados = [];
  for (const adjunto of adjuntos) {
    try {
      resultados.push({ archivo: adjunto.nombre, ...(await ingerirRemito(adjunto.contenido, { origen: adjunto.origen })) });
    } catch (error) {
      // Un PDF roto no puede dejar sin cargar a los que vienen atrás.
      resultados.push({
        archivo: adjunto.nombre,
        numero: "?",
        estado: "ilegible" as const,
        local: null,
        fecha: null,
        total: null,
        tipo: null,
        problemas: [error instanceof Error ? error.message : "error"],
      });
    }
  }

  return {
    status: 200,
    cuerpo: {
      carpeta: config.carpeta,
      reprocesar,
      diasAtras: diasAtras > 0 ? diasAtras : 45,
      correo: diagnostico,
      remitente: config.remitente ?? "(sin filtro)",
      advertencias: advertencias(config),
      revisados: adjuntos.length,
      guardados: resultados.filter((r) => r.estado === "guardado").length,
      duplicados: resultados.filter((r) => r.estado === "duplicado").length,
      ilegibles: resultados.filter((r) => r.estado === "ilegible").length,
      // Los estados de cuenta que vienen en el mismo mail: no son un problema.
      noSonRemitos: resultados.filter((r) => r.estado === "no_es_remito").length,
      sinLocal: resultados.filter((r) => r.estado === "guardado" && !r.local).length,
      resultados,
    },
  };
}
