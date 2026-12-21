import { ChefHat, CloudOff, LogOut, Package, ShoppingBasket, UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { enLista } from "../shared/dominio";
import { Compra } from "./components/Compra";
import { Despensa } from "./components/Despensa";
import { Recetas } from "./components/Recetas";
import { Campo, Hoja, claseInput } from "./components/comunes";
import { entrar, ponerQuien, quien, salir, useCasa } from "./sync";

type Pestana = "despensa" | "compra" | "recetas";

const TITULOS: Record<Pestana, string> = { despensa: "Despensa", compra: "Lista de la compra", recetas: "Recetas" };

/** La pantalla va en la dirección (#compra, #recetas/id…) para que funcione el botón de atrás del móvil. */
function leerRuta(): { pestana: Pestana; resto: string[] } {
  const [p, ...resto] = location.hash.slice(1).split("/");
  return { pestana: p === "compra" || p === "recetas" ? p : "despensa", resto };
}

export default function App() {
  const { estado, conexion, pendientes } = useCasa();
  const [{ pestana, resto }, setRuta] = useState(leerRuta);
  const [menu, setMenu] = useState(false);
  const [nombre, setNombre] = useState(quien());

  useEffect(() => {
    const f = () => setRuta(leerRuta());
    addEventListener("popstate", f);
    return () => removeEventListener("popstate", f);
  }, []);

  if (conexion === "sin-sesion" || !nombre) {
    return <Entrar necesitaClave={conexion === "sin-sesion"} onListo={() => setNombre(quien())} />;
  }

  // El número del menú cuenta solo lo necesario.
  const faltan = estado ? estado.productos.filter((p) => enLista(p) && !p.opcional).length + estado.extras.filter((e) => !e.opcional).length : 0;
  const ir = (p: Pestana) => {
    history.replaceState(null, "", p === "despensa" ? "#" : `#${p}`);
    setRuta(leerRuta());
    scrollTo({ top: 0 });
  };

  return (
    <div className="mx-auto min-h-dvh max-w-xl">
      <header className="pt-seguro sticky top-0 z-20 bg-crema/95 backdrop-blur">
        <div className="flex items-center justify-between px-4 pt-3 pb-2">
          <h1 className="text-2xl font-black tracking-tight">
            <span aria-hidden>🏡 </span>
            {TITULOS[pestana]}
          </h1>
          <button type="button" onClick={() => setMenu(true)} aria-label="Cuenta" className="flex items-center gap-1.5 rounded-full bg-papel px-3 py-2 text-sm font-bold text-suave border border-borde">
            <UserRound className="size-4" /> {nombre}
          </button>
        </div>
        {conexion === "sin-conexion" && (
          <p className="flex items-center gap-2 bg-miel-claro px-4 py-2 text-sm text-[#8a6418]">
            <CloudOff className="size-4 shrink-0" />
            Sin conexión{pendientes > 0 ? ` · ${pendientes} ${pendientes === 1 ? "cambio" : "cambios"} por enviar` : ""}. Se enviará solo al volver.
          </p>
        )}
      </header>

      <main className="px-4 pt-2 pb-32">
        {!estado ? (
          <p className="mt-16 text-center text-suave">{conexion === "sin-conexion" ? "Sin conexión. Abre la app con internet la primera vez." : "Cargando la despensa…"}</p>
        ) : pestana === "despensa" ? (
          <Despensa estado={estado} />
        ) : pestana === "recetas" ? (
          <Recetas estado={estado} ruta={resto} onRuta={() => setRuta(leerRuta())} />
        ) : (
          <Compra estado={estado} />
        )}
      </main>

      <nav className="pb-seguro fixed inset-x-0 bottom-0 z-40 border-t border-borde bg-papel/95 backdrop-blur">
        <div className="mx-auto flex max-w-xl">
          <BotonPestana activa={pestana === "despensa"} onClick={() => ir("despensa")} icono={<Package className="size-6" />} texto="Despensa" />
          <BotonPestana
            activa={pestana === "compra"}
            onClick={() => ir("compra")}
            icono={<ShoppingBasket className="size-6" />}
            texto="Compra"
            numero={faltan}
          />
          <BotonPestana activa={pestana === "recetas"} onClick={() => ir("recetas")} icono={<ChefHat className="size-6" />} texto="Recetas" />
        </div>
      </nav>

      {menu && (
        <Hoja titulo="Cuenta" onCerrar={() => setMenu(false)}>
          <CambiarNombre
            onGuardado={(n) => {
              setNombre(n);
              setMenu(false);
            }}
          />
          <button
            type="button"
            onClick={async () => {
              await salir();
              setMenu(false);
            }}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl border border-borde py-3 font-bold text-suave"
          >
            <LogOut className="size-4" /> Cerrar sesión en este móvil
          </button>
        </Hoja>
      )}
    </div>
  );
}

function BotonPestana({ activa, onClick, icono, texto, numero }: { activa: boolean; onClick: () => void; icono: React.ReactNode; texto: string; numero?: number }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={activa ? "page" : undefined}
      className={`relative flex h-[68px] flex-1 flex-col items-center justify-center gap-0.5 text-sm font-bold ${activa ? "text-terracota" : "text-suave"}`}
    >
      <span className="relative">
        {icono}
        {!!numero && (
          <span className="absolute -top-2 -right-4 min-w-6 rounded-full bg-terracota px-1.5 text-center text-xs leading-5 font-extrabold text-white">{numero}</span>
        )}
      </span>
      {texto}
    </button>
  );
}

