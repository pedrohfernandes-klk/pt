// Uma mudança de leitor, de etapa ou de unidade termina a reprodução anterior.
(() => {
  'use strict';
  document.documentElement.classList.add('video-disponivel');
  function leitoresAbertos() {
    return Array.from(document.querySelectorAll('.video-caderno video, .video-caderno .yt-quadro iframe'),
      media => media.closest('[data-rtp-leitura], [data-yt]'));
  }
  function fechar(leitor) {
    leitor.dataset.fechoAutomatico = '';
    leitor.querySelector('[data-rtp-close], [data-yt-fechar]')?.click();
    delete leitor.dataset.fechoAutomatico;
  }
  function verificarVisibilidade() {
    leitoresAbertos().filter(leitor =>
      leitor.closest('details:not([open])') || !leitor.getClientRects().length).forEach(fechar);
  }
  document.addEventListener('click', event => {
    const sumario = event.target.closest('.video-caderno summary');
    if (sumario?.parentElement.open) {
      leitoresAbertos().filter(leitor => sumario.parentElement.contains(leitor)).forEach(fechar);
    }
    const botao = event.target.closest('[data-rtp-load], [data-yt-abrir]');
    if (!botao?.closest('.video-caderno')) return;
    const proximo = botao.closest('[data-rtp-leitura], [data-yt]');
    leitoresAbertos().filter(leitor => leitor !== proximo).forEach(fechar);
  }, true);
  document.addEventListener('toggle', verificarVisibilidade, true);
  document.addEventListener('pt:inicio-escuta', () => leitoresAbertos().forEach(fechar));
  window.addEventListener('hashchange', () => leitoresAbertos().forEach(fechar));
  window.addEventListener('pagehide', () => leitoresAbertos().forEach(fechar));
})();
