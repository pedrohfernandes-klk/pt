(() => {
  'use strict';
  const stateKey = 'ptRegressoComparacao';

  function abrirDestino(event) {
    let id;
    try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; }
    const alvo = document.getElementById(id);
    if (!alvo?.matches('details.pt-intro-dialogo, details.pt-breve')) return;
    alvo.open = true;
    const anterior = history.state?.[stateKey];
    if (anterior?.id === id && alvo.matches('.pt-intro-dialogo')) {
      const resposta = alvo.querySelector(':scope > details');
      if (resposta) resposta.open = !!anterior.conferida;
      const ligacao = alvo.querySelectorAll('a.pt-intro-outra')[anterior.ligacao];
      if (ligacao && Number.isFinite(anterior.altura)) {
        requestAnimationFrame(() => {
          window.scrollBy({top: ligacao.getBoundingClientRect().top - anterior.altura, behavior: 'instant'});
          ligacao.focus({preventScroll: true});
        });
        return;
      }
    }
    if (!event?.persisted) {
      requestAnimationFrame(() => alvo.scrollIntoView({block: 'start', behavior: 'instant'}));
    }
  }

  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey ||
        event.shiftKey || event.altKey) return;
    const ligacao = event.target.closest('details.pt-intro-dialogo a.pt-intro-outra');
    if (!ligacao || ligacao.target === '_blank') return;
    const bloco = ligacao.closest('details.pt-intro-dialogo');
    const estado = {
      id: bloco.id,
      conferida: !!bloco.querySelector(':scope > details')?.open,
      ligacao: [...bloco.querySelectorAll('a.pt-intro-outra')].indexOf(ligacao),
      altura: ligacao.getBoundingClientRect().top
    };
    try { history.replaceState({...history.state, [stateKey]: estado}, ''); } catch {}
  });
  window.addEventListener('hashchange', abrirDestino);
  window.addEventListener('pageshow', abrirDestino);
  abrirDestino();
})();
