"""Une las dos bases EVA de café y marca los datos dudosos. No borra filas.

Uso: .venv/bin/python src/limpiar.py
Salida: datos/procesados/cafe_municipio_anio.csv y calidad_por_anio.csv
"""
from pathlib import Path

import numpy as np
import pandas as pd

DATOS = Path(__file__).resolve().parent.parent / "datos"
COLUMNAS = {
    "eva_2007_2018/2pnw-mmge.csv": {
        "c_d_mun": "codigo", "municipio": "municipio", "departamento": "departamento",
        "a_o": "anio", "rea_sembrada_ha": "area_sembrada_ha",
        "rea_cosechada_ha": "area_cosechada_ha", "producci_n_t": "produccion_t",
        "rendimiento_t_ha": "rendimiento_t_ha"},
    "eva_2019_en_adelante/uejq-wxrr.csv": {
        "c_digo_dane_municipio": "codigo", "municipio": "municipio",
        "departamento": "departamento", "a_o": "anio", "rea_sembrada": "area_sembrada_ha",
        "rea_cosechada": "area_cosechada_ha", "producci_n": "produccion_t",
        "rendimiento": "rendimiento_t_ha"},
}
NUMEROS = ["area_sembrada_ha", "area_cosechada_ha", "produccion_t", "rendimiento_t_ha"]
# Ningún otro valor de las dos bases pasa de 3 t/ha; los que pasan de 4 son
# 11 filas de Cundinamarca en 2008, muy lejos de sus años vecinos.
MAXIMO_POSIBLE = 4.0
IGUAL = 0.005  # el rendimiento trae dos decimales


def cargar():
    partes = []
    for archivo, nombres in COLUMNAS.items():
        d = pd.read_csv(DATOS / "originales" / archivo, dtype=str)
        d = d[d["cultivo"].str.upper().isin(["CAFE", "CAFÉ"])]
        d = d[list(nombres)].rename(columns=nombres)
        d["base"] = archivo.split("/")[0]
        partes.append(d)
    d = pd.concat(partes, ignore_index=True)
    d["codigo"] = d["codigo"].str.zfill(5)
    d["anio"] = d["anio"].astype(int)
    d[NUMEROS] = d[NUMEROS].apply(pd.to_numeric)
    # Un solo nombre por código: el más reciente.
    for c in ("municipio", "departamento"):
        d[c] = d["codigo"].map(d.sort_values("anio").groupby("codigo")[c].last())
    return d.sort_values(["codigo", "anio"], ignore_index=True)


def marcar(d):
    y, cos = d["rendimiento_t_ha"], d["area_cosechada_ha"]
    sem, prod = d["area_sembrada_ha"], d["produccion_t"]
    d["m_duplicado"] = d.duplicated(["codigo", "anio"], keep=False)
    d["m_sin_cosecha"] = ~(y > 0)
    d["m_imposible"] = (y > MAXIMO_POSIBLE) | (d[NUMEROS] < 0).any(axis=1)
    d["m_cosecha_mayor_que_siembra"] = cos > sem + 0.01
    # ¿Cuadra producción / área? La base antigua redondea a enteros: se da ese margen.
    margen = np.where(d["anio"] < 2019, 0.5, 0.005)
    minimo = (prod - margen) / (cos + margen)
    maximo = (prod + margen) / (cos - margen).clip(lower=1e-9)
    d["m_no_cuadra"] = (y > 0) & ((y < minimo - 0.01) | (y > maximo + 0.01))

    previo = d.groupby("codigo")[["anio", *NUMEROS]].shift()
    seguido = previo["anio"] == d["anio"] - 1
    y0 = previo["rendimiento_t_ha"]
    validos = seguido & (y > 0) & (y0 > 0)
    d["m_rendimiento_repetido"] = validos & ((y - y0).abs() < IGUAL)
    d["m_fila_copiada"] = validos & (d[NUMEROS] == previo[NUMEROS]).all(axis=1)
    d["cambio"] = (y / y0).where(validos)
    d["m_salto_brusco"] = (d["cambio"] > 3) | (d["cambio"] < 1 / 3)
    d["apto"] = ~(d["m_sin_cosecha"] | d["m_imposible"] | d["m_duplicado"])
    return d


def por_anio(d):
    filas = []
    for anio, g in d.groupby("anio"):
        v = g.loc[g["rendimiento_t_ha"] > 0, "rendimiento_t_ha"]
        c = g["cambio"].dropna()
        filas.append({
            "anio": anio, "municipios": len(g), "aptos": int(g["apto"].sum()),
            "area_cosechada_ha": g["area_cosechada_ha"].sum(),
            "produccion_t": g["produccion_t"].sum(),
            "rendimiento_nacional": g["produccion_t"].sum() / g["area_cosechada_ha"].sum(),
            "rendimiento_mediana": v.median(),
            # % de municipios cubierto por los 10 rendimientos más comunes
            "pct_10_valores_comunes": 100 * v.value_counts().head(10).sum() / len(v),
            "pct_repetido": 100 * g["m_rendimiento_repetido"].sum() / len(c) if len(c) else np.nan,
            "cambio_mediano": c.median(),
            # % de municipios que cambió casi igual (a 2 puntos) que el municipio mediano
            "pct_mismo_cambio": 100 * ((c - c.median()).abs() < 0.02).mean() if len(c) else np.nan,
            **{m: int(g[m].sum()) for m in g if m.startswith("m_")}})
    return pd.DataFrame(filas)


def main():
    d = marcar(cargar())
    q = por_anio(d)
    salida = DATOS / "procesados"
    d.round(4).to_csv(salida / "cafe_municipio_anio.csv", index=False)
    q.round(3).to_csv(salida / "calidad_por_anio.csv", index=False)
    print(q.round(2).to_string(index=False))
    print(f"\n{len(d)} filas, {d['codigo'].nunique()} municipios, {d['apto'].sum()} filas aptas")
    print(d.filter(like="m_").sum().to_string())


if __name__ == "__main__":
    main()
