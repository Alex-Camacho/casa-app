import { Check, ChevronDown, Plus, Share2, X } from "lucide-react";
import { useMemo, useState } from "react";
import { OTROS, SECCIONES, cuantoComprar, enLista, nuevoId, type Estado, type SeccionLista } from "../../shared/dominio";
import { hacer } from "../sync";
import { Contador, Hoja, Prioridad, formato } from "./comunes";

interface Linea {
  id: string;
  nombre: string;
  comprado: boolean;
  opcional: boolean;
  detalle?: string;
  producto?: { cantidad: number; aComprar: number; unidad: string; quitable: boolean };
  extra?: boolean;
}

interface Grupo {
  s: (typeof SECCIONES)[number] | typeof OTROS;
  lineas: Linea[];
}

// Recuerda si «Opcional» estaba abierto al volver de otra pestaña.
let opcionalAbierto = false;

/** Reparte las líneas por secciones de la tienda, con lo ya comprado al final de cada una. */
function agrupar(lineas: (Linea & { seccion: SeccionLista })[]): Grupo[] {
  return [...SECCIONES, OTROS]
    .map((s) => ({
      s,
      lineas: lineas
        .filter((l) => l.seccion === s.id)
        .sort((a, b) => Number(a.comprado) - Number(b.comprado) || a.nombre.localeCompare(b.nombre, "es")),
    }))
    .filter((g) => g.lineas.length > 0);
}

function enTexto(grupos: Grupo[]) {
  return grupos
    .map(({ s, lineas }) => ({ s, lineas: lineas.filter((l) => !l.comprado) }))
    .filter((g) => g.lineas.length > 0)
    .map(
      ({ s, lineas }) =>
        `\n${s.icono} ${s.nombre}\n` + lineas.map((l) => `• ${l.nombre}${l.producto ? ` (${formato(l.producto.aComprar)} ${l.producto.unidad})` : ""}`).join("\n"),
    )
    .join("\n");
}

