import { Trash2 } from "lucide-react";
import { useState } from "react";
import { SECCIONES, nuevoId, type Producto, type SeccionId } from "../../shared/dominio";
import { hacer } from "../sync";
import { Campo, Contador, Hoja, Prioridad, UNIDADES, claseInput, haceCuanto } from "./comunes";

/** Crear un producto nuevo (sin `producto`) o editar uno que ya existe. */
export function EditarProducto({
  producto,
  seccionInicial,
  onCerrar,
}: {
  producto?: Producto;
  seccionInicial?: SeccionId;
  onCerrar: () => void;
}) {
  const [nombre, setNombre] = useState(producto?.nombre ?? "");
  const [seccion, setSeccion] = useState<SeccionId>(producto?.seccion ?? seccionInicial ?? "conservas");
  const [unidad, setUnidad] = useState(producto?.unidad ?? "uds");
  const [cantidad, setCantidad] = useState(producto?.cantidad ?? 1);
  const [minimo, setMinimo] = useState(producto?.minimo ?? 0);
  const [opcional, setOpcional] = useState(!!producto?.opcional);
  const [borrando, setBorrando] = useState(false);

  const guardar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombre.trim()) return;
    if (producto) {
      hacer({ tipo: "editar", id: producto.id, campos: { nombre, seccion, unidad, cantidad, minimo, opcional } });
    } else {
      hacer({
        tipo: "crear",
        producto: {
          id: nuevoId(),
          nombre: nombre.trim(),
          seccion,
          unidad: unidad.trim() || "uds",
          cantidad,
          minimo,
          apuntado: false,
          comprado: false,
          aComprar: null,
          opcional,
        },
      });
    }
    onCerrar();
  };

  return (
    <Hoja titulo={producto ? "Editar producto" : "Nuevo producto"} onCerrar={onCerrar}>
      <form onSubmit={guardar}>
        <Campo etiqueta="Nombre">
          <input className={claseInput} value={nombre} onChange={(e) => setNombre(e.target.value)} autoFocus={!producto} required />
        </Campo>
        <Campo etiqueta="Sección">
          <select className={claseInput} value={seccion} onChange={(e) => setSeccion(e.target.value as SeccionId)}>
            {SECCIONES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.icono} {s.nombre}
              </option>
            ))}
          </select>
        </Campo>
        <Campo etiqueta="Se cuenta en">
          <input className={claseInput} value={unidad} onChange={(e) => setUnidad(e.target.value)} list="unidades" />
          <datalist id="unidades">
            {UNIDADES.map((u) => (
              <option key={u} value={u} />
            ))}
          </datalist>
        </Campo>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-salvia-claro p-3">
            <p className="text-sm font-bold text-salvia">Queda en casa</p>
            <div className="mt-1">
              <Contador etiqueta="cantidad en casa" valor={cantidad} onCambio={(d) => setCantidad((c) => Math.max(0, c + d))} />
            </div>
          </div>
          <div className="rounded-2xl bg-miel-claro p-3">
            <p className="text-sm font-bold text-[#a87a1f]">Mínimo</p>
            <div className="mt-1">
              <Contador etiqueta="mínimo" valor={minimo} onCambio={(d) => setMinimo((c) => Math.max(0, c + d))} />
            </div>
          </div>
        </div>
        <p className="mt-2 text-sm text-suave">
          Cuando quede {minimo === 0 ? "0" : `${minimo} o menos`}, pasa solo a la lista de la compra.
        </p>

        <div className="mt-5">
          <p className="mb-1 text-sm font-bold text-suave">En la lista de la compra</p>
          <Prioridad opcional={opcional} onCambio={setOpcional} />
          {opcional && <p className="mt-1 text-sm text-suave">Saldrá aparte, en «Opcional», sin mezclarse con la compra básica.</p>}
        </div>

        <button type="submit" className="mt-6 w-full rounded-2xl bg-terracota py-4 text-lg font-extrabold text-white active:scale-[.98]">
          {producto ? "Guardar" : "Añadir a la despensa"}
        </button>
      </form>

      {producto && (
        <>
          {producto.cambio?.por && (
            <p className="mt-4 text-center text-sm text-suave">
              Último cambio: {producto.cambio.por}, {haceCuanto(producto.cambio.cuando)}
            </p>
          )}
          <button
            type="button"
            onClick={() => {
              if (!borrando) return setBorrando(true);
              hacer({ tipo: "borrar", id: producto.id });
              onCerrar();
            }}
            className={`mt-3 flex w-full items-center justify-center gap-2 rounded-2xl py-3 font-bold ${borrando ? "bg-terracota text-white" : "text-terracota"}`}
          >
            <Trash2 className="size-4" /> {borrando ? "Pulsa otra vez para borrarlo" : "Borrar de la despensa"}
          </button>
        </>
      )}
    </Hoja>
  );
}
