const form = document.getElementById('ajustes');

chrome.storage.sync.get('ajustes').then(({ ajustes }) => {
  const a = { ...MPE_AJUSTES_BASE, ...ajustes };
  for (const input of form.elements) input.checked = !!a[input.name];
});

form.addEventListener('change', () => {
  const ajustes = {};
  for (const input of form.elements) ajustes[input.name] = input.checked;
  chrome.storage.sync.set({ ajustes });
});
