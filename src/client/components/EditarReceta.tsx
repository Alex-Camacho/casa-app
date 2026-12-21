import { Link2, Plus, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { normal, nuevoId, parecidos, type Estado, type Ingrediente, type Receta } from "../../shared/dominio";
import { guardarBorrador, hacer, leerBorrador } from "../sync";
import { Campo, Contador, claseInput } from "./comunes";

const vacio = (): Ingrediente => ({ id: nuevoId(), nombre: "", cantidad: "", productoId: null });

/** Crear una receta (sin `receta`) o editar una que ya existe. Ocupa toda la pantalla. */
export function EditarReceta({
  estado,
  receta,
  onGuardada,
  onCerrar,
}: {
  estado: Estado;
  receta?: Receta;
  onGuardada: (id: string) => void;
  onCerrar: () => void;
}) {
  const clave = receta?.id ?? "nueva";
  const [recuperado] = useState(() => leerBorrador(clave));
  const [r, setR] = useState<Receta>(
    () => recuperado ?? receta ?? { id: nuevoId(), nombre: "", raciones: 2, ingredientes: [vacio()], elaboracion: "" },
  );
  const [tocado, setTocado] = useState(!!recuperado);
  const [descartando, setDescartando] = useState(false);
  const [error, setError] = useState("");
  const enfocar = useRef<string | null>(null);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const cambiar = (c: Partial<Receta>) => {
    const n = { ...r, ...c };
    setR(n);
    setTocado(true);
    setDescartando(false);
    guardarBorrador(clave, n);
  };
  const cambiarIng = (id: string, c: Partial<Ingrediente>) => cambiar({ ingredientes: r.ingredientes.map((i) => (i.id === id ? { ...i, ...c } : i)) });
  const anadir = () => {
    const n = vacio();
    enfocar.current = n.id;
    cambiar({ ingredientes: [...r.ingredientes, n] });
  };

  const guardar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!r.nombre.trim()) return setError("Ponle un nombre a la receta");
    hacer({ tipo: "guardarReceta", receta: { ...r, ingredientes: r.ingredientes.filter((i) => i.nombre.trim()) } });
    guardarBorrador(clave, null);
    onGuardada(r.id);
  };
  const cancelar = () => {
    if (tocado && !descartando) return setDescartando(true);
    guardarBorrador(clave, null);
    onCerrar();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-crema">
      <form onSubmit={guardar} className="mx-auto max-w-xl">
        <div className="pt-seguro sticky top-0 z-10 border-b border-borde bg-crema">
          <div className="flex items-center justify-between gap-2 px-4 py-3">
            <button type="button" onClick={cancelar} className={`rounded-full px-3 py-2 font-bold ${descartando ? "bg-terracota-claro text-terracota" : "text-suave"}`}>
              {descartando ? "¿Descartar?" : "Cancelar"}
            </button>
            <h2 className="min-w-0 truncate text-lg font-extrabold">{receta ? "Editar receta" : "Nueva receta"}</h2>
            <button type="submit" className="rounded-full bg-terracota px-5 py-2 font-extrabold text-white">
              Guardar
            </button>
          </div>
          {error && (
            <p role="alert" className="px-4 pb-3 font-bold text-terracota">
              {error}
            </p>
          )}
        </div>

        <div className="px-4 pb-24">
          <Campo etiqueta="Nombre">
            <input
              className={claseInput}
              value={r.nombre}
              onChange={(e) => {
                setError("");
                cambiar({ nombre: e.target.value });
              }}
              onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
              placeholder="Tortilla de patatas"
              maxLength={120}
            />
          </Campo>

          <div className="mt-4 flex items-center justify-between">
            <span className="text-sm font-bold text-suave">Raciones</span>
            <Contador etiqueta="raciones" min={1} valor={r.raciones} onCambio={(d) => cambiar({ raciones: Math.max(1, r.raciones + d) })} />
          </div>

          <h3 className="mt-6 text-lg font-extrabold">Ingredientes</h3>
          <p className="text-sm text-suave">Elige el producto de la despensa que corresponda para saber si os falta.</p>
          <ul className="mt-3 space-y-3">
            {r.ingredientes.map((ing) => (
              <FilaIngrediente
                key={ing.id}
                ing={ing}
                estado={estado}
                enfocar={enfocar.current === ing.id}
                onCambio={(c) => cambiarIng(ing.id, c)}
                onQuitar={() => cambiar({ ingredientes: r.ingredientes.filter((i) => i.id !== ing.id) })}
                onSiguiente={anadir}
              />
            ))}
          </ul>
          <button type="button" onClick={anadir} className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-terracota/50 py-3 font-bold text-terracota">
            <Plus className="size-5" /> Añadir ingrediente
          </button>

          <h3 className="mt-6 text-lg font-extrabold">Elaboración</h3>
          <p className="text-sm text-suave">Un paso por línea; se numeran solos.</p>
          <textarea
            className={`${claseInput} mt-3 min-h-56 leading-relaxed`}
            value={r.elaboracion}
            onChange={(e) => cambiar({ elaboracion: e.target.value })}
            aria-label="Elaboración"
            placeholder={"Pelar y cortar las patatas\nFreírlas a fuego medio\n…"}
            maxLength={20000}
          />
        </div>
      </form>
    </div>
  );
}

