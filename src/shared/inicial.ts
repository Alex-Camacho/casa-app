// Despensa de partida: lo típico de una casa española, para editar a gusto.
// Todo empieza con 1 en casa y mínimo 0: pasa a la lista al marcar "No queda".
import type { Estado, Producto, SeccionId } from "./dominio";

type Fila = string | [nombre: string, unidad: string];

const LISTA: Record<SeccionId, Fila[]> = {
  bano: [
    ["Papel higiénico", "rollos"], "Gel de ducha", "Champú", "Acondicionador", "Pasta de dientes",
    "Desodorante hombre", "Desodorante mujer", "Crema hidratante", "Discos desmaquillantes",
    "Cabezal venus morado afeitar", "Colutorio Listerine morado", ["Pañuelos de papel", "paquetes"],
    ["Tiritas / Compeed", "cajas"],
  ],
  limpieza: [
    "Asevi multiusos spray", "Tres brujas multiusos spray", "Friegasuelos", "Volvone",
    "Desengrasante de cocina KH7", "Cillit Bang Cal y Suciedad baños", "Cliff baños",
    "Desinfectante WC azul", "Fairy", "Estropajos azules cocina", "Estropajos de baño",
    "Bayetas microfibra", ["Papel de cocina", "rollos"], ["Bolsas de basura", "rollos"],
    ["Guantes de goma", "pares"], "Recambio de fregona", "Ambientador", "Descalcificante cafetera",
    "Desatascador de tuberías", ["Papel de aluminio", "rollos"], ["Film transparente", "rollos"],
    ["Papel de horno", "rollos"],
  ],
  lavadora: [
    "Detergente lavadora", "Suavizante", "Quitamanchas", ["Pastillas lavavajillas", "cajas"],
    ["Sal lavavajillas", "paquetes"], "Abrillantador",
  ],
  conservas: [
    ["Aceite de oliva", "botellas"], ["Aceite de cocinar", "botellas"], "Vinagre",
    ["Sal gruesa", "paquetes"], ["Sal fina", "paquetes"], ["Azúcar", "kg"], ["Harina de trigo", "kg"],
    ["Harina de avena", "kg"], ["Arroz SOS", "kg"], ["Rigatoni / Macarrones", "paquetes"],
    ["Tagliatelle / Espaguetis", "paquetes"], ["Fideos nº 0", "paquetes"], ["Garbanzos", "botes"],
    ["Lentejas", "paquetes"], ["Atún en lata en aceite", "latas"], ["Atún en lata con tomate", "latas"],
    ["Sardinas en lata", "latas"], ["Tomate frito", "briks"], ["Tomate triturado", "botes"],
    ["Caldo de pollo", "briks"], "Pimentón", "Orégano", "Perejil", "Tomillo", "Eneldo",
    "Pimienta negra", "Ajo en polvo", "Curry en polvo", "Comino", "Ras el hanout", "Canela",
    "Cayena", "Laurel", ["Café en grano Lavazza", "paquetes"], ["Infusiones", "cajas"],
    ["Cacao en polvo", "botes"], ["Avena en copos gruesos integral", "cajas"],
    ["Pan rallado", "paquetes"], ["Mayonesa", "botes"], ["Ketchup", "botes"], ["Aceitunas", "latas"],
    ["Miel", "botes"],
  ],
  carne: [
    ["Pechuga de pollo", "bandejas"], ["Muslos de pollo", "bandejas"], ["Carne picada", "bandejas"],
    ["Filetes de ternera", "bandejas"], ["Lomo de cerdo", "bandejas"], ["Costillas de cerdo", "bandejas"],
    ["Filetes de pavo", "bandejas"], "Hamburguesas", ["Salchichas", "paquetes"],
  ],
  pescado: [
    "Merluza", "Salmón", "Bacalao", "Dorada", "Lubina", ["Langostinos", "bandejas"],
    "Calamares", ["Mejillones", "kg"], ["Boquerones", "bandejas"], ["Palitos de surimi", "paquetes"],
  ],
  fruta: [
    ["Tomates", "kg"], "Lechuga", ["Cebollas", "kg"], ["Ajos", "cabezas"], ["Patatas", "kg"],
    ["Zanahorias", "kg"], "Pimiento rojo", "Pimiento verde", "Calabacín", "Berenjena", "Pepino",
    ["Espinacas", "bolsas"], "Brócoli", ["Champiñones", "bandejas"], ["Plátanos", "kg"],
    ["Manzanas", "kg"], ["Naranjas", "kg"], ["Mandarinas", "kg"], ["Limones", "kg"],
    ["Peras", "kg"], ["Fresas", "bandejas"], "Aguacates", ["Perejil", "manojos"],
  ],
  pan: [
    ["Pan de barra", "barras"], ["Pan de molde", "paquetes"], ["Pan integral", "paquetes"],
    ["Picos", "paquetes"], ["Pan tostado", "paquetes"], ["Pan de hamburguesa", "paquetes"],
    ["Tortillas de trigo", "paquetes"],
  ],
  lacteos: [
    ["Leche", "briks"], ["Huevos", "docenas"], ["Yogures", "paquetes"], "Queso fresco",
    "Queso curado", ["Queso en lonchas", "paquetes"], ["Queso rallado", "bolsas"],
    "Mantequilla", ["Nata para cocinar", "briks"], ["Natillas", "paquetes"],
  ],
  embutidos: [
    ["Jamón serrano", "paquetes"], ["Jamón cocido", "paquetes"], ["Pechuga de pavo", "paquetes"],
    "Chorizo", "Salchichón", "Lomo embuchado", "Fuet", ["Mortadela", "paquetes"], "Morcilla",
    ["Bacon", "paquetes"], "Sobrasada",
  ],
};

