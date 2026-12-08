/* A janela do relógio não participa na contagem nem no áudio da sala. */
(() => {
  'use strict';
  const script = document.currentScript;
  const palco = document.querySelector('dialog.pt-tempo-palco');
  if (!script || !palco || palco.querySelector('.pt-tempo-vidro')) return;
  const ajustes = palco.querySelector('.pt-tempo-ajustes');
  if (!ajustes) return;

  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = new URL('tempo-atmosfera.css', script.src).href;
  document.head.append(css);

  const vidro = document.createElement('div');
  vidro.className = 'pt-tempo-vidro';
  vidro.hidden = true;
  vidro.setAttribute('aria-hidden', 'true');
  vidro.innerHTML = `
    <div class="pt-janela-ceu"></div>
    <svg class="pt-janela-margem" viewBox="0 0 1000 260" preserveAspectRatio="none" focusable="false">
      <path fill="#36525a" d="M0 94 Q75 82 125 95 T236 102 T346 109 Q420 93 481 112 T583 117 Q664 96 724 107 T842 95 Q907 65 1000 61 V260 H0Z"/>
      <path fill="#243d43" d="M0 118 Q76 104 149 126 T280 130 Q385 125 455 138 T593 132 Q680 115 748 120 T865 109 Q933 94 1000 96 V260 H0Z"/>
      <path fill="#192d31" d="M0 157 Q103 136 200 151 T377 161 Q474 154 550 165 T746 148 Q846 134 1000 141 V260 H0Z"/>
    </svg>
    <div class="pt-janela-bruma"></div><div class="pt-janela-reflexo"></div>
    <div class="pt-janela-caixilho"></div><div class="pt-janela-gotas"></div>
    <div class="pt-janela-penumbra"></div>`;
  // Registos fixos mantêm o enquadramento ao fechar e voltar à projeção.
  const gotas = [
    [3,12,5,20],[7,44,4,0],[12,17,8,33],[17,32,4,0],[21,52,5,37],
    [26,16,3,0],[10,76,6,25],[4,58,4,0],[15,63,3,0],[24,41,4,28],
    [31,23,3,0],[70,12,3,0],[76,17,4,32],[81,37,5,0],[85,13,7,26],
    [89,46,3,0],[96,25,5,34],[92,57,6,23],[79,66,4,0],[97,73,4,0],
    [88,75,3,29],[73,45,3,0],[95,8,4,0],[20,5,3,0]
  ];
  const placa = vidro.querySelector('.pt-janela-gotas');
  for (const [x, y, tamanho, duracao] of gotas) {
    const gota = document.createElement('i');
    gota.className = duracao ? 'pt-janela-gota pt-janela-desliza' : 'pt-janela-gota';
    gota.style.left = x + '%';
    gota.style.top = y + '%';
    gota.style.setProperty('--diametro', tamanho + 'px');
    if (duracao) {
      gota.style.setProperty('--percurso', (11 + tamanho * 3) + 'px');
      gota.style.setProperty('--demora', duracao + 's');
      gota.style.setProperty('--atraso', -(x % duracao) + 's');
    }
    placa.append(gota);
  }
  palco.prepend(vidro);

  const grupo = document.createElement('fieldset');
  grupo.className = 'pt-tempo-janela';
  grupo.hidden = true;
  grupo.innerHTML = '<legend>Imagem</legend><label>Fundo<select aria-label="Fundo">' +
    '<option value="suave">Janela em movimento</option><option value="imovel">Janela imóvel</option>' +
    '<option value="off">Só o relógio</option></select></label>';
  ajustes.append(grupo);
  const escolha = grupo.querySelector('select');
  const dispositivo = matchMedia('(prefers-reduced-motion: reduce)');
  const chave = 'pt-tempo-janela-v1';
  try {
    const guardado = localStorage.getItem(chave);
    if (['suave','imovel','off'].includes(guardado)) escolha.value = guardado;
  } catch {}

  function atualizar() {
    const modo = escolha.value;
    escolha.options[0].textContent = dispositivo.matches ? 'Janela imóvel (sistema)' : 'Janela em movimento';
    palco.dataset.janela = modo === 'suave' && dispositivo.matches ? 'imovel' : modo;
    palco.dataset.janelaVisivel = String(!document.hidden);
  }
  escolha.addEventListener('change', () => {
    try { localStorage.setItem(chave, escolha.value); } catch {}
    atualizar();
  });
  dispositivo.addEventListener('change', atualizar);
  document.addEventListener('visibilitychange', atualizar);
  css.addEventListener('load', () => {
    vidro.hidden = false;
    grupo.hidden = false;
  }, {once: true});
  atualizar();
})();
