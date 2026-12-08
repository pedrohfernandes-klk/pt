(() => {
  'use strict';
  function abrirDestino() {
    let id;
    try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; }
    const alvo = document.getElementById(id);
    if (alvo?.matches('details.pt-intro-dialogo, details.pt-breve')) {
      alvo.open = true;
      requestAnimationFrame(() => alvo.scrollIntoView({block: 'start', behavior: 'instant'}));
    }
  }
  window.addEventListener('hashchange', abrirDestino);
  window.addEventListener('pageshow', abrirDestino);
  abrirDestino();
})();