function FilaIngrediente({
  ing,
  estado,
  enfocar,
  onCambio,
  onQuitar,
  onSiguiente,
}: {
  ing: Ingrediente;
  estado: Estado;
  enfocar: boolean;
  onCambio: (c: Partial<Ingrediente>) => void;
  onQuitar: () => void;
  onSiguiente: () => void;
}) {
  const unido = estado.productos.find((p) => p.id === ing.productoId);
  const sugeridos = unido ? [] : parecidos(estado.productos, ing.nombre);

  const escribir = (nombre: string) => {
    // Al borrar el nombre se suelta el producto; si coincide exacto con uno, se une solo.
    const exacto = estado.productos.find((p) => normal(p.nombre) === normal(nombre));
    onCambio({ nombre, productoId: !nombre.trim() ? null : (unido?.id ?? exacto?.id ?? null) });
  };
  const alPulsarEnter = (e: React.KeyboardEvent) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    if (ing.nombre.trim()) onSiguiente();
  };

  return (
    <li className="rounded-2xl border border-borde bg-papel p-2">
      <div className="flex items-center gap-2">
        <input
          className="min-w-0 flex-[3] rounded-xl border border-borde bg-white px-3 py-2.5 outline-none focus:border-terracota"
          value={ing.nombre}
          onChange={(e) => escribir(e.target.value)}
          onKeyDown={alPulsarEnter}
          placeholder="Ingrediente"
          aria-label="Ingrediente"
          autoFocus={enfocar}
          maxLength={120}
        />
        <input
          className="min-w-0 flex-[2] rounded-xl border border-borde bg-white px-3 py-2.5 outline-none focus:border-terracota"
          value={ing.cantidad}
          onChange={(e) => onCambio({ cantidad: e.target.value })}
          onKeyDown={alPulsarEnter}
          placeholder="Cantidad"
          aria-label={`Cantidad de ${ing.nombre || "ingrediente"}`}
          maxLength={60}
        />
        <button type="button" onClick={onQuitar} aria-label={`Quitar ${ing.nombre || "ingrediente"}`} className="grid size-9 shrink-0 place-items-center text-suave">
          <X className="size-5" />
        </button>
      </div>
      {unido ? (
        <p className="mt-2 flex items-center gap-1.5 px-1 text-sm font-bold text-salvia">
          <Link2 className="size-4 shrink-0" />
          <span className="min-w-0 truncate">{unido.nombre}</span>
          <button type="button" onClick={() => onCambio({ productoId: null })} className="ml-auto shrink-0 px-2 py-1 font-bold text-suave underline">
            Cambiar
          </button>
        </p>
      ) : (
        ing.nombre.trim().length >= 3 && (
          <div className="mt-2 flex flex-wrap gap-1.5 px-1">
            {sugeridos.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onCambio({ productoId: p.id })}
                className="rounded-full border border-salvia/50 bg-salvia-claro px-3 py-1.5 text-sm font-bold text-[#4d6f51]"
              >
                {p.nombre}
              </button>
            ))}
            <span className="w-full text-sm text-suave">
              {sugeridos.length ? "Si no es ninguno, déjalo así: saldrá" : "No está en la despensa: saldrá"} como «por comprobar».
            </span>
          </div>
        )
      )}
      {ing.nombre.trim() && (
        <label className="mt-1 flex w-fit items-center gap-2 px-1 py-1.5 text-sm font-bold text-suave">
          <input type="checkbox" className="size-5 accent-terracota" checked={!!ing.opcional} onChange={(e) => onCambio({ opcional: e.target.checked })} />
          Opcional
        </label>
      )}
    </li>
  );
}
