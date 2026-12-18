// Decisiones sobre los tramos que marca Movistar (StreamEvents / streamTracks), sin tocar la página.
// Cada tramo llega como { id, category, startTime, endTime, skippable } con los tiempos en milisegundos.
(function (raiz) {
  'use strict';

  // Solo se salta un tramo si se entra en él reproduciendo (o se empieza en su principio),
  // no si el usuario busca a mitad de él a propósito.
  const MARGEN_ENTRADA = 1.5;
  // No se salta si queda menos de esto: el salto no compensa.
  const MARGEN_FINAL = 0.5;

  function normalizarTramos(lista) {
    if (!Array.isArray(lista)) return [];
    const out = [];
    for (const t of lista) {
      if (!t || !Number.isFinite(t.startTime) || !Number.isFinite(t.endTime) || t.endTime <= t.startTime) continue;
      out.push({ id: String(t.id || ''), ini: t.startTime / 1000, fin: t.endTime / 1000, saltable: t.skippable === true });
    }
    return out;
  }

  function claveTramo(tr) {
    return tr.id + '@' + tr.ini;
  }

  function tramoASaltar(tramos, t, saltados) {
    for (const tr of tramos) {
      if (!tr.saltable || saltados.has(claveTramo(tr))) continue;
      if (t >= tr.ini && t - tr.ini < MARGEN_ENTRADA && t < tr.fin - MARGEN_FINAL) return tr;
    }
    return null;
  }

  function tramoCreditos(tramos) {
    return tramos.find(tr => tr.id === 'ClosingCredits') || null;
  }

  function enCreditos(tramos, t) {
    const c = tramoCreditos(tramos);
    return !!c && t >= c.ini && t < c.fin;
  }

  // Ciclo entre opciones. actual = índice de la opción activa, -1 si no hay ninguna.
  // conApagado añade un paso "ninguna" (-1) tras la última, como en los subtítulos.
  function siguienteEnCiclo(n, actual, conApagado) {
    if (n <= 0) return -1;
    if (conApagado) return actual + 1 >= n ? -1 : actual + 1;
    return (actual + 1) % n;
  }

  const api = { normalizarTramos, claveTramo, tramoASaltar, tramoCreditos, enCreditos, siguienteEnCiclo };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else raiz.MPE_logica = api;
})(globalThis);
