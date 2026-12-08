// Uma mudança de leitor, de etapa ou de unidade termina a reprodução anterior.
(() => {
  'use strict';
  document.documentElement.classList.add('video-disponivel');
  let ativo = null;
  function fechar() {
    if (!ativo) return;
    const anterior = document.activeElement;
    const leitor = ativo;
    ativo = null;
    leitor.querySelector('[data-rtp-close], [data-yt-fechar]')?.click();
    if (anterior?.isConnected && anterior.getClientRects().length) anterior.focus({preventScroll: true});
  }
  function verificarVisibilidade() {
    if (!ativo) return;
    if (!ativo.isConnected || ativo.closest('details:not([open])') ||
        !ativo.getClientRects().length) fechar();
  }
  document.addEventListener('click', event => {
    const botao = event.target.closest('[data-rtp-load], [data-yt-abrir]');
    if (!botao?.closest('.video-caderno')) return;
    const proximo = botao.closest('[data-rtp-leitura], [data-yt]');
    if (ativo !== proximo) fechar();
    ativo = proximo;
  }, true);
  document.addEventListener('toggle', verificarVisibilidade, true);
  window.addEventListener('hashchange', () => requestAnimationFrame(verificarVisibilidade));
  window.addEventListener('pagehide', fechar);
})();
