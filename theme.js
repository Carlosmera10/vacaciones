'use strict';
/* Se carga antes que nada.
   1) Protección contra que la app se abra dentro de otra web (clickjacking): GitHub Pages no permite
      enviar la cabecera frame-ancestors, así que se oculta la página si está dentro de un marco.
   2) Aplica el tema claro u oscuro antes de pintar (lee solo su propia clave). */
if (window.top !== window.self) {
  document.documentElement.style.display = 'none';
  try { window.top.location.replace(window.self.location.href); } catch (e) { /* bloqueado por el navegador: la página sigue oculta */ }
} else {
  try {
    var u = JSON.parse(localStorage.getItem('vacaciones_v1_ui') || '{}'), t = u && u.theme;
    if (t !== 'light' && t !== 'dark') t = window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    document.documentElement.dataset.theme = t;
  } catch (e) {}
}