export function despensaInicial(): Estado {
  const productos: Producto[] = [];
  for (const [sec, filas] of Object.entries(LISTA) as [SeccionId, Fila[]][]) {
    for (const f of filas) {
      const [nombre, unidad] = typeof f === "string" ? [f, "uds"] : f;
      productos.push({
        id: crypto.randomUUID(),
        nombre,
        seccion: sec,
        cantidad: 1,
        minimo: 0,
        unidad,
        apuntado: false,
        comprado: false,
        aComprar: null,
      });
    }
  }
  return { productos, extras: [] };
}

/** Nombres de la primera lista que se cargó: solo estos se pueden quitar al revisar una sección
 * (lo que hayáis añadido vosotros desde la app no se toca nunca). */
const NOMBRES_ORIGINALES = new Set(["Abrillantador", "Aceite de girasol", "Aceite de oliva", "Aceitunas", "Acondicionador", "Agua", "Aguacates", "Ajos", "Alubias", "Ambientador", "Arroz", "Atún en lata", "Azúcar", "Bacalao", "Bacon", "Bastoncillos", "Bayetas", "Berenjena", "Bolsas de basura", "Boquerones", "Brócoli", "Cacao en polvo", "Café", "Calabacín", "Calamares", "Caldo de pollo", "Carne picada", "Cebollas", "Cepillos de dientes", "Cereales", "Champiñones", "Champú", "Chorizo", "Colutorio", "Comino", "Costillas de cerdo", "Crema hidratante", "Desengrasante de cocina", "Desodorante", "Detergente lavadora", "Discos desmaquillantes", "Dorada", "Espaguetis", "Espinacas", "Espuma de afeitar", "Estropajos", "Fideos", "Filetes de pavo", "Filetes de ternera", "Film transparente", "Fresas", "Friegasuelos", "Fuet", "Galletas", "Garbanzos", "Gel de ducha", "Guantes de goma", "Hamburguesas", "Harina", "Huevos", "Infusiones", "Jabón de manos", "Jamón cocido", "Jamón serrano", "Ketchup", "Langostinos", "Laurel", "Lavavajillas a mano", "Leche", "Lechuga", "Lejía", "Lejía para ropa de color", "Lentejas", "Limones", "Limpiacristales", "Limpiador de baño (antical)", "Limpiador de lavadora", "Limpiador multiusos", "Limpiamáquinas lavavajillas", "Lomo de cerdo", "Lomo embuchado", "Lubina", "Macarrones", "Mandarinas", "Mantequilla", "Manzanas", "Maquinillas de afeitar", "Mayonesa", "Maíz dulce", "Mejillones", "Merluza", "Mermelada", "Miel", "Morcilla", "Mortadela", "Muslos de pollo", "Naranjas", "Nata para cocinar", "Natillas", "Orégano", "Palitos de surimi", "Pan de barra", "Pan de hamburguesa", "Pan de molde", "Pan integral", "Pan rallado", "Pan tostado", "Papel de aluminio", "Papel de cocina", "Papel higiénico", "Pasta de dientes", "Pastillas lavavajillas", "Pastillas para el WC", "Patatas", "Pañuelos de papel", "Pechuga de pavo", "Pechuga de pollo", "Pepino", "Peras", "Perejil", "Picos", "Pimentón", "Pimienta negra", "Pimiento rojo", "Pimiento verde", "Pimientos del piquillo", "Plátanos", "Queso curado", "Queso en lonchas", "Queso fresco", "Queso rallado", "Quitamanchas", "Recambio de fregona", "Sal", "Sal lavavajillas", "Salchichas", "Salchichón", "Salmón", "Sardinas en lata", "Seda dental", "Sobrasada", "Suavizante", "Tiritas", "Toallitas atrapacolor", "Toallitas húmedas", "Tomate frito", "Tomate triturado", "Tomates", "Tortillas de trigo", "Vinagre", "Yogures", "Zanahorias"]);

