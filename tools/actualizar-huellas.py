"""Recalcula las huellas SHA-256 de app.js, theme.js y styles.css en index.html:
los atributos integrity de cada archivo y las huellas de la política de seguridad (CSP).

EJECÚTALO DESPUÉS DE CADA CAMBIO EN app.js, theme.js o styles.css; si no, el navegador
bloqueará el archivo cambiado y la app no arrancará.

    python tools/actualizar-huellas.py              # actualiza index.html
    python tools/actualizar-huellas.py --comprobar  # solo comprueba (sale con 1 si no están al día)
"""
import base64, hashlib, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCRIPTS = ["theme.js", "app.js"]
STYLES = ["styles.css"]

def huella(nombre):
    with open(os.path.join(ROOT, nombre), "rb") as f:
        return "sha256-" + base64.b64encode(hashlib.sha256(f.read()).digest()).decode()

def calcular(html):
    for f in SCRIPTS:
        html, n = re.subn(r'<script src="%s"[^>]*></script>' % re.escape(f), f'<script src="{f}" integrity="{huella(f)}"></script>', html)
        if n != 1: sys.exit(f"No encuentro <script src=\"{f}\"> en index.html")
    for f in STYLES:
        html, n = re.subn(r'<link rel="stylesheet" href="%s"[^>]*>' % re.escape(f), f'<link rel="stylesheet" href="{f}" integrity="{huella(f)}">', html)
        if n != 1: sys.exit(f"No encuentro <link rel=\"stylesheet\" href=\"{f}\"> en index.html")
    src = "script-src 'self' " + " ".join(f"'{huella(f)}'" for f in SCRIPTS) + ";"
    html, n = re.subn(r"script-src [^;\"]*;", src, html)
    if n != 1: sys.exit("No encuentro script-src en la CSP de index.html")
    return html

if __name__ == "__main__":
    path = os.path.join(ROOT, "index.html")
    actual = open(path, encoding="utf-8").read()
    nuevo = calcular(actual)
    if "--comprobar" in sys.argv:
        if nuevo != actual:
            print("Las huellas de index.html NO están al día: ejecuta python tools/actualizar-huellas.py"); sys.exit(1)
        print("Huellas al día"); sys.exit(0)
    open(path, "w", encoding="utf-8").write(nuevo)
    print("Huellas actualizadas:", ", ".join(f"{f} {huella(f)[:20]}…" for f in SCRIPTS + STYLES))
