import { Check, ChevronLeft, CircleAlert, CircleHelp, Pencil, Plus, Search, ShoppingCart, Trash2, Users } from "lucide-react";
import { useMemo, useState } from "react";
import { comprobar, enLista, normal, nuevoId, type Estado, type Ingrediente, type Receta, type Situacion } from "../../shared/dominio";
import { hacer } from "../sync";
import { EditarReceta } from "./EditarReceta";
import { formato } from "./comunes";

function revisar(estado: Estado, r: Receta) {
  const lineas = r.ingredientes.map((ing) => ({ ing, ...comprobar(estado, ing) }));
  const de = (s: Situacion) => lineas.filter((l) => l.situacion === s && !l.ing.opcional);
  return { lineas, faltan: de("falta"), fuera: de("fuera") };
}

/** ruta: [] lista · ["nueva"] · [id] ficha · [id, "editar"] */
export function Recetas({ estado, ruta, onRuta }: { estado: Estado; ruta: string[]; onRuta: () => void }) {
  const [id, accion] = ruta;
  const receta = estado.recetas.find((r) => r.id === id);

  const abrir = (...r: string[]) => {
    history.pushState({ dentro: true }, "", `#${["recetas", ...r].join("/")}`);
    onRuta();
    scrollTo({ top: 0 });
  };
  const sustituir = (...r: string[]) => {
    history.replaceState(history.state, "", `#${["recetas", ...r].join("/")}`);
    onRuta();
    scrollTo({ top: 0 });
  };
  // Si se llegó desde dentro de la app, "volver" es lo mismo que el botón de atrás del móvil.
  const volver = (...r: string[]) => (history.state?.dentro ? history.back() : sustituir(...r));

  if (id === "nueva") return <EditarReceta estado={estado} onGuardada={(nueva) => sustituir(nueva)} onCerrar={() => volver()} />;
  if (receta && accion === "editar")
    return <EditarReceta key={receta.id} estado={estado} receta={receta} onGuardada={() => volver(receta.id)} onCerrar={() => volver(receta.id)} />;
  if (receta) return <Ficha estado={estado} receta={receta} onEditar={() => abrir(receta.id, "editar")} onVolver={() => volver()} />;
  return <Lista estado={estado} onAbrir={(r) => abrir(r)} onNueva={() => abrir("nueva")} />;
}

function Lista({ estado, onAbrir, onNueva }: { estado: Estado; onAbrir: (id: string) => void; onNueva: () => void }) {
  const [busca, setBusca] = useState("");
  const recetas = useMemo(() => {
    const q = normal(busca);
    return estado.recetas
      .filter((r) => !q || normal(r.nombre).includes(q) || r.ingredientes.some((i) => normal(i.nombre).includes(q)))
      .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  }, [estado.recetas, busca]);

  if (!estado.recetas.length)
    return (
      <div className="mt-10 text-center text-suave">
        <p className="text-5xl">🍲</p>
        <p className="mt-3 text-lg font-bold text-tinta">Todavía no hay recetas</p>
        <p className="mx-auto mt-1 max-w-xs">Añade la primera y, al abrirla, verás si os falta algún ingrediente en la despensa.</p>
        <button type="button" onClick={onNueva} className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-terracota px-6 py-3 font-extrabold text-white">
          <Plus className="size-5" /> Nueva receta
        </button>
      </div>
    );

  return (
    <div>
      <div className="flex gap-2">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-suave" />
          <input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Receta o ingrediente"
            aria-label="Buscar por receta o ingrediente"
            className="w-full rounded-full border border-borde bg-papel py-3 pr-4 pl-12 outline-none focus:border-terracota"
          />
        </div>
        <button type="button" onClick={onNueva} className="flex shrink-0 items-center gap-1.5 rounded-full bg-terracota px-4 font-extrabold text-white">
          <Plus className="size-5" /> Nueva
        </button>
      </div>

      <ul className="mt-4 space-y-3">
        {recetas.map((r) => (
          <li key={r.id}>
            <button type="button" onClick={() => onAbrir(r.id)} className="w-full rounded-3xl border border-borde bg-papel px-4 py-4 text-left shadow-[0_1px_0_#ede3d3]">
              <span className="block text-lg leading-tight font-extrabold">{r.nombre}</span>
              <Resumen estado={estado} receta={r} />
            </button>
          </li>
        ))}
      </ul>
      {!recetas.length && <p className="mt-10 text-center text-suave">Ninguna receta coincide con «{busca.trim()}».</p>}
    </div>
  );
}