export interface Revision {
  id: string;
  /** Secciones revisadas: quedan exactamente como en LISTA. */
  secciones?: SeccionId[];
  /** Productos que cambian de nombre (conservan cantidad y si están en la lista). */
  renombrar?: [seccion: SeccionId, de: string[], a: string][];
}

/**
 * Revisiones de la lista hechas después de cargarla en la app. Se aplican una sola vez
 * a los datos guardados, sin tocar cantidades ni la lista de la compra.
 */
export const REVISIONES: Revision[] = [
  {
    id: "2026-12-16-edicion-alejandro",
    renombrar: [
      ["bano", ["Desodorante"], "Desodorante Alex"],
      ["limpieza", ["Limpiador de baño (antical)"], "Limpiador de baño antical"],
    ],
    secciones: [],
  },
  {
    id: "2026-12-16-revision-hasta-carne",
    secciones: ["bano", "limpieza", "lavadora", "conservas", "carne"],
    renombrar: [
      ["bano", ["Desodorante Alex", "Desodorante"], "Desodorante hombre"],
      ["bano", ["Maquinillas de afeitar"], "Cabezal venus morado afeitar"],
      ["bano", ["Colutorio"], "Colutorio Listerine morado"],
      ["bano", ["Tiritas"], "Tiritas / Compeed"],
      ["limpieza", ["Limpiador multiusos"], "Asevi multiusos spray"],
      ["limpieza", ["Desengrasante de cocina"], "Desengrasante de cocina KH7"],
      ["limpieza", ["Limpiador de baño antical", "Limpiador de baño (antical)"], "Cillit Bang Cal y Suciedad baños"],
      ["limpieza", ["Lavavajillas a mano"], "Fairy"],
      ["limpieza", ["Estropajos"], "Estropajos azules cocina"],
      ["limpieza", ["Bayetas"], "Bayetas microfibra"],
      ["limpieza", ["Pastillas para el WC"], "Desinfectante WC azul"],
      ["conservas", ["Aceite de girasol"], "Aceite de cocinar"],
      ["conservas", ["Sal"], "Sal fina"],
      ["conservas", ["Harina"], "Harina de trigo"],
      ["conservas", ["Arroz"], "Arroz SOS"],
      ["conservas", ["Macarrones"], "Rigatoni / Macarrones"],
      ["conservas", ["Espaguetis"], "Tagliatelle / Espaguetis"],
      ["conservas", ["Fideos"], "Fideos nº 0"],
      ["conservas", ["Atún en lata"], "Atún en lata en aceite"],
      ["conservas", ["Café"], "Café en grano Lavazza"],
      ["conservas", ["Cereales"], "Avena en copos gruesos integral"],
    ],
  },
];

export function aplicarRevision(productos: Producto[], r: Revision): Producto[] {
  let lista = productos;
  for (const [sec, des, a] of r.renombrar ?? []) {
    if (lista.some((p) => p.seccion === sec && p.nombre === a)) continue;
    const i = lista.findIndex((p) => p.seccion === sec && des.includes(p.nombre));
    if (i >= 0) lista = lista.map((p, j) => (j === i ? { ...p, nombre: a } : p));
  }
  const objetivo = despensaInicial().productos;
  for (const sec of r.secciones ?? []) {
    const queda = objetivo.filter((p) => p.seccion === sec);
    const nombres = new Set(queda.map((p) => p.nombre));
    // Quita lo de la lista original que ya no usáis
    lista = lista.filter((p) => p.seccion !== sec || nombres.has(p.nombre) || !NOMBRES_ORIGINALES.has(p.nombre));
    for (const q of queda) {
      const actual = lista.find((p) => p.seccion === sec && p.nombre === q.nombre);
      if (!actual) lista = [...lista, q];
      else if (actual.unidad !== q.unidad) lista = lista.map((p) => (p === actual ? { ...p, unidad: q.unidad } : p));
    }
  }
  return lista;
}
