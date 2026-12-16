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
    "Desengrasante de cocina KH7", "Limpiador de baño antical", "Lavavajillas a mano",
    "Estropajos", "Bayetas", ["Papel de cocina", "rollos"], ["Bolsas de basura", "rollos"],
    ["Guantes de goma", "pares"], "Recambio de fregona", "Ambientador",
    ["Papel de aluminio", "rollos"], ["Film transparente", "rollos"], "Pastillas para el WC",
  ],
  lavadora: [
    "Detergente lavadora", "Suavizante", "Quitamanchas", ["Pastillas lavavajillas", "cajas"],
    ["Sal lavavajillas", "paquetes"], "Abrillantador", "Limpiador de lavadora",
    ["Toallitas atrapacolor", "cajas"], "Lejía para ropa de color", "Limpiamáquinas lavavajillas",
  ],
  conservas: [
    ["Aceite de oliva", "botellas"], ["Aceite de girasol", "botellas"], "Vinagre",
    ["Sal", "paquetes"], ["Azúcar", "kg"], ["Harina", "kg"], ["Arroz", "kg"],
    ["Macarrones", "paquetes"], ["Espaguetis", "paquetes"], ["Fideos", "paquetes"],
    ["Garbanzos", "paquetes"], ["Lentejas", "paquetes"], ["Alubias", "paquetes"],
    ["Atún en lata", "latas"], ["Sardinas en lata", "latas"], ["Tomate frito", "briks"],
    ["Tomate triturado", "botes"], ["Caldo de pollo", "briks"], "Pimentón", "Orégano",
    "Pimienta negra", "Comino", "Laurel", ["Café", "paquetes"], ["Infusiones", "cajas"],
    ["Cacao en polvo", "botes"], ["Galletas", "paquetes"], ["Cereales", "cajas"],
    ["Pan rallado", "paquetes"], ["Mayonesa", "botes"], ["Ketchup", "botes"],
    ["Aceitunas", "latas"], ["Pimientos del piquillo", "latas"], ["Maíz dulce", "latas"],
    ["Mermelada", "botes"], ["Miel", "botes"], ["Agua", "garrafas"],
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

/**
 * Cambios en la lista hechos después de cargarla en la app. Se aplican una sola vez
 * a los datos guardados, por nombre, sin tocar cantidades ni la lista de la compra.
 */
export const CAMBIOS_LISTA: {
  id: string;
  borrar?: string[];
  renombrar?: [de: string, a: string][];
  crear?: [nombre: string, seccion: SeccionId, unidad: string][];
}[] = [
  {
    id: "2026-12-16-edicion-alejandro",
    borrar: ["Cepillos de dientes"],
    renombrar: [
      ["Desodorante", "Desodorante Alex"],
      ["Limpiador de baño (antical)", "Limpiador de baño antical"],
    ],
  },
  {
    id: "2026-12-16-edicion-alejandro-2",
    borrar: ["Jabón de manos", "Bastoncillos", "Espuma de afeitar", "Seda dental", "Toallitas húmedas", "Lejía", "Limpiacristales"],
    renombrar: [
      ["Desodorante Alex", "Desodorante hombre"],
      ["Maquinillas de afeitar", "Cabezal venus morado afeitar"],
      ["Colutorio", "Colutorio Listerine morado"],
      ["Tiritas", "Tiritas / Compeed"],
      ["Limpiador multiusos", "Asevi multiusos spray"],
      ["Desengrasante de cocina", "Desengrasante de cocina KH7"],
    ],
    crear: [
      ["Desodorante mujer", "bano", "uds"],
      ["Tres brujas multiusos spray", "limpieza", "uds"],
      ["Volvone", "limpieza", "uds"],
    ],
  },
];
