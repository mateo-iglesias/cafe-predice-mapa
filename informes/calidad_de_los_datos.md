# Informe de calidad de la cosecha

Datos: EVA 2007-2018 y EVA 2019-2025, solo café. 11.722 filas, 681 municipios.
Cálculos: `src/limpiar.py`.

**Rendimiento** = toneladas por hectárea cosechada (t/ha).

## Lo que está bien
- No hay municipios repetidos en un mismo año.
- Nunca se cosecha más área de la sembrada.
- Producción, área y rendimiento cuadran entre sí (salvo redondeo).
- Los 681 códigos de municipio existen en el mapa del DANE.

## Lo que se marcó
| Problema | Filas | Qué se hace |
|---|---|---|
| Sin cosecha o sin rendimiento | 84 | No se usan |
| Rendimiento imposible | 11 | No se usan. Son de Cundinamarca en 2008, unas 10 veces más altos que sus años vecinos |
| Rendimiento idéntico al año anterior | 1.281 | Se marcan |
| Fila completa copiada del año anterior | 163 | Se marcan (ya están entre las 1.281) |
| Cambio de más del triple, o a menos de un tercio | 173 | Se marcan |

Ninguna fila se borró. Quedan 11.627 aptas.

## ¿Las dos bases son comparables?
**El tipo de café, sí.** Una dice "verde" y la otra "pergamino", pero ambas coinciden
con la producción en café verde de la Federación (diferencia menor de 1 % en 2016, 2017,
2023 y 2024). La etiqueta de la base nueva parece equivocada. No se convierte nada.
Las cifras de la Federación se tomaron de notas de prensa.

**Corrección del 2026-12-27**, con la serie oficial completa de la Federación: la coincidencia
vale desde 2013 (diferencias de 0 a 5 %). Antes no: EVA reporta 9 % más en 2007 y entre 20 % y
51 % más de 2008 a 2012. Esos años son menos fiables de lo que se pensaba.

**El método, no se sabe.** Cambió la entidad, y el municipio típico subió 16 % de 2018
a 2019. No se puede separar cuánto es cosecha y cuánto es método. El modelo debe saber
de qué base viene cada dato.

## El problema más importante
En 2014, 2016, 2018, 2020, 2024 y 2025 más de la mitad de los municipios cambió casi el
mismo porcentaje. En 2016 fue el 100 %. En 2025, el 58 % repite el rendimiento de 2024.
Lo más probable es que esas cifras se calcularan a partir del año anterior y un total
nacional, en vez de observarse en cada municipio. Es una deducción nuestra, no algo
que diga la fuente.

Consecuencias:
1. En esos años, "igual que el año pasado" acierta con ventaja artificial, y el clima
   local casi no puede explicar nada.
2. El error se reportará por año, y separado: años con cambios variados y años con
   cambio parejo. No se quitarán filas sueltas repetidas, porque eso sesgaría la comparación.
3. 2025 no sirve como examen principal del modelo.
4. Para El Niño, 2016 y 2024 casi no traen señal por municipio. Eso limita la búsqueda
   de municipios que resisten.
