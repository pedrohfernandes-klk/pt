/* A gravação é pedida à RTP apenas quando o aluno abre o leitor. */
(() => {
  'use strict';
  let playing = null;
  function button(attribute, text) {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute(attribute, '');
    b.textContent = text;
    return b;
  }
  function release(video) {
    if (playing === video) playing = null;
    if (video.hasAttribute('src')) {
      video.pause();
      video.removeAttribute('src');
      video.load();
    }
  }
  function open(box) {
    let url;
    try { url = new URL(box.dataset.rtpSrc); } catch { return; }
    if (url.protocol !== 'https:' || url.hostname !== 'cdn-ondemand.rtp.pt' ||
        !/^\/nas2\.share\/(?:portaleducacao-videos|mcm\/mp4)\/.+\.mp4$/.test(url.pathname)) return;
    const again = box.querySelector('[data-rtp-load]');
    const video = document.createElement('video');
    video.controls = true;
    video.preload = 'none';
    video.playsInline = true;
    video.setAttribute('aria-label', box.dataset.rtpTitle || 'Leitura de poesia');
    const back = button('data-rtp-back', 'Recuar 10 s');
    back.disabled = true;
    back.addEventListener('click', () => { video.currentTime = Math.max(0, video.currentTime - 10); });
    video.addEventListener('timeupdate', () => { back.disabled = !(video.currentTime > 0); });
    const close = button('data-rtp-close', 'Fechar leitor');
    close.addEventListener('click', () => {
      release(video);
      box.replaceChildren(again);
      if (!box.hasAttribute('data-fecho-automatico') &&
          (again.checkVisibility ? again.checkVisibility() : again.offsetWidth)) again.focus({preventScroll: true});
    });
    video.addEventListener('error', () => {
      if (!video.isConnected || !video.hasAttribute('src') || box.querySelector('[data-rtp-error]')) return;
      const p = document.createElement('p');
      p.dataset.rtpError = '';
      p.setAttribute('role', 'status');
      p.textContent = 'Não foi possível abrir a gravação. Podes usar a ligação à RTP Ensina abaixo.';
      box.append(p);
    });
    box.replaceChildren(video, back, close);
    close.focus();
    video.src = url.href;
    video.play().catch(() => { /* Os controlos nativos permitem repetir a tentativa. */ });
    const observer = new MutationObserver(() => {
      if (video.isConnected) return;
      release(video);
      observer.disconnect();
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }
  document.addEventListener('click', e => {
    const load = e.target.closest('[data-rtp-load]');
    const box = load?.closest('[data-rtp-leitura]');
    if (box) open(box);
  });
  document.addEventListener('play', e => {
    if (!(e.target instanceof HTMLMediaElement)) return;
    if (playing && playing !== e.target) playing.pause();
    playing = e.target.closest('[data-rtp-leitura]') ? e.target : null;
  }, true);
  document.addEventListener('pt:inicio-escuta', () => { if (playing) playing.pause(); });
  window.addEventListener('pagehide', () => { if (playing) playing.pause(); });
})();