function CambiarNombre({ onGuardado }: { onGuardado: (n: string) => void }) {
  const [n, setN] = useState(quien());
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!n.trim()) return;
        ponerQuien(n);
        onGuardado(n.trim());
      }}
    >
      <Campo etiqueta="Tu nombre" ayuda="Aparece en los cambios que hagas, para saber quién apuntó qué.">
        <input className={claseInput} value={n} onChange={(e) => setN(e.target.value)} maxLength={40} />
      </Campo>
      <button type="submit" className="mt-4 w-full rounded-2xl bg-terracota py-3 font-extrabold text-white">
        Guardar
      </button>
    </form>
  );
}

function Entrar({ necesitaClave, onListo }: { necesitaClave: boolean; onListo: () => void }) {
  const [clave, setClave] = useState("");
  const [n, setN] = useState(quien());
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  return (
    <div className="flex min-h-dvh items-center justify-center px-6">
      <form
        className="w-full max-w-sm rounded-3xl border border-borde bg-papel p-6 shadow-sm"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!n.trim()) return setError("Escribe tu nombre");
          setError("");
          setEnviando(true);
          try {
            if (necesitaClave) await entrar(clave);
            ponerQuien(n);
            onListo();
          } catch (err) {
            setError((err as Error).message);
          } finally {
            setEnviando(false);
          }
        }}
      >
        <p className="text-center text-6xl" aria-hidden>
          🏡
        </p>
        <h1 className="mt-3 text-center text-2xl font-black">Nuestra casa</h1>
        <p className="mt-1 text-center text-suave">Despensa, lista de la compra y recetas</p>
        <Campo etiqueta="¿Quién eres?">
          <input className={claseInput} value={n} onChange={(e) => setN(e.target.value)} placeholder="Tu nombre" autoComplete="given-name" maxLength={40} />
        </Campo>
        {necesitaClave && (
          <Campo etiqueta="Clave de la casa" ayuda="La misma para los dos. Solo se pide una vez en cada móvil.">
            <input className={claseInput} type="password" value={clave} onChange={(e) => setClave(e.target.value)} autoComplete="current-password" />
          </Campo>
        )}
        {error && <p className="mt-3 font-bold text-terracota">{error}</p>}
        <button type="submit" disabled={enviando} className="mt-6 w-full rounded-2xl bg-terracota py-4 text-lg font-extrabold text-white disabled:opacity-60">
          {enviando ? "Entrando…" : "Entrar"}
        </button>
      </form>
    </div>
  );
}
