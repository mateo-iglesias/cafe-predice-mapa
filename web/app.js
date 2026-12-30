"use strict";
(() => {
  const { mun, factor, anios, dudosos, total, total27 } = window.DATOS;
  const $ = (id) => document.getElementById(id);
  const GRANO = "#74401f", CLARO = "#dcb68a", CEREZA = "#c0273d", ROSA = "#e3a0a9", SIN = "#e7e6e4";
  const TRAMOS = [[3000, "#3a1a0d", "más de 3.000"], [1000, "#74401f", "1.000 a 3.000"],
    [300, "#aa6c38", "300 a 1.000"], [50, "#d39d62", "50 a 300"], [0, "#f0cf9a", "menos de 50"]];
  const ESCENARIOS = [["nino_fuerte", "Niño fuerte"], ["nino_debil", "Niño débil"], ["normal", "Año normal"], ["nina", "La Niña"]];
  let escenario = "nino_fuerte", elegido = null;

  const num = (v) => v.toLocaleString("es-CO", { maximumFractionDigits: v < 10 ? 1 : 0, useGrouping: "always" });
  const ton = (v) => `${num(v)} t`;
  const dec = (v) => v.toLocaleString("es-CO", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const color = (c) => mun[c] ? TRAMOS.find(([min]) => mun[c].e[escenario][1] >= min)[1] : SIN;
  const texto = (s) => { const d = document.createElement("i"); d.textContent = s; return d.innerHTML; };

  const mapa = L.map("mapa", { preferCanvas: true, minZoom: 5, maxZoom: 11, zoomSnap: 0.25, attributionControl: false, zoomControl: false, scrollWheelZoom: false });
  // La rueda del ratón solo acerca después de tocar el mapa: así no atrapa a quien baja por la página.
  mapa.on("focus", () => mapa.scrollWheelZoom.enable()).on("blur", () => mapa.scrollWheelZoom.disable());
  L.control.zoom({ position: "topright", zoomInTitle: "Acercar", zoomOutTitle: "Alejar" }).addTo(mapa);
  const base = (f) => ({ fillColor: color(f.properties.c), fillOpacity: 1, color: "#fff", weight: 0.6 });
  const capas = {};
  const capa = L.geoJSON(window.MAPA, {
    style: base,
    onEachFeature: (f, l) => {
      const { c, n, d } = f.properties, m = mun[c];
      capas[c] = l;
      l.bindTooltip(() => `<b>${texto(m ? m.n : n)}</b>, ${texto(m ? m.d : d)}<br>${m ? `${ton(m.e[escenario][1])} en 2027<br>Riesgo ante El Niño: ${m.r}` : "Sin pronóstico"}`, { sticky: true });
      l.on("click", () => elegir(c, false));
    },
  }).addTo(mapa);
  const borde = L.layerGroup().addTo(mapa);
  const encuadrar = () => mapa.fitBounds([[0.9, -78.2], [11.2, -71.8]]);
  encuadrar();

  function elegir(c, acercar) {
    elegido = c;
    // Borde blanco debajo del rojo: se distingue sobre los marrones oscuros.
    borde.clearLayers();
    for (const [color, weight] of [["#fff", 7], [CEREZA, 3.5]])
      borde.addLayer(L.geoJSON(capas[c].feature, { interactive: false, style: { color, weight, fill: false } }));
    if (acercar) mapa.fitBounds(capas[c].getBounds(), { maxZoom: 9, padding: [60, 60] });
    pintar();
    $("panel").scrollTop = 0;
    if (matchMedia("(max-width: 820px)").matches) $("inicio").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  }

  function grafica(m) {
    const W = 360, H = 150, abajo = 128, paso = W / (anios.length + 2), ancho = Math.min(18, paso - 5), e = m.e[escenario];
    const tope = Math.max(...m.h.filter((v) => v !== null), ...ESCENARIOS.map(([s]) => m.e[s][2])) || 1, y = (v) => abajo - (v / tope) * 108;
    const barra = (i, v, c, t) => v === null ? "" :
      `<rect x="${i * paso + (paso - ancho) / 2}" y="${y(v)}" width="${ancho}" height="${Math.max(abajo - y(v), 0.5)}" rx="2" fill="${c}"><title>${t}: ${ton(v)}</title></rect>`;
    const k = anios.length + 1, cx = k * paso + paso / 2;
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Producción de 2013 a 2025, estimado de 2026 y pronóstico de 2027">
      <line x1="0" x2="${W}" y1="${abajo}" y2="${abajo}" stroke="#b7a08d"/>
      ${anios.map((a, i) => barra(i, m.h[i], dudosos.includes(a) ? CLARO : GRANO, a)).join("")}
      ${barra(k - 1, m.p[1], ROSA, "2026, estimado")}${barra(k, e[1], CEREZA, "2027, pronóstico")}
      <path d="M${cx} ${y(e[2])}V${y(e[0])}M${cx - 5} ${y(e[2])}h10M${cx - 5} ${y(e[0])}h10" stroke="#2b1a12" stroke-width="1.5" fill="none"/>
      ${[0, 4, 8, k].map((i) => `<text x="${i * paso + paso / 2}" y="144" text-anchor="middle">${anios[i] || 2027}</text>`).join("")}
      <text x="0" y="11">Tope: ${ton(tope)}</text></svg>
      <p class="clave"><span><i style="background:${GRANO}"></i>dato oficial</span><span><i style="background:${CLARO}"></i>dato oficial dudoso</span><span><i style="background:${CEREZA}"></i>pronóstico 2027 y su rango</span><span><i style="background:${ROSA}"></i>2026, estimado</span></p>`;
  }

  const nombreE = () => ESCENARIOS.find(([k]) => k === escenario)[1];
  const cambioE = (m) => { const c = Math.round(100 * (m.f[escenario] - 1)); return `${c > 0 ? "+" : c < 0 ? "−" : ""}${Math.abs(c)} %`; };
  const botones = () => `<p class="si">Si en 2027 hay…</p><div class="botones">${ESCENARIOS.map(([k, t]) =>
    `<button type="button" data-e="${k}" aria-pressed="${k === escenario}">${t}</button>`).join("")}</div>`;
  const INDICE = '<p class="nota">Lo más probable hoy es Niño fuerte: el índice de septiembre a noviembre de 2026 fue 2,15.</p>';

  // Regla de Cenicafé (Avance Técnico 445): altitud y meses secos. Ver src/riesgo_nino.py.
  const RIESGO = {
    mayor: "Es zona baja y con varios meses secos seguidos. Con Niño fuerte se calcula una baja de 10 %.",
    medio: "No cumple del todo las condiciones de daño ni las de beneficio. Con El Niño no se suma ni se resta.",
    menor: "Es zona alta y sin sequía larga. Con El Niño la cosecha podría subir.",
  };
  const riesgo = (m) => `<div class="riesgo ${m.r}"><b>Riesgo ante El Niño: ${m.r}</b>
    <p>${RIESGO[m.r]}</p><p class="nota">Altitud cafetera media: ${num(m.alt)} m. Meses secos seguidos en un año normal: ${m.sec}. Es una guía, no una medición. <a href="#nino">Ver por qué</a></p></div>`;

  function ejemplo(m) {
    $("ejemplo-titulo").textContent = `La cuenta de 2027, con el ejemplo de ${m.n}`;
    $("ejemplo").innerHTML = `<div><b>${dec(m.b)} t/ha</b><span>promedio de 2024, 2025 y el estimado de 2026</span></div><em>→</em>
      <div><b>${cambioE(m)}</b><span>ajuste por el clima (${nombreE()}): queda en ${dec(m.b * m.f[escenario])} t/ha</span></div><em>×</em>
      <div><b>${num(m.area)} ha</b><span>área cosechada en 2025</span></div><em>=</em>
      <div><b>${ton(m.e[escenario][1])}</b><span>cosecha esperada en 2027</span></div>`;
  }

  function pintar() {
    const p = $("panel"), m = mun[elegido];
    ejemplo(m || mun["41551"]); // Pitalito, la cosecha más grande
    if (!elegido) {
      p.innerHTML = `<h2>Colombia</h2><p class="grande">${num(total27[escenario])} <small>toneladas esperadas en 2027</small></p>
        <p class="nota">Suma de ${Object.keys(mun).length} municipios, en café verde.</p>
        ${botones()}${INDICE}
        <p class="aviso"><b>El Niño no afecta igual a todos.</b> Al elegirlo, unos municipios suben, otros bajan y otros quedan igual. Toca uno para ver su riesgo. <a href="#nino">Ver por qué</a></p>
        <section><h3>Las cinco cosechas más grandes</h3><dl>${Object.values(mun).sort((a, b) => b.e[escenario][1] - a.e[escenario][1]).slice(0, 5)
          .map((x) => `<dt>${texto(x.n)}, ${texto(x.d)}</dt><dd>${ton(x.e[escenario][1])}</dd>`).join("")}</dl></section>
        <section><h3>¿Y 2026?</h3><p>Se estiman ${ton(total)}, con datos hasta agosto. La cifra oficial por municipio todavía no existe.</p></section>
        <section><p>Toca un municipio en el mapa, o búscalo por su nombre, para ver su cosecha esperada, su rango y su historia.</p></section>`;
      return;
    }
    if (!m) {
      const f = capas[elegido].feature.properties;
      p.innerHTML = `<h2>${texto(f.n)}</h2><p class="depto">${texto(f.d)}</p><section><p>No hay pronóstico: no tiene datos recientes suficientes de café.</p></section>`;
      return;
    }
    const e = m.e[escenario];
    p.innerHTML = `<h2>${texto(m.n)}</h2><p class="depto">${texto(m.d)}</p>
      <p class="grande">${num(e[1])} <small>toneladas en 2027</small></p>
      <p>Rango: de ${num(e[0])} a ${ton(e[2])}</p>
      ${botones()}${INDICE}
      ${riesgo(m)}
      <section><h3>Qué influyó en el pronóstico de 2027</h3><dl>
        <dt>Rendimiento medio de 2024 a 2026</dt><dd>${dec(m.b)} t/ha</dd>
        <dt>Ajuste por el clima: ${nombreE()}</dt><dd>${cambioE(m)}</dd>
        <dt>Rendimiento esperado</dt><dd>${dec(m.b * m.f[escenario])} t/ha</dd>
        <dt>Área cosechada en 2025</dt><dd>${num(m.area)} ha</dd></dl></section>
      <section><h3>¿Y 2026?</h3><p>Se estiman <b>${ton(m.p[1])}</b> (de ${num(m.p[0])} a ${num(m.p[2])}). La cifra oficial por municipio todavía no existe.</p></section>
      <section><h3>Cuánto falló antes</h3>${m.err === null ? "<p>No hay años suficientes para medirlo.</p>"
        : `<p><span class="valor">${m.err} %</span> de error medio en el rendimiento, a dos años</p><p class="nota">Medido en ${m.ne} ${m.ne === 1 ? "año" : "años"} con datos confiables.</p>`}</section>
      <section><h3>Producción por año</h3>${grafica(m)}</section>`;
  }
  $("panel").addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-e]");
    if (!b) return;
    escenario = b.dataset.e; capa.setStyle(base); pintar();
    $("panel").querySelector(`[data-e=${escenario}]`).focus({ preventScroll: true });
  });

  const plano = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  const nombres = Object.entries(mun).map(([c, m]) => [`${m.n}, ${m.d}`, c]).sort((a, b) => a[0].localeCompare(b[0], "es"));
  $("lista").innerHTML = nombres.map(([n]) => `<option value="${texto(n)}">`).join("");
  const buscar = (exacto) => {
    const q = plano($("buscar").value);
    if (!q) return;
    const r = nombres.find(([n]) => plano(n) === q) || (!exacto && nombres.find(([n]) => plano(n).startsWith(q)));
    $("buscar").setCustomValidity(r || exacto ? "" : "No encontré ese municipio cafetero.");
    if (r) { elegir(r[1], true); $("buscar").blur(); } else if (!exacto) $("buscar").reportValidity();
  };
  $("buscar").addEventListener("input", () => { $("buscar").setCustomValidity(""); buscar(true); });
  $("buscador").addEventListener("submit", (ev) => { ev.preventDefault(); $("buscar").setCustomValidity(""); buscar(false); });

  $("total-pais").textContent = num(total27.nino_fuerte);
  $("ajuste-pais").textContent = `${factor < 1 ? "−" : "+"}${Math.abs(Math.round(100 * (factor - 1)))} %`;
  $("leyenda").innerHTML = "<b>Toneladas en 2027</b>" + TRAMOS.map(([, c, t]) => `<div><i style="background:${c}"></i>${t}</div>`).join("")
    + '<div><i style="background:' + SIN + '"></i>sin pronóstico</div>';
  addEventListener("resize", () => { mapa.invalidateSize(); if (!elegido) encuadrar(); });
  pintar();
})();
