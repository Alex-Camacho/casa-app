import { Check, Plus, Share2, X } from "lucide-react";
import { useMemo, useState } from "react";
import { OTROS, SECCIONES, cuantoComprar, enLista, nuevoId, seccion, type Estado, type SeccionLista } from "../../shared/dominio";
import { hacer } from "../sync";
import { Contador, Hoja, formato } from "./comunes";

interface Linea {
  id: string;
  nombre: string;
  comprado: boolean;
  detalle?: string;
  producto?: { cantidad: number; aComprar: number; unidad: string; quitable: boolean };
  extra?: boolean;
}

export function Compra({ estado }: { estado: Estado }) {
  const [texto, setTexto] = useState("");
  const [sec, setSec] = useState<SeccionLista>("otros");
  const [confirmar, setConfirmar] = useState(false);
  const [copiado, setCopiado] = useState(false);

  const grupos = useMemo(() => {
    const m = new Map<SeccionLista, Linea[]>();
    const meter = (s: SeccionLista, l: Linea) => m.set(s, [...(m.get(s) ?? []), l]);
    for (const p of estado.productos) {
      if (!enLista(p)) continue;
      meter(p.seccion, {
        id: p.id,
        nombre: p.nombre,
        comprado: p.comprado,
        detalle: p.cantidad === 0 ? "No queda" : `Quedan ${formato(p.cantidad)}`,
        producto: { cantidad: p.cantidad, aComprar: cuantoComprar(p), unidad: p.unidad, quitable: p.cantidad > p.minimo },
      });
    }
    for (const e of estado.extras) meter(e.seccion, { id: e.id, nombre: e.texto, comprado: e.comprado, extra: true, detalle: e.por ? `Lo apuntó ${e.por}` : undefined });
    for (const l of m.values()) l.sort((a, b) => Number(a.comprado) - Number(b.comprado) || a.nombre.localeCompare(b.nombre, "es"));
    return [...SECCIONES, OTROS].filter((s) => m.has(s.id)).map((s) => ({ s, lineas: m.get(s.id)! }));
  }, [estado]);

  const total = grupos.reduce((n, g) => n + g.lineas.length, 0);
  const enCarro = grupos.reduce((n, g) => n + g.lineas.filter((l) => l.comprado).length, 0);

  const anadir = (e: React.FormEvent) => {
    e.preventDefault();
    const t = texto.trim();
    if (!t) return;
    hacer({ tipo: "extra", extra: { id: nuevoId(), texto: t, seccion: sec, comprado: false } });
    setTexto("");
  };

  const compartir = async () => {
    const txt =
      "🛒 Lista de la compra\n" +
      grupos
        .map(
          ({ s, lineas }) =>
            `\n${s.icono} ${s.nombre}\n` +
            lineas
              .filter((l) => !l.comprado)
              .map((l) => `• ${l.nombre}${l.producto ? ` (${formato(l.producto.aComprar)} ${l.producto.unidad})` : ""}`)
              .join("\n"),
        )
        .join("\n");
    try {
      if (navigator.share) await navigator.share({ text: txt });
      else {
        await navigator.clipboard.writeText(txt);
        setCopiado(true);
        setTimeout(() => setCopiado(false), 2000);
      }
    } catch {
      /* cancelado */
    }
  };

  return (
    <div>
      <form onSubmit={anadir} className="rounded-3xl border border-borde bg-papel p-3">
        <div className="flex gap-2">
          <input
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Añadir algo suelto…"
            aria-label="Añadir algo suelto a la lista"
            className="min-w-0 flex-1 rounded-2xl border border-borde bg-white px-4 py-3 outline-none focus:border-terracota"
          />
          <button type="submit" aria-label="Añadir" className="grid size-12 shrink-0 place-items-center rounded-2xl bg-terracota text-white disabled:opacity-50" disabled={!texto.trim()}>
            <Plus className="size-6" />
          </button>
        </div>
        {texto.trim() && (
          <select value={sec} onChange={(e) => setSec(e.target.value as SeccionLista)} aria-label="Sección" className="mt-2 w-full rounded-2xl border border-borde bg-white px-3 py-2 text-suave">
            {[...SECCIONES, OTROS].map((s) => (
              <option key={s.id} value={s.id}>
                {s.icono} {s.nombre}
              </option>
            ))}
          </select>
        )}
      </form>

      {total === 0 ? (
        <div className="mt-10 text-center text-suave">
          <p className="text-5xl">🧺</p>
          <p className="mt-3 text-lg font-bold text-tinta">¡No falta nada!</p>
          <p className="mt-1">Marca «No queda» en la despensa o añade algo arriba.</p>
        </div>
      ) : (
        <>
          <div className="mt-4 flex items-center justify-between px-1">
            <p className="text-suave">
              <b className="text-tinta">{total}</b> {total === 1 ? "cosa" : "cosas"}
              {enCarro > 0 && <> · <b className="text-salvia">{enCarro}</b> en el carro</>}
            </p>
            <button type="button" onClick={compartir} className="flex items-center gap-1.5 rounded-full px-3 py-2 font-bold text-terracota">
              <Share2 className="size-4" /> {copiado ? "¡Copiada!" : "Compartir"}
            </button>
          </div>

          <div className="mt-2 space-y-3">
            {grupos.map(({ s, lineas }) => (
              <section key={s.id} className="overflow-hidden rounded-3xl border border-borde bg-papel">
                <h3 className="flex items-center gap-2 px-4 pt-3 pb-1 text-sm font-extrabold tracking-wide text-suave uppercase">
                  <span aria-hidden>{s.icono}</span> {seccion(s.id).nombre}
                </h3>
                <ul className="divide-y divide-borde">
                  {lineas.map((l) => (
                    <Fila key={l.id} l={l} />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </>
      )}

      {enCarro > 0 && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[calc(76px+env(safe-area-inset-bottom))] z-30 flex justify-center px-4">
          <button
            type="button"
            onClick={() => setConfirmar(true)}
            className="pointer-events-auto w-full max-w-xl rounded-2xl bg-salvia py-4 text-lg font-extrabold text-white shadow-lg active:scale-[.98]"
          >
            Terminar compra · {enCarro} a casa
          </button>
        </div>
      )}

      {confirmar && (
        <Hoja titulo="¿Terminar la compra?" onCerrar={() => setConfirmar(false)}>
          <p className="text-suave">
            Lo que habéis marcado ({enCarro}) se suma a la despensa y sale de la lista. Lo que no esté marcado se queda en la lista para la próxima vez.
          </p>
          <button
            type="button"
            onClick={() => {
              hacer({ tipo: "terminarCompra" });
              setConfirmar(false);
            }}
            className="mt-5 w-full rounded-2xl bg-salvia py-4 text-lg font-extrabold text-white"
          >
            Sí, guardar en la despensa
          </button>
          <button type="button" onClick={() => setConfirmar(false)} className="mt-2 w-full py-3 font-bold text-suave">
            Todavía no
          </button>
        </Hoja>
      )}
      {enCarro > 0 && <div className="h-20" />}
    </div>
  );
}

function Fila({ l }: { l: Linea }) {
  return (
    <li className={`flex items-center gap-3 py-3 pr-3 pl-3 ${l.comprado ? "opacity-60" : ""}`}>
      <button
        type="button"
        onClick={() => hacer({ tipo: "comprado", id: l.id, valor: !l.comprado })}
        aria-pressed={l.comprado}
        aria-label={l.comprado ? `Quitar ${l.nombre} del carro` : `Marcar ${l.nombre} como comprado`}
        className={`grid size-11 shrink-0 place-items-center rounded-full border-2 transition ${l.comprado ? "border-salvia bg-salvia text-white" : "border-borde bg-white text-transparent"}`}
      >
        <Check className="size-6" strokeWidth={3} />
      </button>
      <div className="min-w-0 flex-1">
        <p className={`truncate text-[17px] font-bold ${l.comprado ? "line-through" : ""}`}>{l.nombre}</p>
        {l.detalle && <p className={`text-sm ${l.detalle === "No queda" ? "text-terracota" : "text-suave"}`}>{l.detalle}{l.producto && ` · ${l.producto.unidad}`}</p>}
      </div>
      {l.producto && !l.comprado && (
        <Contador etiqueta={`a comprar de ${l.nombre}`} min={1} valor={l.producto.aComprar} onCambio={(d) => hacer({ tipo: "aComprar", id: l.id, valor: l.producto!.aComprar + d })} />
      )}
      {l.producto && l.comprado && <span className="px-2 font-extrabold text-salvia">+{formato(l.producto.aComprar)}</span>}
      {(l.extra || l.producto?.quitable) && !l.comprado && (
        <button
          type="button"
          onClick={() => hacer(l.extra ? { tipo: "borrarExtra", id: l.id } : { tipo: "apuntar", id: l.id, valor: false })}
          aria-label={`Quitar ${l.nombre} de la lista`}
          className="grid size-9 shrink-0 place-items-center rounded-full text-suave"
        >
          <X className="size-5" />
        </button>
      )}
    </li>
  );
}

