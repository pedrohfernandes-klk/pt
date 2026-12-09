/* A progressão pertence ao leitor. Nenhuma fala avança por relógio ou por deslocação da página. */
(() => {
  'use strict';
  for (const cena of document.querySelectorAll('[data-romeiro-cena]')) {
    if (cena.classList.contains('rc-ativa')) continue;
    const passos = [...cena.querySelectorAll('.rc-passo')];
    const comandos = cena.querySelector('.rc-controles');
    if (!comandos || !passos.length) continue;

    comandos.innerHTML = '<div class="rc-ponto"><span class="rc-lugar"></span><span class="rc-total"></span></div>' +
      '<progress class="rc-progresso" aria-label="Progresso da cena"></progress>' +
      '<div class="rc-acoes"><button type="button" class="rc-volta">Anterior</button>' +
      '<button type="button" class="rc-segue">Ler a seguir</button>' +
      '<button type="button" class="rc-reinicio">Recomeçar</button></div>' +
      '<p class="rc-anuncio" role="status" aria-atomic="true"></p>';
    const voltar = comandos.querySelector('.rc-volta');
    const seguir = comandos.querySelector('.rc-segue');
    const reiniciar = comandos.querySelector('.rc-reinicio');
    const lugar = comandos.querySelector('.rc-lugar');
    const total = comandos.querySelector('.rc-total');
    const progresso = comandos.querySelector('progress');
    const anuncio = comandos.querySelector('.rc-anuncio');
    const grupo = cena.querySelector('.rc-passos');
    grupo.id = cena.id + '-passagem';
    for (const botao of [voltar, seguir, reiniciar]) botao.setAttribute('aria-controls', grupo.id);
    progresso.max = passos.length;
    let atual = -1;

    function mostrar(indice, anunciar = true) {
      if (indice < 0 || indice >= passos.length || indice === atual) return;
      if (atual >= 0) passos[atual].hidden = true;
      atual = indice;
      const passo = passos[atual];
      passo.open = true;
      passo.hidden = false;
      lugar.textContent = 'Cena ' + passo.dataset.cena + ' · ' + passo.dataset.rotulo;
      total.textContent = (atual + 1) + ' de ' + passos.length;
      progresso.value = atual + 1;
      voltar.disabled = atual === 0;
      reiniciar.disabled = atual === 0;
      seguir.setAttribute('aria-disabled', String(atual === passos.length - 1));
      seguir.textContent = atual === passos.length - 1 ? 'Fim do ato II' : 'Ler a seguir';
      if (anunciar) {
        anuncio.textContent = lugar.textContent + '. ' + passo.querySelector('blockquote').textContent.trim();
      }
    }

    function recomecar(anunciar) {
      for (const nota of cena.querySelectorAll('.rc-nota[open],.rc-antes[open]')) nota.open = false;
      if (!anunciar) anuncio.textContent = '';
      mostrar(0, anunciar);
    }
    voltar.addEventListener('click', () => mostrar(atual - 1));
    seguir.addEventListener('click', () => mostrar(atual + 1));
    reiniciar.addEventListener('click', () => { recomecar(true); seguir.focus(); });
    cena.addEventListener('romeiro:reiniciar', () => recomecar(false));
    cena.addEventListener('keydown', event => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
          event.target.closest('summary,a,input,select,textarea,[contenteditable="true"]')) return;
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      event.stopPropagation();
      mostrar(atual + (event.key === 'ArrowRight' ? 1 : -1));
    });
    for (const passo of passos) passo.hidden = true;
    cena.classList.add('rc-ativa');
    comandos.hidden = false;
    mostrar(0, false);
  }
})();
