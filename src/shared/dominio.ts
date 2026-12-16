// Datos de la casa y las operaciones que los cambian.
// Este archivo lo usan tanto el móvil (para ver el cambio al instante)
// como el servidor (que guarda el resultado y lo reparte a todos).

export const SECCIONES = [
  { id: "bano", nombre: "Productos de baño", icono: "🧴" },
  { id: "limpieza", nombre: "Productos de limpieza", icono: "🧽" },
  { id: "lavadora", nombre: "Lavadora y lavavajillas", icono: "🫧" },
  { id: "conservas", nombre: "Conservas y no perecederos", icono: "🥫" },
  { id: "carne", nombre: "Carne", icono: "🥩" },
  { id: "pescado", nombre: "Pescado", icono: "🐟" },
  { id: "fruta", nombre: "Fruta y verduras", icono: "🥕" },
  { id: "pan", nombre: "Pan", icono: "🥖" },
  { id: "lacteos", nombre: "Lácteos y huevos", icono: "🧀" },
  { id: "embutidos", nombre: "Embutidos y chacinas", icono: "🥓" },
] as const;

export type SeccionId = (typeof SECCIONES)[number]["id"];
/** Las cosas sueltas de la lista pueden ir en una sección o en "Otros". */
export type SeccionLista = SeccionId | "otros";

export const OTROS = { id: "otros" as const, nombre: "Otros", icono: "🛒" };

export function seccion(id: SeccionLista) {
  return SECCIONES.find((s) => s.id === id) ?? OTROS;
}

export interface Producto {
  id: string;
  nombre: string;
  seccion: SeccionId;
  /** Lo que queda en casa. */
  cantidad: number;
  /** Al llegar a esta cantidad (o menos) pasa solo a la lista de la compra. */
  minimo: number;
  unidad: string;
  /** Apuntado a mano en la lista aunque aún quede. */
  apuntado: boolean;
  /** Ya está en el carro (marcado en la tienda). */
  comprado: boolean;
  /** Cuántos comprar; null = lo que haga falta para pasar del mínimo. */
  aComprar: number | null;
  cambio?: { por: string; cuando: number };
}

/** Algo suelto en la lista que no está en la despensa. */
export interface Extra {
  id: string;
  texto: string;
  seccion: SeccionLista;
  comprado: boolean;
  por?: string;
}

export interface Estado {
  productos: Producto[];
  extras: Extra[];
}

export type Op =
  | { tipo: "crear"; producto: Producto }
  | { tipo: "editar"; id: string; campos: Partial<Pick<Producto, "nombre" | "seccion" | "minimo" | "unidad" | "cantidad">> }
  | { tipo: "borrar"; id: string }
  | { tipo: "sumar"; id: string; delta: number }
  | { tipo: "noQueda"; id: string }
  | { tipo: "apuntar"; id: string; valor: boolean }
  | { tipo: "comprado"; id: string; valor: boolean }
  | { tipo: "aComprar"; id: string; valor: number }
  | { tipo: "extra"; extra: Extra }
  | { tipo: "borrarExtra"; id: string }
  | { tipo: "terminarCompra" };

/** Operación tal y como viaja: con id (para no aplicarla dos veces) y quién la hizo. */
export interface Envio {
  id: string;
  por: string;
  op: Op;
}

export function enLista(p: Producto) {
  return p.apuntado || p.cantidad <= p.minimo;
}

export function cuantoComprar(p: Producto) {
  if (p.aComprar != null) return p.aComprar;
  return Math.max(1, p.minimo - p.cantidad + 1);
}

function cambiar(estado: Estado, id: string, f: (p: Producto) => Producto): Estado {
  return { ...estado, productos: estado.productos.map((p) => (p.id === id ? f(p) : p)) };
}

const limpio = (n: unknown, def = 0) => {
  const v = Number(n);
  return Number.isFinite(v) && v >= 0 ? Math.round(v * 100) / 100 : def;
};

/** Aplica una operación. Nunca falla: si algo no existe, no hace nada. */
export function aplicar(estado: Estado, envio: Envio, ahora = Date.now()): Estado {
  const { op, por } = envio;
  const firma = { por, cuando: ahora };
  switch (op.tipo) {
    case "crear":
      if (estado.productos.some((p) => p.id === op.producto.id)) return estado;
      return { ...estado, productos: [...estado.productos, { ...op.producto, cambio: firma }] };
    case "editar": {
      const c = op.campos;
      return cambiar(estado, op.id, (p) => ({
        ...p,
        ...(c.nombre != null && c.nombre.trim() ? { nombre: c.nombre.trim() } : {}),
        ...(c.seccion != null ? { seccion: c.seccion } : {}),
        ...(c.unidad != null ? { unidad: c.unidad.trim() } : {}),
        ...(c.minimo != null ? { minimo: limpio(c.minimo) } : {}),
        ...(c.cantidad != null ? { cantidad: limpio(c.cantidad) } : {}),
        cambio: firma,
      }));
    }
    case "borrar":
      return { ...estado, productos: estado.productos.filter((p) => p.id !== op.id) };
    case "sumar":
      return cambiar(estado, op.id, (p) => ({
        ...p,
        cantidad: limpio(p.cantidad + op.delta),
        cambio: firma,
      }));
    case "noQueda":
      return cambiar(estado, op.id, (p) => ({ ...p, cantidad: 0, cambio: firma }));
    case "apuntar":
      return cambiar(estado, op.id, (p) => ({
        ...p,
        apuntado: op.valor,
        comprado: op.valor ? p.comprado : false,
        cambio: firma,
      }));
    case "comprado":
      return {
        productos: estado.productos.map((p) => (p.id === op.id ? { ...p, comprado: op.valor } : p)),
        extras: estado.extras.map((e) => (e.id === op.id ? { ...e, comprado: op.valor } : e)),
      };
    case "aComprar":
      return cambiar(estado, op.id, (p) => ({ ...p, aComprar: Math.max(1, limpio(op.valor, 1)) }));
    case "extra":
      if (estado.extras.some((e) => e.id === op.extra.id)) return estado;
      return { ...estado, extras: [...estado.extras, { ...op.extra, por }] };
    case "borrarExtra":
      return { ...estado, extras: estado.extras.filter((e) => e.id !== op.id) };
    case "terminarCompra":
      // Lo marcado en el carro vuelve a la despensa y sale de la lista.
      return {
        productos: estado.productos.map((p) =>
          p.comprado && enLista(p)
            ? {
                ...p,
                cantidad: limpio(p.cantidad + cuantoComprar(p)),
                apuntado: false,
                comprado: false,
                aComprar: null,
                cambio: firma,
              }
            : p.comprado
              ? { ...p, comprado: false }
              : p,
        ),
        extras: estado.extras.filter((e) => !e.comprado),
      };
  }
}

export function nuevoId() {
  return crypto.randomUUID();
}
