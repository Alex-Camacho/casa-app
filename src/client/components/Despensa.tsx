import { ChevronDown, Plus, Search, ShoppingCart, X } from "lucide-react";
import { useMemo, useState } from "react";
import { SECCIONES, enLista, type Estado, type Producto, type SeccionId } from "../../shared/dominio";
import { hacer } from "../sync";
import { Contador, formato } from "./comunes";
import { EditarProducto } from "./EditarProducto";

// Recuerda qué secciones estaban abiertas al volver de la lista de la compra.
let abiertasGuardadas = new Set<SeccionId>();

const normal = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function Despensa({ estado }: { estado: Estado }) {
  const [busca, setBusca] = useState("");
  const [abiertas, setAbiertas] = useState<Set<SeccionId>>(abiertasGuardadas);
  const [editando, setEditando] = useState<Producto | null>(null);
  const [nuevoEn, setNuevoEn] = useState<SeccionId | null>(null);

  const porSeccion = useMemo(() => {
    const q = normal(busca.trim());
    const m = new Map<SeccionId, Producto[]>();
    for (const p of estado.productos) {
      if (q && !normal(p.nombre).includes(q)) continue;
      m.set(p.seccion, [...(m.get(p.seccion) ?? []), p]);
    }
    for (const l of m.values()) l.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
    return m;
  }, [estado.productos, busca]);

  const buscando = busca.trim() !== "";
  const alternar = (id: SeccionId) =>
    setAbiertas((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      abiertasGuardadas = n;
      return n;
    });

  return (
    <div>
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-suave" />
        <input
          type="search"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar en la despensa"
          aria-label="Buscar en la despensa"
          className="w-full rounded-full border border-borde bg-papel py-3 pr-11 pl-12 outline-none focus:border-terracota"
        />
        {buscando && (
          <button type="button" onClick={() => setBusca("")} aria-label="Borrar búsqueda" className="absolute top-1/2 right-2 grid size-9 -translate-y-1/2 place-items-center text-suave">
            <X className="size-5" />
          </button>
        )}
      </div>

      <div className="mt-4 space-y-3">
        {SECCIONES.map((s) => {
          const lista = porSeccion.get(s.id) ?? [];
          if (buscando && !lista.length) return null;
          const abierta = buscando || abiertas.has(s.id);
          const faltan = lista.filter(enLista).length;
          return (
            <section key={s.id} className="overflow-hidden rounded-3xl border border-borde bg-papel shadow-[0_1px_0_#ede3d3]">
              <button type="button" onClick={() => alternar(s.id)} aria-expanded={abierta} className="flex w-full items-center gap-3 px-4 py-4 text-left">
                <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-crema text-2xl" aria-hidden>
                  {s.icono}
                </span>
                <span className="flex-1">
                  <span className="block text-lg leading-tight font-extrabold">{s.nombre}</span>
                  <span className="text-sm text-suave">
                    {lista.length} {lista.length === 1 ? "producto" : "productos"}
                    {faltan > 0 && <span className="font-bold text-terracota"> · {faltan} en la lista</span>}
                  </span>
                </span>
                <ChevronDown className={`size-5 text-suave transition-transform ${abierta ? "rotate-180" : ""}`} />
              </button>

              {abierta && (
                <div className="border-t border-borde">
                  <ul className="divide-y divide-borde">
                    {lista.map((p) => (
                      <Fila key={p.id} p={p} onEditar={() => setEditando(p)} />
                    ))}
                  </ul>
                  <button type="button" onClick={() => setNuevoEn(s.id)} className="flex w-full items-center justify-center gap-2 border-t border-borde py-3 font-bold text-terracota">
                    <Plus className="size-5" /> Añadir producto
                  </button>
                </div>
              )}
            </section>
          );
        })}
        {buscando && porSeccion.size === 0 && (
          <div className="rounded-3xl border border-dashed border-borde p-6 text-center text-suave">
            <p>No tenéis «{busca}» en la despensa.</p>
            <button type="button" onClick={() => setNuevoEn("conservas")} className="mt-3 rounded-full bg-terracota px-5 py-3 font-bold text-white">
              Añadirlo
            </button>
          </div>
        )}
      </div>

      {editando && <EditarProducto producto={estado.productos.find((p) => p.id === editando.id) ?? editando} onCerrar={() => setEditando(null)} />}
      {nuevoEn && <EditarProducto seccionInicial={nuevoEn} onCerrar={() => setNuevoEn(null)} />}
    </div>
  );
}

function Fila({ p, onEditar }: { p: Producto; onEditar: () => void }) {
  const falta = enLista(p);
  return (
    <li className={`flex items-center gap-2 py-3 pr-3 pl-4 ${falta ? "bg-terracota-claro/60" : ""}`}>
      <div className="min-w-0 flex-1">
        <button type="button" onClick={onEditar} className="block w-full truncate text-left text-[17px] font-bold">
          {p.nombre}
        </button>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-sm">
          {p.cantidad === 0 ? (
            <span className="font-bold text-terracota">No queda</span>
          ) : (
            <>
              <span className="text-suave">{p.unidad}</span>
              <button
                type="button"
                onClick={() => hacer({ tipo: "noQueda", id: p.id })}
                className="rounded-full border border-terracota/40 px-2.5 py-0.5 text-[13px] font-bold text-terracota active:bg-terracota-claro"
              >
                No queda
              </button>
            </>
          )}
          {p.minimo > 0 && <span className="text-suave">· mín. {formato(p.minimo)}</span>}
        </div>
      </div>
      <Contador
        etiqueta={p.nombre}
        valor={p.cantidad}
        tono={falta ? "alerta" : "normal"}
        onCambio={(delta) => hacer({ tipo: "sumar", id: p.id, delta })}
      />
      <button
        type="button"
        onClick={() => p.cantidad > p.minimo && hacer({ tipo: "apuntar", id: p.id, valor: !p.apuntado })}
        aria-pressed={falta}
        aria-label={falta ? `${p.nombre} está en la lista de la compra` : `Apuntar ${p.nombre} en la lista de la compra`}
        title={falta ? "En la lista de la compra" : "Apuntar en la lista"}
        className={`grid size-10 shrink-0 place-items-center rounded-full ${falta ? "bg-terracota text-white" : "bg-crema text-suave"}`}
      >
        <ShoppingCart className="size-5" />
      </button>
    </li>
  );
}
