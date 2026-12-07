(() => {
  const synth = window.speechSynthesis;
  const panel = document.querySelector('[data-leitura]');
  if (!synth || !window.SpeechSynthesisUtterance || !panel) return;
  const quote = document.getElementById(panel.dataset.leitura);
  if (!quote) return;
  const voice = () => synth.getVoices().find(v => v.lang.toLowerCase().replace('_','-') === 'pt-pt' && v.localService);
  const refresh = () => { panel.hidden = !voice(); };
  refresh();
  synth.addEventListener('voiceschanged', refresh);
  panel.addEventListener('click', event => {
    const button = event.target.closest('[data-voz]');
    if (!button) return;
    synth.cancel();
    if (button.dataset.voz === 'parar') return;
    const selected = voice();
    if (!selected) return;
    const utterance = new SpeechSynthesisUtterance(quote.textContent.trim());
    utterance.lang = 'pt-PT';
    utterance.voice = selected;
    utterance.rate = button.dataset.voz === 'pausada' ? 0.78 : 1;
    synth.speak(utterance);
  });
  window.addEventListener('pagehide', () => synth.cancel());
})();
