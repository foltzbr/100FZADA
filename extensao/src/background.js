chrome.runtime.onMessage.addListener((message, sender, answer) => {
  if (message !== 'conferir-versao') return false;
  fetch(chrome.runtime.getURL('manifest.json'), { cache: 'no-store' })
    .then((file) => file.json())
    .then((disk) => {
      const changed = disk.version !== chrome.runtime.getManifest().version;
      answer({ reload: changed });
      if (changed) setTimeout(() => chrome.runtime.reload(), 300);
    })
    .catch(() => answer({ reload: false }));
  return true;
});
