"use strict";
(() => {
  const { mun, factor, anios, dudosos, total } = window.DATOS;
  const $ = (id) => document.getElementById(id);
  const GRANO = "#74401f", CLARO = "#dcb68a", CEREZA = "#c0273d", SIN = "#e7e6e4";
  const TRAMOS = [[3000, "#3a1a0d", "más de 3.000"], [1000, "#74401f", "1.000 a 3.000"],
    [300, "#aa6c38", "300 a 1.000"], [50, "#d39d62", "50 a 300"], [0, "#f0cf9a", "menos de 50"]];
  const ESCENARIOS = [["nino_fuerte", "Niño fuerte"], ["nino_debil", "Niño débil"], ["normal", "Año normal"], ["nina", "La Niña"]];
  let escenario = "nino_fuerte", elegido = null;

  const num = (v) => v.toLocaleString("es-CO", { maximumFractionDigits: v < 10 ? 1 : 0, useGrouping: "always" });
  const ton = (v) => `${num(v)} t`;
  const dec = (v) => v.toLocaleString("es-CO", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const color = (c) => mun[c] ? TRAMOS.find(([min]) => mun[c].p[1] >= min)[1] : SIN;
  const texto = (s) => { const d = document.createElement("i"); d.textContent = s; return d.innerHTML; };

  const mapa = L.map("mapa", { preferCanvas: true, minZoom: 5, maxZoom: 11, zoomSnap: 0.25, attributionControl: false, zoomControl: false });
  L.control.zoom({ position: "topright", zoomInTitle: "Acercar", zoomOutTitle: "Alejar" }).addTo(mapa);
  const base = (f) => ({ fillColor: color(f.properties.c), fillOpacity: 1, color: "#fff", weight: 0.6 });
  const capas = {};
  const capa = L.geoJSON(window.MAPA, {
    style: base,
    onEachFeature: (f, l) => {
      const { c, n, d } = f.properties, m = mun[c];
      capas[c] = l;
      l.bindTooltip(`<b>${texto(m ? m.n : n)}</b>, ${texto(m ? m.d : d)}<br>${m ? ton(m.p[1]) : "Sin pronóstico"}`, { sticky: true });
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
    if (matchMedia("(max-width: 820px)").matches) document.querySelector("main").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  }

  function grafica(m) {
    const W = 360, H = 150, abajo = 128, paso = W / (anios.length + 1), ancho = Math.min(18, paso - 5);
    const tope = Math.max(...m.h.filter((v) => v !== null), m.p[2]) || 1, y = (v) => abajo - (v / tope) * 108;
    const barra = (i, v, c, t) => v === null ? "" :
      `<rect x="${i * paso + (paso - ancho) / 2}" y="${y(v)}" width="${ancho}" height="${Math.max(abajo - y(v), 0.5)}" rx="2" fill="${c}"><title>${t}: ${ton(v)}</title></rect>`;
    const k = anios.length, cx = k * paso + paso / 2;
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Producción de 2013 a 2025 y pronóstico de 2026">
      <line x1="0" x2="${W}" y1="${abajo}" y2="${abajo}" stroke="#b7a08d"/>
      ${anios.map((a, i) => barra(i, m.h[i], dudosos.includes(a) ? CLARO : GRANO, a)).join("")}
      ${barra(k, m.p[1], CEREZA, "2026, esperado")}
      <path d="M${cx} ${y(m.p[2])}V${y(m.p[0])}M${cx - 5} ${y(m.p[2])}h10M${cx - 5} ${y(m.p[0])}h10" stroke="#2b1a12" stroke-width="1.5" fill="none"/>
      ${[0, 4, 8, k].map((i) => `<text x="${i * paso + paso / 2}" y="144" text-anchor="middle">${anios[i] || 2026}</text>`).join("")}
      <text x="0" y="11">Máximo: ${ton(tope)}</text></svg>
      <p class="clave"><span><i style="background:${GRANO}"></i>dato oficial</span><span><i style="background:${CLARO}"></i>dato oficial dudoso</span><span><i style="background:${CEREZA}"></i>pronóstico y su rango</span></p>`;
  }

  function ejemplo(m) {
    const cambio = Math.round(100 * (factor - 1));
    $("ejemplo-titulo").textContent = `La cuenta, con el ejemplo de ${m.n}`;
    $("ejemplo").innerHTML = `<div><b>${dec(m.r3)} t/ha</b><span>promedio de sus últimos 3 años</span></div><em>→</em>
      <div><b>${cambio > 0 ? "+" : "−"}${Math.abs(cambio)} %</b><span>ajuste por cómo viene el país: queda en ${dec(m.r)} t/ha</span></div><em>×</em>
      <div><b>${num(m.area)} ha</b><span>área cosechada en 2025</span></div><em>=</em>
      <div><b>${ton(m.p[1])}</b><span>cosecha esperada en 2026</span></div>`;
  }

  function pintar() {
    const p = $("panel"), m = mun[elegido];
    ejemplo(m || mun["41551"]); // Pitalito, la cosecha más grande
    if (!elegido) {
      p.innerHTML = `<h2>Colombia</h2><p class="grande">${num(total)} <small>toneladas esperadas en 2026</small></p>
        <p class="nota">Suma de ${Object.keys(mun).length} municipios, en café verde.</p>
        <section><h3>Las cinco cosechas más grandes</h3><dl>${Object.values(mun).sort((a, b) => b.p[1] - a.p[1]).slice(0, 5)
          .map((x) => `<dt>${texto(x.n)}, ${texto(x.d)}</dt><dd>${ton(x.p[1])}</dd>`).join("")}</dl></section>
        <section><p>Toca un municipio en el mapa, o búscalo por su nombre, para ver su cosecha esperada, su rango y su historia.</p></section>`;
      return;
    }
    if (!m) {
      const f = capas[elegido].feature.properties;
      p.innerHTML = `<h2>${texto(f.n)}</h2><p class="depto">${texto(f.d)}</p><section><p>No hay pronóstico: no tiene datos recientes suficientes de café.</p></section>`;
      return;
    }
    const cambio = Math.round(100 * (factor - 1)), e = m.e[escenario];
    p.innerHTML = `<h2>${texto(m.n)}</h2><p class="depto">${texto(m.d)}</p>
      <p class="grande">${num(m.p[1])} <small>toneladas en 2026</small></p>
      <p>Rango: de ${num(m.p[0])} a ${ton(m.p[2])}</p>
      <section><h3>Si en 2027 hay…</h3>
        <div class="botones">${ESCENARIOS.map(([k, t]) => `<button type="button" data-e="${k}" aria-pressed="${k === escenario}">${t}</button>`).join("")}</div>
        <p class="valor">${ton(e[1])}</p><p>Rango: de ${num(e[0])} a ${ton(e[2])}</p>
        <p class="nota">El índice de septiembre a noviembre de 2026 (2,15) apunta a Niño fuerte. Este rango es menos seguro que el de 2026.</p><p class="aviso"><b>Es solo cantidad, con el promedio del país.</b> El Niño puede dañar la calidad y bajar la cosecha en zonas bajas o secas. <a href="#nino">Ver por qué</a></p></section>
      <section><h3>Qué influyó en el pronóstico de 2026</h3><dl>
        <dt>Rendimiento medio de los últimos 3 años</dt><dd>${dec(m.r3)} t/ha</dd>
        <dt>Ajuste por la producción del país</dt><dd>${cambio > 0 ? "+" : "−"}${Math.abs(cambio)} %</dd>
        <dt>Rendimiento esperado</dt><dd>${dec(m.r)} t/ha</dd>
        <dt>Área cosechada en 2025</dt><dd>${num(m.area)} ha</dd></dl></section>
      <section><h3>Cuánto falló antes</h3>${m.err === null ? "<p>No hay años suficientes para medirlo.</p>"
        : `<p><span class="valor">${m.err} %</span> de error medio en el rendimiento</p><p class="nota">Medido en ${m.ne} ${m.ne === 1 ? "año" : "años"} con datos confiables.</p>`}</section>
      <section><h3>Producción por año</h3>${grafica(m)}</section>`;
  }
  $("panel").addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-e]");
    if (!b) return;
    escenario = b.dataset.e; pintar();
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

  $("leyenda").innerHTML = "<b>Toneladas en 2026</b>" + TRAMOS.map(([, c, t]) => `<div><i style="background:${c}"></i>${t}</div>`).join("")
    + '<div><i style="background:' + SIN + '"></i>sin pronóstico</div>';
  addEventListener("resize", () => { mapa.invalidateSize(); if (!elegido) encuadrar(); });
  pintar();
})();