function Resumen({ estado, receta }: { estado: Estado; receta: Receta }) {
  const { lineas, faltan, fuera } = revisar(estado, receta);
  if (!lineas.length) return <span className="mt-1 block text-sm text-suave">Sin ingredientes apuntados</span>;
  return (
    <span className="mt-1 block text-sm">
      {faltan.length > 0 && <span className="font-bold text-terracota">Falta: {faltan.map((l) => l.ing.nombre).join(", ")}</span>}
      {faltan.length > 0 && fuera.length > 0 && <span className="text-suave"> · </span>}
      {fuera.length > 0 && <span className="text-suave">{fuera.length} por comprobar</span>}
      {!faltan.length && !fuera.length && <span className="font-bold text-salvia">Lo tenéis todo</span>}
    </span>
  );
}

function Ficha({ estado, receta, onEditar, onVolver }: { estado: Estado; receta: Receta; onEditar: () => void; onVolver: () => void }) {
  const [borrando, setBorrando] = useState(false);
  const { lineas, faltan, fuera } = revisar(estado, receta);
  const pasos = receta.elaboracion
    .split("\n")
    .map((p) => p.replace(/^\s*(\d+\s*[.)ºª-]+\s+|[-•*]\s+)/, "").trim())
    .filter(Boolean);

  return (
    <article>
      <div className="flex items-center justify-between">
        <button type="button" onClick={onVolver} className="-ml-2 flex items-center gap-1 py-2 pr-3 font-bold text-suave">
          <ChevronLeft className="size-5" /> Volver
        </button>
        <button type="button" onClick={onEditar} className="flex items-center gap-1.5 rounded-full px-3 py-2 font-bold text-terracota">
          <Pencil className="size-4" /> Editar
        </button>
      </div>

      <h2 className="mt-1 text-2xl leading-tight font-black break-words">{receta.nombre}</h2>
      <p className="mt-1 flex items-center gap-1.5 text-suave">
        <Users className="size-4" /> {receta.raciones} {receta.raciones === 1 ? "ración" : "raciones"}
      </p>

      {lineas.length > 0 && (
        <div role="status" className={`mt-4 rounded-3xl p-4 ${faltan.length ? "bg-terracota-claro" : fuera.length ? "bg-miel-claro" : "bg-salvia-claro"}`}>
          <p className="text-lg font-extrabold">
            {faltan.length
              ? `Os ${faltan.length === 1 ? "falta 1 ingrediente" : `faltan ${faltan.length} ingredientes`}`
              : fuera.length
                ? "De la despensa no falta nada"
                : lineas.some((l) => l.ing.opcional && l.situacion !== "hay" && l.situacion !== "poco")
                  ? "Tenéis todo lo necesario"
                  : "Tenéis todos los ingredientes"}
          </p>
          {faltan.length > 0 && <p className="mt-0.5">{faltan.map((l) => l.ing.nombre).join(", ")}. Ya {faltan.length === 1 ? "está" : "están"} en la lista de la compra.</p>}
          {fuera.length > 0 && <p className="mt-0.5">Comprobad si tenéis: {fuera.map((l) => l.ing.nombre).join(", ")}.</p>}
        </div>
      )}

      <section className="mt-4 overflow-hidden rounded-3xl border border-borde bg-papel">
        <h3 className="px-4 pt-4 pb-1 text-lg font-extrabold">Ingredientes</h3>
        {lineas.length ? (
          <ul className="divide-y divide-borde">
            {lineas.map((l) => (
              <Linea key={l.ing.id} estado={estado} {...l} />
            ))}
          </ul>
        ) : (
          <p className="px-4 pb-4 text-suave">No hay ingredientes apuntados.</p>
        )}
      </section>

      <section className="mt-4 rounded-3xl border border-borde bg-papel p-4">
        <h3 className="text-lg font-extrabold">Elaboración</h3>
        {pasos.length ? (
          <ol className="mt-3 space-y-4">
            {pasos.map((p, i) => (
              <li key={i} className="flex gap-3">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-crema text-sm font-extrabold text-terracota">{i + 1}</span>
                <p className="min-w-0 flex-1 text-[17px] leading-relaxed break-words">{p}</p>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-1 text-suave">Sin pasos apuntados.</p>
        )}
      </section>

      <button
        type="button"
        onClick={() => {
          if (!borrando) return setBorrando(true);
          hacer({ tipo: "borrarReceta", id: receta.id });
          onVolver();
        }}
        className={`mt-6 flex w-full items-center justify-center gap-2 rounded-2xl py-3 font-bold ${borrando ? "bg-terracota text-white" : "text-terracota"}`}
      >
        <Trash2 className="size-4" /> {borrando ? "Pulsa otra vez para borrarla" : "Borrar receta"}
      </button>
    </article>
  );
}

const ICONOS: Record<Situacion, { clase: string; icono: React.ReactNode }> = {
  hay: { clase: "bg-salvia-claro text-salvia", icono: <Check className="size-5" strokeWidth={3} /> },
  poco: { clase: "bg-miel-claro text-[#8a6418]", icono: <CircleAlert className="size-5" /> },
  falta: { clase: "bg-terracota text-white", icono: <CircleAlert className="size-5" /> },
  fuera: { clase: "bg-crema text-suave", icono: <CircleHelp className="size-5" /> },
};

function Linea({ estado, ing, situacion, producto }: { estado: Estado } & { ing: Ingrediente } & ReturnType<typeof comprobar>) {
  const icono = situacion === "falta" && ing.opcional ? "fuera" : situacion;
  const extra = producto ? undefined : estado.extras.find((e) => normal(e.texto) === normal(ing.nombre));
  const apuntado = producto ? enLista(producto) : !!extra;
  // Lo que ha entrado solo en la lista (no queda, o está en el mínimo) no se puede quitar desde aquí.
  const automatico = !!producto && producto.cantidad <= producto.minimo;
  const otroNombre = producto && normal(producto.nombre) !== normal(ing.nombre) ? producto.nombre : "";
  const detalle =
    situacion === "fuera"
      ? "No está en la despensa"
      : situacion === "falta"
        ? "No queda"
        : `${situacion === "poco" ? "Queda poco" : "En casa"}: ${formato(producto!.cantidad)} · ${producto!.unidad}`;

  const alternar = () => {
    if (producto) hacer({ tipo: "apuntar", id: producto.id, valor: !producto.apuntado });
    else if (extra) hacer({ tipo: "borrarExtra", id: extra.id });
    else hacer({ tipo: "extra", extra: { id: nuevoId(), texto: ing.nombre, seccion: "otros", comprado: false } });
  };

  return (
    <li className={`flex items-center gap-3 px-3 py-3 ${situacion === "falta" && !ing.opcional ? "bg-terracota-claro/60" : ""}`}>
      <span className={`grid size-9 shrink-0 place-items-center rounded-full ${ICONOS[icono].clase}`} aria-hidden>
        {ICONOS[icono].icono}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[17px] leading-snug break-words">
          <b>{ing.nombre}</b>
          {ing.cantidad && <span className="text-suave"> · {ing.cantidad}</span>}
          {ing.opcional && <span className="text-suave"> · opcional</span>}
        </p>
        <p className={`text-sm ${situacion === "falta" ? "font-bold text-terracota" : "text-suave"}`}>
          {detalle}
          {otroNombre && <span className="font-normal text-suave"> ({otroNombre})</span>}
        </p>
      </div>
      <button
        type="button"
        onClick={alternar}
        disabled={automatico}
        aria-pressed={apuntado}
        aria-label={apuntado ? `${ing.nombre} está en la lista de la compra` : `Apuntar ${ing.nombre} en la lista de la compra`}
        title={apuntado ? "En la lista de la compra" : "Apuntar en la lista"}
        className={`grid size-10 shrink-0 place-items-center rounded-full ${apuntado ? "bg-terracota text-white" : "bg-crema text-suave"}`}
      >
        <ShoppingCart className="size-5" />
      </button>
    </li>
  );
}
