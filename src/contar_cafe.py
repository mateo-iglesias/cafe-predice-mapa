"""Cuenta filas, municipios y años de café en cada base EVA original.

Uso: python3 src/contar_cafe.py
No corrige nada: la limpieza es la fase 2.
"""
import csv
import unicodedata
from collections import Counter, defaultdict
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent / "datos" / "originales"
# archivo: (columna municipio, área sembrada, área cosechada, producción)
BASES = {
    "eva_2007_2018/2pnw-mmge.csv":
        ("c_d_mun", "rea_sembrada_ha", "rea_cosechada_ha", "producci_n_t"),
    "eva_2019_en_adelante/uejq-wxrr.csv":
        ("c_digo_dane_municipio", "rea_sembrada", "rea_cosechada", "producci_n"),
}


def simple(texto):
    """Minúsculas y sin tildes, para comparar nombres."""
    plano = unicodedata.normalize("NFD", texto.strip().lower())
    return "".join(c for c in plano if unicodedata.category(c) != "Mn")


def numero(texto):
    return float(texto) if texto else 0.0


def main():
    conjuntos = []
    for archivo, (mun, sembrada, cosechada, produccion) in BASES.items():
        with open(RAIZ / archivo, encoding="utf-8-sig", newline="") as f:
            filas = list(csv.DictReader(f))
        parecidos = Counter(r["cultivo"] for r in filas if "caf" in simple(r["cultivo"]))
        cafe = [r for r in filas if simple(r["cultivo"]) == "cafe"]
        print(f"\n== {archivo}\nCultivos con 'caf' en el nombre: {dict(parecidos)}")
        print("Años de toda la base:", sorted({r["a_o"] for r in filas}))
        por_anio = defaultdict(list)
        for r in cafe:
            por_anio[int(r["a_o"])].append(r)
        print("año   filas  municipios  con_produccion  cosechada_ha  produccion_t")
        for anio, rs in sorted(por_anio.items()):
            print(anio, len(rs), len({r[mun].zfill(5) for r in rs}),
                  len({r[mun] for r in rs if numero(r[produccion]) > 0}),
                  round(sum(numero(r[cosechada]) for r in rs)),
                  round(sum(numero(r[produccion]) for r in rs)), sep="\t")
        todos = {r[mun].zfill(5) for r in cafe}
        con = {r[mun].zfill(5) for r in cafe if numero(r[produccion]) > 0}
        print(f"Filas de café: {len(cafe)}. Municipios: {len(todos)}. "
              f"Con producción alguna vez: {len(con)}. Códigos raros: "
              f"{[c for c in todos if len(c) != 5 or not c.isdigit()]}")
        claves = Counter((r[mun], r["a_o"], r["periodo"]) for r in cafe)
        print("Municipio-año-periodo repetidos:", sum(n > 1 for n in claves.values()),
              "| periodos:", dict(Counter(r["periodo"] for r in cafe)))
        completos = sum(len({int(r["a_o"]) for r in g}) == len(por_anio)
                        for g in agrupar(cafe, mun).values())
        print("Municipios con todos los años:", completos)
        conjuntos.append(todos)
    a, b = conjuntos
    print(f"\nEn las dos: {len(a & b)}. Solo en la primera: {len(a - b)}. "
          f"Solo en la segunda: {len(b - a)}. En total: {len(a | b)}")


def agrupar(filas, columna):
    grupos = defaultdict(list)
    for r in filas:
        grupos[r[columna]].append(r)
    return grupos


if __name__ == "__main__":
    main()
