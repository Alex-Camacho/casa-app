// Recetas que nos ha pasado Alejandro para cargarlas en la app. Cada una se añade una sola vez
// a los datos guardados: si luego la editáis o la borráis, no vuelve a aparecer.
import type { Estado, Receta } from "./dominio";

interface RecetaParaCargar extends Pick<Receta, "id" | "nombre" | "raciones"> {
  /** [nombre, cantidad, producto de la despensa con el que se comprueba] */
  ingredientes: [nombre: string, cantidad: string, producto: string, opcional?: "opcional"][];
  pasos: string[];
}

export const RECETAS: RecetaParaCargar[] = [
  {
    id: "mambo-lentejas",
    nombre: "Lentejas (Mambo)",
    raciones: 4,
    ingredientes: [
      ["Lentejas pardinas", "300 g", "Lentejas"],
      ["Chorizo", "125 g", "Chorizo", "opcional"],
      ["Patata", "250 g", "Patatas de cocer"],
      ["Zanahoria", "100 g", "Zanahorias"],
      ["Tomate", "100 g", "Tomates pera"],
      ["Cebolla", "100 g", "Cebollas dulces"],
      ["Pimiento verde", "50 g", "Pimiento verde"],
      ["Ajo sin germen", "1", "Ajos"],
      ["Caldo de pollo o verduras", "1 l", "Caldo de pollo"],
      ["Aceite de oliva", "20 g", "Aceite de oliva"],
      ["Sal", "una pizca", "Sal fina"],
      ["Pimentón", "una pizca", "Pimentón"],
      ["Pimienta", "una pizca", "Pimienta negra"],
    ],
    pasos: [
      "Poner las lentejas a remojo 1 hora antes.",
      "Colocar las cuchillas en la jarra.",
      "Echar el tomate, la cebolla, el ajo sin germen, el pimiento y la zanahoria cortada a grosso modo. Tapar y cerrar el vaso medidor. Velocidad 6 · 0 °C · control Tª 0 · 6 segundos.",
      "Añadir el aceite de oliva. Tapar y cerrar el vaso medidor. Velocidad 1 · 120 °C · control Tª 10 · 5 minutos.",
      "Agregar el chorizo troceado (opcional), la patata chascada, las lentejas escurridas, el caldo y una pizca de sal, de pimentón y de pimienta. Tapar y cerrar el vaso medidor. Velocidad 0 · 100 °C · control Tª 8 · 50 minutos.",
      "Dejar reposar 15 minutos y servir.",
    ],
  },
];

export function cargarReceta(estado: Estado, r: RecetaParaCargar): Estado {
  if (estado.recetas.some((x) => x.id === r.id)) return estado;
  const receta: Receta = {
    id: r.id,
    nombre: r.nombre,
    raciones: r.raciones,
    ingredientes: r.ingredientes.map(([nombre, cantidad, producto, opcional], i) => ({
      id: `${r.id}-${i}`,
      nombre,
      cantidad,
      productoId: estado.productos.find((p) => p.nombre === producto)?.id ?? null,
      opcional: !!opcional,
    })),
    elaboracion: r.pasos.join("\n"),
  };
  return { ...estado, recetas: [...estado.recetas, receta] };
}
