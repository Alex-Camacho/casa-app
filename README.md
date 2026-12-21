# 🏡 Nuestra casa

App para el móvil o la tablet (se instala en la pantalla de inicio) para llevar la
**despensa**, la **lista de la compra** y las **recetas** de casa entre dos personas, con los cambios
al instante en los dos móviles.

## Qué hace

- **Despensa por secciones**: baño, limpieza, lavadora y lavavajillas, conservas y no
  perecederos, carne, pescado, fruta y verduras, pan, lácteos y huevos, embutidos y chacinas.
  Viene con una lista típica para editar (nombre, sección, unidad, cantidad y mínimo).
- **Stock con cantidades**: botones − y + en cada producto, y **No queda** para ponerlo a 0.
- **Lista de la compra automática**: un producto pasa solo a la lista cuando queda su
  mínimo o menos (por defecto, cuando no queda). También se puede apuntar a mano con el carrito.
- **Necesario u opcional**: lo que se compra solo de vez en cuando se marca como opcional (tocando su
  nombre en la lista o al editarlo en la despensa) y sale en un bloque aparte, plegado, al final de la
  lista. Se recuerda para las próximas compras. Mientras no se diga otra cosa, todo es necesario.
- **En la tienda**: se marca lo que va al carro, se elige cuántos comprar y, al pulsar
  **Terminar compra**, lo marcado se suma a la despensa y sale de la lista.
- **Cosas sueltas** en la lista que no están en la despensa (p. ej. "Velas de cumpleaños").
- **Compartir** la lista por WhatsApp u otra app.
- **Sin cobertura** (p. ej. en el súper) sigue funcionando: los cambios se guardan en el móvil
  y se envían solos al volver la conexión.
- **Recetas** con raciones, ingredientes y elaboración. Cada ingrediente se une a un producto de la
  despensa y, al abrir la receta, se ve qué falta. Solo se mira si queda algo del producto, no si la
  cantidad alcanza. Lo que no está en la despensa sale como «por comprobar» y se puede apuntar en la lista.
  Los ingredientes opcionales no cuentan como que falten.

## Cómo está hecha

| Pieza | Elección |
|-------|----------|
| Interfaz | React + TypeScript + Tailwind, fuente Nunito servida desde la propia app |
| Servidor | Un Cloudflare Worker (`src/worker/index.ts`) |
| Datos y tiempo real | Un Durable Object `Casa` guarda los datos y los reparte por WebSocket a los móviles conectados |
| Acceso | Una **clave de la casa** compartida (secreto `CLAVE_CASA`); se pide una vez por móvil y queda una cookie de un año |
| Instalable | `public/manifest.webmanifest` + `public/sw.js` (guarda la app para abrirla sin conexión) |

Las reglas de la despensa (qué pasa con cada botón) están en `src/shared/dominio.ts` y la
lista inicial en `src/shared/inicial.ts`. La lista inicial solo se carga la primera vez.

## Probar en el ordenador

```bash
npm install
cp .dev.vars.example .dev.vars   # y pon una clave cualquiera
npm run dev                      # http://localhost:5173
```

## Publicar

Se publica sola en Cloudflare con cada cambio en `main` (`.github/workflows/publicar.yml`)
cuando el repositorio tiene estos secretos en GitHub → Settings → Secrets and variables → Actions:

1. `CLOUDFLARE_API_TOKEN`: en Cloudflare → My Profile → API Tokens → Create Token →
   plantilla **Edit Cloudflare Workers**.
2. `CLOUDFLARE_ACCOUNT_ID`: aparece en la página principal de Workers de Cloudflare.
3. `CLAVE_CASA`: la clave que pediréis al entrar.

La app está en **https://casa.suapcordoba.workers.dev** (Worker `casa`, independiente de SUAP).