export function Compra({ estado }: { estado: Estado }) {
  const [texto, setTexto] = useState("");
  const [sec, setSec] = useState<SeccionLista>("otros");
  const [opcional, setOpcional] = useState(false);
  const [abierto, setAbierto] = useState(opcionalAbierto);
  const [cambiando, setCambiando] = useState<string | null>(null);
  const [confirmar, setConfirmar] = useState(false);
  const [copiado, setCopiado] = useState(false);

  const { lineas, necesario, opcionales } = useMemo(() => {
    const lineas: (Linea & { seccion: SeccionLista })[] = [
      ...estado.productos.filter(enLista).map((p) => ({
        id: p.id,
        nombre: p.nombre,
        seccion: p.seccion,
        comprado: p.comprado,
        opcional: !!p.opcional,
        detalle: p.cantidad === 0 ? "No queda" : `Quedan ${formato(p.cantidad)}`,
        producto: { cantidad: p.cantidad, aComprar: cuantoComprar(p), unidad: p.unidad, quitable: p.cantidad > p.minimo },
      })),
      ...estado.extras.map((e) => ({
        id: e.id,
        nombre: e.texto,
        seccion: e.seccion,
        comprado: e.comprado,
        opcional: !!e.opcional,
        extra: true,
        detalle: e.por ? `Lo apuntó ${e.por}` : undefined,
      })),
    ];
    return { lineas, necesario: agrupar(lineas.filter((l) => !l.opcional)), opcionales: agrupar(lineas.filter((l) => l.opcional)) };
  }, [estado]);

  const total = lineas.length;
  const enCarro = lineas.filter((l) => l.comprado).length;
  const numOpcional = lineas.filter((l) => l.opcional).length;
  const opcionalEnCarro = lineas.filter((l) => l.opcional && l.comprado).length;
  const numNecesario = total - numOpcional;
  const linea = lineas.find((l) => l.id === cambiando);

  const abrir = (v: boolean) => {
    opcionalAbierto = v;
    setAbierto(v);
  };

  const anadir = (e: React.FormEvent) => {
    e.preventDefault();
    const t = texto.trim();
    if (!t) return;
    hacer({ tipo: "extra", extra: { id: nuevoId(), texto: t, seccion: sec, comprado: false, opcional } });
    if (opcional) abrir(true); // que se vea dónde ha ido
    setTexto("");
    setOpcional(false);
  };

  const compartir = async () => {
    const basica = enTexto(necesario);
    const aparte = enTexto(opcionales);
    const txt = ["🛒 Lista de la compra", basica, aparte && `\n✨ OPCIONAL\n${aparte}`].filter(Boolean).join("\n");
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
          <>
            <select value={sec} onChange={(e) => setSec(e.target.value as SeccionLista)} aria-label="Sección" className="mt-2 w-full rounded-2xl border border-borde bg-white px-3 py-2 text-suave">
              {[...SECCIONES, OTROS].map((s) => (
                <option key={s.id} value={s.id}>
                  {s.icono} {s.nombre}
                </option>
              ))}
            </select>
            <div className="mt-2">
              <Prioridad opcional={opcional} onCambio={setOpcional} />
            </div>
          </>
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
              <b className="text-tinta">{numNecesario}</b> {numNecesario === 1 ? "necesaria" : "necesarias"}
              {enCarro > opcionalEnCarro && <> · <b className="text-salvia">{enCarro - opcionalEnCarro}</b> en el carro</>}
            </p>
            <button type="button" onClick={compartir} className="flex items-center gap-1.5 rounded-full px-3 py-2 font-bold text-terracota">
              <Share2 className="size-4" /> {copiado ? "¡Copiada!" : "Compartir"}
            </button>
          </div>

          {numNecesario > 0 ? (
            <Secciones grupos={necesario} onCambiar={setCambiando} />
          ) : (
            <p className="mt-2 rounded-3xl border border-dashed border-borde p-5 text-center text-suave">No falta nada de lo necesario.</p>
          )}

          {numOpcional > 0 ? (
            <div className="mt-6">
              <button
                type="button"
                onClick={() => abrir(!abierto)}
                aria-expanded={abierto}
                className="flex w-full items-center gap-3 rounded-3xl bg-miel-claro px-4 py-4 text-left"
              >
                <span className="flex-1">
                  <span className="block text-lg leading-tight font-extrabold">Opcional</span>
                  <span className="text-sm text-suave">
                    {numOpcional} {numOpcional === 1 ? "cosa" : "cosas"} de vez en cuando
                    {opcionalEnCarro > 0 && <span className="font-bold text-salvia"> · {opcionalEnCarro} en el carro</span>}
                  </span>
                </span>
                <ChevronDown className={`size-5 text-suave transition-transform ${abierto ? "rotate-180" : ""}`} />
              </button>
              {abierto && <Secciones grupos={opcionales} onCambiar={setCambiando} />}
            </div>
          ) : (
            <p className="mt-4 px-2 text-center text-sm text-suave">¿Algo es solo de vez en cuando? Toca su nombre y pásalo a «Opcional».</p>
          )}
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

      {linea && (
        <Hoja titulo={linea.nombre} onCerrar={() => setCambiando(null)}>
          <Prioridad
            opcional={linea.opcional}
            onCambio={(valor) => {
              if (valor !== linea.opcional) hacer({ tipo: "opcional", id: linea.id, valor });
              setCambiando(null);
            }}
          />
          <p className="mt-3 text-suave">
            Lo opcional sale aparte, al final de la lista.{linea.producto && " Se recuerda para las próximas compras."}
          </p>
        </Hoja>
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

function Secciones({ grupos, onCambiar }: { grupos: Grupo[]; onCambiar: (id: string) => void }) {
  return (
    <div className="mt-2 space-y-3">
      {grupos.map(({ s, lineas }) => (
        <section key={s.id} className="overflow-hidden rounded-3xl border border-borde bg-papel">
          <h3 className="flex items-center gap-2 px-4 pt-3 pb-1 text-sm font-extrabold tracking-wide text-suave uppercase">
            <span aria-hidden>{s.icono}</span> {s.nombre}
          </h3>
          <ul className="divide-y divide-borde">
            {lineas.map((l) => (
              <Fila key={l.id} l={l} onCambiar={() => onCambiar(l.id)} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function Fila({ l, onCambiar }: { l: Linea; onCambiar: () => void }) {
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
        <button type="button" onClick={onCambiar} className={`block w-full truncate text-left text-[17px] font-bold ${l.comprado ? "line-through" : ""}`}>
          {l.nombre}
        </button>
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

