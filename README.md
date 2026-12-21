# Vacaciones

App web (PWA) para registrar, calcular y planificar vacaciones, asuntos particulares y permisos de la AGE.
Funciona en el móvil y en el ordenador, sin conexión, y se sincroniza mediante un Gist secreto y cifrado de GitHub.

Publicada en https://carlosmera10.github.io/vacaciones/

## Archivos

| Archivo | Qué es |
|---|---|
| `index.html` | Página (sin código dentro; incluye la política de seguridad CSP) |
| `app.js` | Toda la lógica de la app |
| `theme.js` | Protección contra iframes y tema claro/oscuro (se carga primero) |
| `styles.css` | Estilos |
| `sw.js` | Service worker (uso sin conexión). **Si cambias cualquier archivo, sube el número de `CACHE`** |
| `tools/actualizar-huellas.py` | Recalcula las huellas SHA-256 (integrity y CSP). **Ejecútalo después de cada cambio de código** |
| `tests/security_test.py` | Prueba automática de seguridad y de uso normal |
| `.github/workflows/seguridad.yml` | Ejecuta la prueba en GitHub en cada cambio |

## Seguridad

Todas las apps de `carlosmera10.github.io` comparten el mismo almacenamiento del navegador (localStorage,
IndexedDB y caché). Por eso esta app está hecha para no leer nada de las demás y para que un fallo suyo no
exponga sus secretos.

**Qué guarda y dónde**

| Dónde | Clave | Contenido |
|---|---|---|
| localStorage | `vacaciones_v1` | Tus permisos, festivos, teletrabajo y ajustes (no son secretos) |
| localStorage | `vacaciones_v1_ui` | Pestaña, año y tema elegidos |
| IndexedDB | `vacaciones_v1_sec` | Llave de cifrado **no extraíble** derivada de tu contraseña, token de GitHub **cifrado** con otra llave no extraíble, id del Gist |
| Caché | `vacaciones-vN` | Solo los archivos de la app (`/vacaciones/…`) |

- La **contraseña de cifrado no se guarda nunca**. Se usa para derivar una llave AES-256 (PBKDF2, 600.000 vueltas) que el navegador guarda sin permitir que nadie la lea ni la copie.
- La app **no lee ninguna clave de otras apps** (antes se ofrecía reutilizar el token de GitHub de otra app: eliminado).
- La versión antigua guardaba token y contraseña en `vacaciones_v1_sync`; al abrir la app con conexión se convierten y esa clave se borra.

**Conexiones**: solo `api.github.com` (con tu token, para la sincronización) y `gist.githubusercontent.com`
(sin token, para leer copias grandes). `datos.madrid.es` solo si pulsas «Traer … del Ayuntamiento» al importar festivos.
No usa librerías, tipografías ni código de terceros: todo está en este repositorio.

**Protecciones**
- Todo el texto (lo que escribes, copias importadas, datos sincronizados, archivos de festivos, texto pegado) se pinta como texto, nunca como HTML. Los enlaces solo pueden ser http, https o mailto.
- Las copias y los datos sincronizados se validan campo a campo; lo que no encaja se descarta.
- Política de seguridad (CSP) en `index.html`: solo se ejecutan `app.js` y `theme.js` (con sus huellas SHA-256), sin código en línea, y solo se conecta a los dominios de arriba. Los tres archivos propios llevan además `integrity`: si alguien los cambiara, el navegador no los cargaría.
- No funciona dentro de un iframe de otra web (protección contra clickjacking).
- Exportación a CSV: las celdas que empiezan por `=`, `+`, `-` o `@` llevan un apóstrofo para que Excel no las ejecute. Exportación ICS: los textos se escapan.
- El service worker solo guarda y sirve archivos de `/vacaciones/` en su propia caché.

**Token de GitHub**: crea uno solo para esta app, *fine-grained*, con caducidad y con el único permiso
«Gists: Read and write». Si lo pierdes o sospechas de él: github.com → foto → Settings → Developer settings →
Personal access tokens → Fine-grained tokens → el token → **Revoke**, y crea otro.

**Prueba automática**: `.github/workflows/seguridad.yml` ejecuta `tests/security_test.py` en cada cambio
(y a mano desde Actions → «Prueba de seguridad» → «Run workflow»). Deja en el navegador un token de Habitica
falso, secretos falsos de otras apps y una contraseña falsa de Vacaciones, y comprueba que la app no los lee,
no los guarda ni los envía. Además prueba XSS, CSV/ICS, iframes, service worker, sincronización con un GitHub
simulado, la migración de la versión antigua y el uso sin conexión. Para ejecutarla en tu ordenador:

```
pip install playwright
python -m playwright install chromium
python tests/security_test.py
```

**Al cambiar el código**
1. `python tools/actualizar-huellas.py` (si no, el navegador bloquea el archivo cambiado y la app no arranca).
2. Sube el número de `CACHE` en `sw.js` para que el móvil se actualice.
3. `python tests/security_test.py` en local y, tras publicar, comprueba que «Prueba de seguridad» sale en verde en Actions.

La prueba abre la app en su dirección real (`https://carlosmera10.github.io/vacaciones/`, sirviendo los archivos del repositorio) y repite los ataques dos veces: con la CSP desactivada (prueba la limpieza de datos por sí sola) y activada (prueba que bloquea el código metido a la fuerza y los envíos a otras webs).

**Riesgos que no se pueden eliminar desde la app**
- Todas las apps de `carlosmera10.github.io` comparten origen: si otra app tuviera un fallo, podría usar las llaves de esta mientras está abierta (aunque no copiarlas) y leer tus datos de vacaciones. La única separación completa es publicar cada app en un origen distinto.
- GitHub no permite limitar un token a un solo Gist: el token puede leer y cambiar todos tus Gists (los de las otras apps van cifrados con su propia contraseña).
- Extensiones del navegador o un móvil con virus pueden leer lo que se ve en pantalla y lo guardado; eso queda fuera del alcance de la app.
- GitHub Pages no permite cabeceras de seguridad propias; la CSP va en `<meta>`, que cubre casi todo salvo `frame-ancestors` (por eso la protección contra iframes se hace por código).
