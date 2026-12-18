// Corre en el mundo aislado de la extensión: lee y guarda en chrome.storage y se lo pasa a src/pagina.js.
// Los datos viajan como texto JSON porque los objetos no cruzan bien entre mundos.
(function () {
  'use strict';
  let estado = null;

  const enviar = () => document.dispatchEvent(new CustomEvent('mpe:estado', { detail: JSON.stringify(estado) }));

  Promise.all([chrome.storage.sync.get('ajustes'), chrome.storage.local.get('prefs')]).then(([s, l]) => {
    estado = { ajustes: { ...MPE_AJUSTES_BASE, ...s.ajustes }, prefs: l.prefs || {} };
    enviar();
  });

  document.addEventListener('mpe:pedir', () => { if (estado) enviar(); });

  document.addEventListener('mpe:guardar', e => {
    let cambio;
    try { cambio = JSON.parse(e.detail); } catch { return; }
    if (!estado || !cambio || typeof cambio !== 'object') return;
    estado.prefs = { ...estado.prefs, ...cambio };
    chrome.storage.local.set({ prefs: estado.prefs });
  });

  chrome.storage.onChanged.addListener((cambios, zona) => {
    if (zona !== 'sync' || !cambios.ajustes || !estado) return;
    estado.ajustes = { ...MPE_AJUSTES_BASE, ...cambios.ajustes.newValue };
    enviar();
  });
})();
