# Café Predice

Por **Mateo Iglesias**

Pronóstico de la cosecha de café de 636 municipios de Colombia, en un mapa web.

**Página:** [cosecha.escuelacafetera.com](https://cosecha.escuelacafetera.com)

![Portada de la página con la pregunta, tres cifras y el mapa](pagina.jpg)

Al tocar un municipio se ve su cosecha esperada en 2027, el rango probable, cómo cambia
con El Niño o La Niña, el estimado de 2026, qué influyó en el cálculo y cuánto falló el método en años pasados.

## Resultados
- **Cosecha esperada en 2027:** 816.528 toneladas de café verde si se confirma un Niño fuerte, 784.310 en
  un año normal y 713.661 con La Niña.
- **Estimado de 2026:** 732.822 toneladas, con datos hasta agosto. La cifra oficial por municipio aún no existe.
- **Error:** 17 % a un año y 21 % a dos años, en pruebas de 2016 a 2025. Si se cuentan solo los
  7 años con datos más confiables desde 2013, el error a un año sube a 21 %.
- **Rango:** debía acertar 80 de cada 100 veces. Acertó 85 a un año y 74 a dos años, así que el
  rango de 2027 se queda corto.

## Cómo se hizo
1. Se unieron las dos bases oficiales de cosecha (2007-2018 y 2019-2025) y se marcaron los datos
   dudosos. El detalle está en [el informe de calidad](informes/calidad_de_los_datos.md).
2. Se compararon métodos simples, LightGBM (muchos árboles de decisión pequeños que se corrigen
   entre sí) y una red neuronal pequeña, con datos de lluvia, temperatura, altitud y El Niño.
3. Cada año se pronosticó usando solo información anterior, como habría pasado en la realidad.
4. La regla para elegir se escribió antes de entrenar.

**La inteligencia artificial no cumplió la regla** en dos intentos. En el primero, LightGBM tuvo un
poco menos de error en toneladas (20,9 % contra 21,4 % en los años confiables), pero solo ganó 3 de
7 años. Las diferencias son pequeñas y pueden ser azar, así que se usa un método más simple: el promedio del rendimiento de 3 años, ajustado con la producción nacional.

## Lo que no se encontró
Se buscaron municipios que resistieran El Niño mejor que los demás. Salieron 33 candidatos, los
mismos que saldrían por azar, así que no se publica ninguna lista. No prueba que no existan: con
estos datos no se pueden ver.

## Límites
- En 2014, 2016, 2018, 2020, 2024 y 2025 más de la mitad de los municipios cambió casi lo mismo.
  Es probable que esas cifras se calcularan y no se observaran en cada lugar.
- El efecto de El Niño cambia según el riesgo del municipio, con una regla de Cenicafé (Avance Técnico 445)
  de altitud y meses secos: con Niño fuerte, -10 % en 60 municipios, 0 % en 408 y +11 % en 168. Los
  porcentajes son supuestos con cifras de todo el país, y los datos municipales no confirman la caída.
  Las columnas de El Niño en `pronostico_municipios.csv` son el cálculo nacional, antes de aplicar ese riesgo;
  la clase de cada municipio está en `riesgo_nino.csv`.
- Solo cuenta la cantidad de la cosecha siguiente: no incluye el suelo, la calidad, la broca ni la caída que
  suele venir un año después.
- No reemplaza el consejo de un técnico ni sirve para decidir créditos o ventas.

## Qué hay aquí
| Carpeta | Contenido |
|---|---|
| `web/` | La página completa. Se abre con `web/index.html`, sin internet |
| `datos/procesados/` | Cosecha limpia por municipio y año, y el pronóstico |
| `src/` | Descarga, conteo y limpieza de los datos de cosecha |
| `informes/` | Informe de calidad de los datos |

El código del modelo no está incluido.

Para repetir la limpieza hace falta Python 3 y `pandas`:

```bash
python3 src/descargar_eva.py
```

```bash
python3 src/limpiar.py
```

## Fuentes y licencias
- Cosecha: Evaluaciones Agropecuarias Municipales, [2007-2018](https://www.datos.gov.co/d/2pnw-mmge)
  (Ministerio de Agricultura) y [2019-2025](https://www.datos.gov.co/d/uejq-wxrr) (UPRA), con licencia
  [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.es). Los archivos de
  `datos/procesados/` son una versión modificada y se comparten con esa misma licencia.
- Producción nacional: [Federación Nacional de Cafeteros](https://federaciondecafeteros.org/estadisticas-cafeteras/).
- Lluvia: CHIRPS v3.0. Temperatura: NASA POWER. Altitud: SRTM v4.1 (CGIAR-CSI).
  El Niño: índice RONI de la NOAA. Mapa: DANE, MGN 2024.
- El mapa usa [Leaflet](https://leafletjs.com), con su propia licencia en `web/lib/`.

Hecho por Mateo Iglesias. Proyecto independiente, sin vínculo con las entidades que publican los datos.
