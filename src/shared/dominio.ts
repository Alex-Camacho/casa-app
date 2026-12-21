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
  /** Se compra solo de vez en cuando: en la lista va aparte de lo necesario. Sin valor = necesario. */
  opcional?: boolean;
  cambio?: { por: string; cuando: number };
}

/** Algo suelto en la lista que no está en la despensa. */
export interface Extra {
  id: string;
  texto: string;
  seccion: SeccionLista;
  comprado: boolean;
  opcional?: boolean;
  por?: string;
}

export interface Ingrediente {
  id: string;
  nombre: string;
  /** Texto libre: "200 g", "2 dientes"… */
  cantidad: string;
  /** Producto de la despensa con el que se comprueba si queda; null = no está en la despensa. */
  productoId: string | null;
  /** Si falta, no cuenta como que falte algo para la receta. */
  opcional?: boolean;
}

export interface Receta {
  id: string;
  nombre: string;
  raciones: number;
  ingredientes: Ingrediente[];
  /** Un paso por línea. */
  elaboracion: string;
  cambio?: { por: string; cuando: number };
}

export interface Estado {
  productos: Producto[];
  extras: Extra[];
  recetas: Receta[];
}

/** Los datos guardados antes de que existiera el recetario no traen `recetas`. */
export function completar(estado: Omit<Estado, "recetas"> & { recetas?: Receta[] }): Estado {
  return { ...estado, recetas: estado.recetas ?? [] };
}

export type Op =
  | { tipo: "crear"; producto: Producto }
  | { tipo: "editar"; id: string; campos: Partial<Pick<Producto, "nombre" | "seccion" | "minimo" | "unidad" | "cantidad" | "opcional">> }
  | { tipo: "borrar"; id: string }
  | { tipo: "sumar"; id: string; delta: number }
  | { tipo: "noQueda"; id: string }
  | { tipo: "apuntar"; id: string; valor: boolean }
  | { tipo: "comprado"; id: string; valor: boolean }
  | { tipo: "aComprar"; id: string; valor: number }
  | { tipo: "opcional"; id: string; valor: boolean }
  | { tipo: "extra"; extra: Extra }
  | { tipo: "borrarExtra"; id: string }
  | { tipo: "terminarCompra" }
  | { tipo: "guardarReceta"; receta: Receta }
  | { tipo: "borrarReceta"; id: string };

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
        ...(c.opcional != null ? { opcional: !!c.opcional } : {}),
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
        ...estado,
        productos: estado.productos.map((p) => (p.id === op.id ? { ...p, comprado: op.valor } : p)),
        extras: estado.extras.map((e) => (e.id === op.id ? { ...e, comprado: op.valor } : e)),
      };
    case "aComprar":
      return cambiar(estado, op.id, (p) => ({ ...p, aComprar: Math.max(1, limpio(op.valor, 1)) }));
    case "opcional":
      return {
        ...estado,
        productos: estado.productos.map((p) => (p.id === op.id ? { ...p, opcional: !!op.valor, cambio: firma } : p)),
        extras: estado.extras.map((e) => (e.id === op.id ? { ...e, opcional: !!op.valor } : e)),
      };
    case "extra":
      if (estado.extras.some((e) => e.id === op.extra.id)) return estado;
      return { ...estado, extras: [...estado.extras, { ...op.extra, por }] };
    case "borrarExtra":
      return { ...estado, extras: estado.extras.filter((e) => e.id !== op.id) };
    case "terminarCompra":
      // Lo marcado en el carro vuelve a la despensa y sale de la lista.
      return {
        ...estado,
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
    case "guardarReceta": {
      const receta = { ...limpiarReceta(op.receta), cambio: firma };
      return {
        ...estado,
        recetas: estado.recetas.some((r) => r.id === receta.id)
          ? estado.recetas.map((r) => (r.id === receta.id ? receta : r))
          : [...estado.recetas, receta],
      };
    }
    case "borrarReceta":
      return { ...estado, recetas: estado.recetas.filter((r) => r.id !== op.id) };
    default:
      return estado; // operación de una versión más nueva de la app
  }
}

function limpiarReceta(r: Receta): Receta {
  return {
    id: String(r.id),
    nombre: String(r.nombre).trim().slice(0, 120),
    raciones: Math.max(1, Math.round(limpio(r.raciones, 1))),
    ingredientes: r.ingredientes.slice(0, 100).map((i) => ({
      id: String(i.id),
      nombre: String(i.nombre).trim().slice(0, 120),
      cantidad: String(i.cantidad).trim().slice(0, 60),
      productoId: i.productoId == null ? null : String(i.productoId),
      opcional: !!i.opcional,
    })),
    elaboracion: String(r.elaboracion).trim().slice(0, 20000),
  };
}

/** Texto sin tildes ni mayúsculas, para buscar y comparar nombres. */
export const normal = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

/**
 * Qué pasa con un ingrediente según la despensa:
 *  · hay: queda en casa · poco: queda, pero está en su mínimo o por debajo
 *  · falta: no queda · fuera: no está en la despensa, así que no se puede saber
 */
export type Situacion = "hay" | "poco" | "falta" | "fuera";

export function comprobar(estado: Estado, ing: Ingrediente): { situacion: Situacion; producto?: Producto } {
  const producto =
    estado.productos.find((p) => p.id === ing.productoId) ?? estado.productos.find((p) => normal(p.nombre) === normal(ing.nombre));
  if (!producto) return { situacion: "fuera" };
  if (producto.cantidad === 0) return { situacion: "falta", producto };
  return { situacion: producto.cantidad <= producto.minimo ? "poco" : "hay", producto };
}

const NO_COMESTIBLES: SeccionId[] = ["bano", "limpieza", "lavadora"];
const raiz = (palabra: string) => (palabra.length > 4 ? palabra.replace(/e?s$/, "") : palabra);

/** Productos de la despensa que se parecen a lo escrito ("tomate" → "Tomates pera", "Tomate frito"…). */
export function parecidos(productos: Producto[], texto: string, max = 8): Producto[] {
  const q = normal(texto);
  const palabras = q.split(/[^a-z0-9ñ]+/).filter((w) => w.length >= 3).map(raiz);
  if (!palabras.length) return [];
  return productos
    .filter((p) => !NO_COMESTIBLES.includes(p.seccion))
    .map((p) => {
      const n = normal(p.nombre);
      const trozos = n.split(/[^a-z0-9ñ]+/);
      const aciertos = palabras.filter((w) => trozos.some((t) => t.startsWith(w))).length;
      return { p, puntos: aciertos * 10 + (n === q ? 5 : 0) + (n.startsWith(palabras[0]) ? 2 : 0), aciertos };
    })
    .filter((x) => x.aciertos > 0)
    .sort((a, b) => b.puntos - a.puntos || a.p.nombre.length - b.p.nombre.length)
    .slice(0, max)
    .map((x) => x.p);
}

export function nuevoId() {
  return crypto.randomUUID();
}
