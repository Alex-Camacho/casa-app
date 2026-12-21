// Servidor: sirve la app y una pequeña API.
//  · POST /api/entrar  → comprueba la clave de la casa y deja una cookie de sesión.
//  · POST /api/salir   → borra la cookie.
//  · GET  /api/ws      → conexión en tiempo real con el Durable Object "Casa".
import { DurableObject } from "cloudflare:workers";
import { aplicar, completar, type Envio, type Estado } from "../shared/dominio";
import { REVISIONES, aplicarRevision, despensaInicial } from "../shared/inicial";
import { RECETAS, cargarReceta } from "../shared/recetas";

const COOKIE = "casa_sesion";
const UN_ANO = 60 * 60 * 24 * 365;

async function tokenDe(clave: string) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(clave), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const firma = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode("casa-app-sesion-v1"));
  return [...new Uint8Array(firma)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function iguales(a: string, b: string) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

function cookieDe(req: Request) {
  const c = req.headers.get("Cookie") ?? "";
  return c.split(/;\s*/).find((x) => x.startsWith(COOKIE + "="))?.slice(COOKIE.length + 1) ?? "";
}

async function conSesion(req: Request, env: Env) {
  if (!env.CLAVE_CASA) return false;
  return iguales(cookieDe(req), await tokenDe(env.CLAVE_CASA));
}

const json = (datos: unknown, status = 200, extra: HeadersInit = {}) =>
  new Response(JSON.stringify(datos), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...extra },
  });

export default {
  async fetch(req, env): Promise<Response> {
    const url = new URL(req.url);
    const seguro = url.protocol === "https:" ? "; Secure" : "";

    if (url.pathname === "/api/entrar" && req.method === "POST") {
      const { clave } = (await req.json().catch(() => ({}))) as { clave?: string };
      if (!env.CLAVE_CASA || typeof clave !== "string" || !iguales(clave.trim(), env.CLAVE_CASA)) {
        await new Promise((r) => setTimeout(r, 800)); // frena a quien pruebe claves a lo loco
        return json({ error: "Clave incorrecta" }, 401);
      }
      const token = await tokenDe(env.CLAVE_CASA);
      return json({ ok: true }, 200, {
        "Set-Cookie": `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${UN_ANO}${seguro}`,
      });
    }

    if (url.pathname === "/api/salir" && req.method === "POST") {
      return json({ ok: true }, 200, { "Set-Cookie": `${COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${seguro}` });
    }

    if (url.pathname === "/api/sesion") {
      return json({ ok: await conSesion(req, env) });
    }

    if (url.pathname === "/api/ws") {
      if (req.headers.get("Upgrade") !== "websocket") return json({ error: "Se esperaba WebSocket" }, 426);
      const origen = req.headers.get("Origin");
      if (origen && new URL(origen).host !== url.host) return json({ error: "Origen no permitido" }, 403);
      if (!(await conSesion(req, env))) return json({ error: "Sin sesión" }, 401);
      const stub = env.CASA.get(env.CASA.idFromName("casa"));
      return stub.fetch(req);
    }

    if (url.pathname.startsWith("/api/")) return json({ error: "No existe" }, 404);
    return env.ASSETS.fetch(req);
  },
} satisfies ExportedHandler<Env>;

/** Los datos de la casa. Hay uno solo; guarda el estado y avisa a todos los móviles conectados. */
export class Casa extends DurableObject<Env> {
  private estado: Estado | null = null;
  private version = 0;
  private vistos: string[] = [];

  private async cargar() {
    if (this.estado) return;
    const guardado = await this.ctx.storage.get<Estado>("estado");
    this.estado = guardado ? completar(guardado) : null;
    this.version = (await this.ctx.storage.get<number>("version")) ?? 0;
    this.vistos = (await this.ctx.storage.get<string[]>("vistos")) ?? [];
    if (!this.estado) {
      this.estado = despensaInicial();
      await this.ctx.storage.put({ estado: this.estado, version: 0, cambiosLista: REVISIONES.map((r) => r.id) });
    }
    // Revisiones de la lista que aún no se han aplicado a los datos guardados
    const hechas = (await this.ctx.storage.get<string[]>("cambiosLista")) ?? [];
    const pendientes = REVISIONES.filter((r) => !hechas.includes(r.id));
    if (pendientes.length) {
      let productos = this.estado.productos;
      for (const r of pendientes) productos = aplicarRevision(productos, r);
      this.estado = { ...this.estado, productos };
      this.version++;
      await this.ctx.storage.put({ estado: this.estado, version: this.version, cambiosLista: [...hechas, ...pendientes.map((r) => r.id)] });
    }
    // Recetas nuevas que aún no se han cargado
    const cargadas = (await this.ctx.storage.get<string[]>("recetasCargadas")) ?? [];
    const nuevas = RECETAS.filter((r) => !cargadas.includes(r.id));
    if (nuevas.length) {
      this.estado = nuevas.reduce(cargarReceta, this.estado);
      this.version++;
      await this.ctx.storage.put({ estado: this.estado, version: this.version, recetasCargadas: [...cargadas, ...nuevas.map((r) => r.id)] });
    }
  }

  private mensaje(hechos: string[] = []) {
    return JSON.stringify({ tipo: "estado", version: this.version, estado: this.estado, hechos });
  }

  async fetch(): Promise<Response> {
    await this.cargar();
    const par = new WebSocketPair();
    this.ctx.acceptWebSocket(par[1]);
    par[1].send(this.mensaje());
    return new Response(null, { status: 101, webSocket: par[0] });
  }

  async webSocketMessage(ws: WebSocket, datos: string | ArrayBuffer) {
    await this.cargar();
    let msg: { tipo?: string; envios?: Envio[] };
    try {
      msg = JSON.parse(typeof datos === "string" ? datos : new TextDecoder().decode(datos));
    } catch {
      return;
    }
    if (msg.tipo === "ping") return ws.send(JSON.stringify({ tipo: "pong" }));
    if (msg.tipo !== "ops" || !Array.isArray(msg.envios)) return;

    const hechos: string[] = [];
    let estado = this.estado!;
    for (const envio of msg.envios.slice(0, 500)) {
      if (!envio || typeof envio.id !== "string" || !envio.op) continue;
      hechos.push(envio.id);
      if (this.vistos.includes(envio.id)) continue; // ya aplicada (reenvío tras perder conexión)
      try {
        estado = aplicar(estado, { id: envio.id, por: String(envio.por ?? "").slice(0, 40), op: envio.op });
      } catch {
        /* operación mal formada: se ignora */
      }
      this.vistos.push(envio.id);
    }
    if (this.vistos.length > 2000) this.vistos = this.vistos.slice(-1000);
    if (estado !== this.estado) {
      this.estado = estado;
      this.version++;
      await this.ctx.storage.put({ estado, version: this.version, vistos: this.vistos });
    }
    const texto = this.mensaje(hechos);
    for (const otro of this.ctx.getWebSockets()) {
      try {
        otro.send(otro === ws ? texto : this.mensaje());
      } catch {
        /* conexión cerrada */
      }
    }
  }

  async webSocketClose(ws: WebSocket, code: number) {
    try {
      ws.close(code, "adiós");
    } catch {
      /* ya cerrada */
    }
  }
}
