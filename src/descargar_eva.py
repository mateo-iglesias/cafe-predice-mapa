"""Descarga las dos bases EVA completas, sin modificarlas, y anota la fuente.

Uso: python3 src/descargar_eva.py
Solo usa la biblioteca estándar de Python.
"""
import csv
import hashlib
import json
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent / "datos" / "originales"
SITIO = "https://www.datos.gov.co"
BASES = {"2pnw-mmge": "eva_2007_2018", "uejq-wxrr": "eva_2019_en_adelante"}


def leer_json(url):
    with urllib.request.urlopen(url, timeout=120) as r:
        return json.load(r)


def descargar(base):
    """Baja una base completa y devuelve su ficha para FUENTES.md."""
    codigo, carpeta = base
    info = leer_json(f"{SITIO}/api/views/{codigo}.json")
    esperadas = int(leer_json(
        f"{SITIO}/resource/{codigo}.json?$select=count(*)%20as%20n")[0]["n"])
    # $limit alto: sin él, la API solo entrega 1000 filas.
    url = f"{SITIO}/resource/{codigo}.csv?$limit={esperadas + 1000}&$order=:id"
    destino = RAIZ / carpeta / f"{codigo}.csv"
    destino.parent.mkdir(parents=True, exist_ok=True)
    temporal = destino.with_suffix(".parcial")
    huella = hashlib.sha256()
    with urllib.request.urlopen(url, timeout=300) as r, open(temporal, "wb") as f:
        while bloque := r.read(1 << 20):
            f.write(bloque)
            huella.update(bloque)
    with open(temporal, encoding="utf-8-sig", newline="") as f:
        filas = sum(1 for _ in csv.reader(f)) - 1
    if filas != esperadas:
        raise SystemExit(f"{codigo}: bajaron {filas} filas y el portal tiene {esperadas}")
    temporal.replace(destino)
    actualizada = datetime.fromtimestamp(info["rowsUpdatedAt"], timezone.utc)
    notas = [
        f"## {info['name']}", "",
        f"- Código: `{codigo}`",
        f"- Entidad: {info.get('attribution')}",
        f"- Página: {SITIO}/d/{codigo}",
        f"- Descarga: {url}",
        f"- Licencia: {info.get('license', {}).get('name')}",
        f"- Datos actualizados por la entidad: {actualizada:%Y-%m-%d}",
        f"- Descargado: {datetime.now(timezone.utc):%Y-%m-%d %H:%M} UTC",
        f"- Archivo: `{carpeta}/{codigo}.csv`, {filas} filas, {destino.stat().st_size} bytes",
        f"- Huella SHA-256: `{huella.hexdigest()}`", ""]
    print(f"{codigo}: {filas} filas, igual que el portal")
    return notas


def main():
    notas = ["# Fuentes de los datos originales", "",
             "Archivo generado por `src/descargar_eva.py`.", ""]
    with ThreadPoolExecutor() as grupo:  # las dos bases bajan a la vez
        for ficha in grupo.map(descargar, BASES.items()):
            notas += ficha
    (RAIZ / "FUENTES.md").write_text("\n".join(notas), encoding="utf-8")


if __name__ == "__main__":
    main()
