// Sincronización con el servidor en tiempo real.
// Cada cambio se aplica al momento en el móvil y se envía al servidor; si no hay
// conexión, se guarda y se envía en cuanto vuelva. El servidor reparte el
// resultado a todos los móviles conectados.
import { useSyncExternalStore } from "react";
import { aplicar, completar, nuevoId, type Envio, type Estado, type Op, type Receta } from "../shared/dominio";

const K_BASE = "casa.base";
const K_PEND = "casa.pendientes";
const K_QUIEN = "casa.quien";
const K_BORRADOR = "casa.borradorReceta";

export type Conexion = "conectando" | "conectado" | "sin-conexion" | "sin-sesion";

interface Snapshot {
  estado: Estado | null;
  conexion: Conexion;
  pendientes: number;
}

function leer<T>(k: string, def: T): T {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : def;
  } catch {
    return def;
  }
}

const guardada = leer<Estado | null>(K_BASE, null);
let base: Estado | null = guardada && completar(guardada);
let pendientes: Envio[] = leer<Envio[]>(K_PEND, []);
let conexion: Conexion = "conectando";
let ws: WebSocket | null = null;
let reintento = 1000;
let temporizador: ReturnType<typeof setTimeout> | undefined;
let latido: ReturnType<typeof setInterval> | undefined;
let snapshot: Snapshot = calcular();
const oyentes = new Set<() => void>();

function calcular(): Snapshot {
  let estado = base;
  if (estado) for (const e of pendientes) estado = aplicar(estado, e);
  return { estado, conexion, pendientes: pendientes.length };
}

function avisar() {
  snapshot = calcular();
  oyentes.forEach((f) => f());
}

function guardar() {
  try {
    localStorage.setItem(K_BASE, JSON.stringify(base));
    localStorage.setItem(K_PEND, JSON.stringify(pendientes));
  } catch {
    /* almacenamiento lleno o bloqueado */
  }
}

function enviarPendientes() {
  if (ws?.readyState === WebSocket.OPEN && pendientes.length) {
    ws.send(JSON.stringify({ tipo: "ops", envios: pendientes }));
  }
}

function programarReconexion() {
  clearTimeout(temporizador);
  temporizador = setTimeout(conectar, reintento);
  reintento = Math.min(reintento * 2, 30000);
}

export function conectar() {
  clearTimeout(temporizador);
  if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) return;
  const url = new URL("/api/ws", location.href);
  url.protocol = location.protocol === "https:" ? "wss:" : "ws:";
  let abierto = false;
  const socket = new WebSocket(url);
  ws = socket;
  if (conexion !== "sin-conexion") conexion = "conectando";
  avisar();

  socket.onopen = () => {
    abierto = true;
    reintento = 1000;
    conexion = "conectado";
    avisar();
    enviarPendientes();
    clearInterval(latido);
    latido = setInterval(() => socket.readyState === WebSocket.OPEN && socket.send('{"tipo":"ping"}'), 25000);
  };

  socket.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.tipo !== "estado") return;
    base = completar(msg.estado);
    const hechos = new Set<string>(msg.hechos ?? []);
    if (hechos.size) pendientes = pendientes.filter((e) => !hechos.has(e.id));
    guardar();
    avisar();
  };

  socket.onclose = async () => {
    clearInterval(latido);
    if (ws !== socket) return;
    ws = null;
    if (!abierto) {
      // ¿No llegó a abrirse? Puede ser falta de sesión o falta de red.
      try {
        const r = await fetch("/api/sesion", { cache: "no-store" });
        const { ok } = await r.json();
        if (!ok) {
          conexion = "sin-sesion";
          avisar();
          return;
        }
      } catch {
        /* sin red */
      }
    }
    conexion = "sin-conexion";
    avisar();
    programarReconexion();
  };
}

/** Vuelve a conectar en cuanto el móvil recupera la red o se abre la app. */
export function iniciar() {
  conectar();
  addEventListener("online", () => {
    reintento = 1000;
    conectar();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      reintento = 1000;
      conectar();
    }
  });
}

export function hacer(op: Op) {
  pendientes = [...pendientes, { id: nuevoId(), por: quien(), op }];
  guardar();
  avisar();
  enviarPendientes();
}

/** Receta a medio escribir: se guarda en el móvil por si se cierra la app o se cambia a otra. */
export function leerBorrador(id: string): Receta | null {
  const b = leer<{ id: string; receta: Receta } | null>(K_BORRADOR, null);
  return b?.id === id ? b.receta : null;
}

export function guardarBorrador(id: string, receta: Receta | null) {
  try {
    if (receta) localStorage.setItem(K_BORRADOR, JSON.stringify({ id, receta }));
    else localStorage.removeItem(K_BORRADOR);
  } catch {
    /* almacenamiento lleno o bloqueado */
  }
}

export function useCasa() {
  return useSyncExternalStore(
    (f) => {
      oyentes.add(f);
      return () => oyentes.delete(f);
    },
    () => snapshot,
  );
}

export function quien() {
  return localStorage.getItem(K_QUIEN) ?? "";
}

export function ponerQuien(nombre: string) {
  localStorage.setItem(K_QUIEN, nombre.trim());
}

export async function entrar(clave: string) {
  const r = await fetch("/api/entrar", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ clave }),
  });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? "No se pudo entrar");
  conexion = "conectando";
  avisar();
  conectar();
}

export async function salir() {
  await fetch("/api/salir", { method: "POST" }).catch(() => {});
  ws?.close();
  ws = null;
  base = null;
  pendientes = [];
  localStorage.removeItem(K_BASE);
  localStorage.removeItem(K_PEND);
  localStorage.removeItem(K_BORRADOR);
  conexion = "sin-sesion";
  avisar();
}
