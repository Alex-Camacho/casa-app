import { Minus, Plus, X } from "lucide-react";
import { useEffect, type ReactNode } from "react";

export function formato(n: number) {
  return Number.isInteger(n) ? String(n) : n.toLocaleString("es-ES", { maximumFractionDigits: 2 });
}

/** − número + con botones grandes. */
export function Contador({
  valor,
  onCambio,
  min = 0,
  tono = "normal",
  etiqueta,
}: {
  valor: number;
  onCambio: (delta: number) => void;
  min?: number;
  tono?: "normal" | "alerta";
  etiqueta: string;
}) {
  return (
    <div className="flex items-center gap-1" role="group" aria-label={etiqueta}>
      <button
        type="button"
        aria-label={`Quitar uno de ${etiqueta}`}
        disabled={valor <= min}
        onClick={() => onCambio(-1)}
        className="grid size-10 place-items-center rounded-full border border-borde bg-papel text-suave active:scale-95 disabled:opacity-40"
      >
        <Minus className="size-4" />
      </button>
      <span
        className={`min-w-9 text-center text-lg font-extrabold tabular-nums ${tono === "alerta" ? "text-terracota" : ""}`}
        aria-live="polite"
      >
        {formato(valor)}
      </span>
      <button
        type="button"
        aria-label={`Añadir uno a ${etiqueta}`}
        onClick={() => onCambio(1)}
        className="grid size-10 place-items-center rounded-full border border-borde bg-papel text-suave active:scale-95"
      >
        <Plus className="size-4" />
      </button>
    </div>
  );
}

/** Panel que sube desde abajo. */
export function Hoja({ titulo, onCerrar, children }: { titulo: string; onCerrar: () => void; children: ReactNode }) {
  useEffect(() => {
    const f = (e: KeyboardEvent) => e.key === "Escape" && onCerrar();
    addEventListener("keydown", f);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      removeEventListener("keydown", f);
      document.body.style.overflow = prev;
    };
  }, [onCerrar]);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-tinta/30" onClick={onCerrar}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        onClick={(e) => e.stopPropagation()}
        className="pb-seguro max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-t-3xl bg-papel shadow-xl"
      >
        <div className="sticky top-0 flex items-center justify-between bg-papel px-5 pt-4 pb-2">
          <h2 className="text-xl font-extrabold">{titulo}</h2>
          <button type="button" onClick={onCerrar} aria-label="Cerrar" className="grid size-10 place-items-center rounded-full bg-crema">
            <X className="size-5" />
          </button>
        </div>
        <div className="px-5 pb-6">{children}</div>
      </div>
    </div>
  );
}

export function Campo({ etiqueta, ayuda, children }: { etiqueta: string; ayuda?: string; children: ReactNode }) {
  return (
    <label className="mt-4 block">
      <span className="mb-1 block text-sm font-bold text-suave">{etiqueta}</span>
      {children}
      {ayuda && <span className="mt-1 block text-sm text-suave">{ayuda}</span>}
    </label>
  );
}

/** Elegir si algo es de la compra básica o solo de vez en cuando. */
export function Prioridad({ opcional, onCambio }: { opcional: boolean; onCambio: (opcional: boolean) => void }) {
  return (
    <div role="group" aria-label="Necesario u opcional" className="grid grid-cols-2 gap-1 rounded-2xl bg-crema p-1">
      {[false, true].map((v) => (
        <button
          key={String(v)}
          type="button"
          aria-pressed={opcional === v}
          onClick={() => onCambio(v)}
          className={`rounded-xl py-2.5 font-bold ${opcional === v ? "bg-white text-terracota shadow-sm" : "text-suave"}`}
        >
          {v ? "Opcional" : "Necesario"}
        </button>
      ))}
    </div>
  );
}

export const claseInput =
  "w-full rounded-2xl border border-borde bg-white px-4 py-3 outline-none focus:border-terracota focus:ring-2 focus:ring-terracota/20";

export const UNIDADES = ["uds", "paquetes", "botes", "latas", "briks", "botellas", "rollos", "cajas", "bolsas", "bandejas", "kg", "docenas", "barras"];

export function haceCuanto(ms: number) {
  const s = Math.round((Date.now() - ms) / 1000);
  if (s < 60) return "ahora mismo";
  const m = Math.round(s / 60);
  if (m < 60) return `hace ${m} min`;
  const h = Math.round(m / 60);
  if (h < 24) return `hace ${h} h`;
  return new Date(ms).toLocaleDateString("es-ES", { day: "numeric", month: "short" });
}
