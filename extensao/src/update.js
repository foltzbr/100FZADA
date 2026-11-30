(function () {
  const runtime = globalThis.chrome?.runtime;
  if (!runtime?.sendMessage) return;

  const home = () => [...document.querySelectorAll('button')].some((b) => b.textContent.includes('Treinar contra bots'));
  let timer = null;
  function check() {
    if (!home()) return;
    try {
      runtime.sendMessage('conferir-versao', (reply) => {
        if (runtime.lastError || !reply?.reload) return;
        clearInterval(timer);
        setTimeout(() => location.reload(), 2500);
      });
    } catch {
      clearInterval(timer);
    }
  }
  timer = setInterval(check, 15000);
  setTimeout(check, 3000);
})();
