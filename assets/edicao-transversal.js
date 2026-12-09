/* Os controlos e os excertos são os da edição. Muda a sua posição, preservando
   âncoras, seleção, notas e os eventos dos leitores. */
(() => {
  'use strict';
  function instalar() {
    const estreito = matchMedia('screen and (max-width: 55.99rem)');
    const projecao = '.aula-projetada,.projected,.epi-projection,[data-mode="projection"],[data-modo="projecao"]';
    const emProjecao = () => document.body.matches(projecao) || document.documentElement.matches(projecao)
      || new URLSearchParams(location.search).get('projetar') === '1';
    if (emProjecao()) return;
    if (document.documentElement.dataset.appearanceFamily === 'cards' && document.querySelector('.jogo-alvo')) {
      document.documentElement.dataset.edicaoFicha = '';
    }

    for (const intro of document.querySelectorAll('.pt-intro-unidade')) {
      if (intro.querySelector('.pt-edicao-acoes')) continue;
      const retoma = intro.querySelector(':scope > .retoma-unidade');
      const nav = intro.querySelector(':scope > .pt-intro-atalhos');
      const colunas = intro.querySelector(':scope > .pt-intro-colunas');
      const leitura = colunas?.querySelector(':scope > .pt-intro-leitura');
      const corpo = colunas?.querySelector(':scope > .pt-intro-corpo');
      const titulo = retoma?.querySelector(':scope > h4');
      const atalho = nav && [...nav.querySelectorAll('a')].find(a => a.hash.slice(1) === leitura?.id);
      if (!titulo || !atalho || !corpo || !leitura) continue;

      const acoes = document.createElement('div');
      acoes.className = 'pt-edicao-acoes';
      const indice = document.createElement('details');
      const abrir = document.createElement('summary');
      const destinos = document.createElement('div');
      destinos.className = 'pt-edicao-destinos';
      retoma.before(acoes);
      abrir.append(titulo);
      atalho.textContent = 'Ler o excerto';
      atalho.classList.add('pt-edicao-ler');
      indice.append(abrir, destinos);
      destinos.append(retoma, nav);
      acoes.append(atalho, indice);
      indice.addEventListener('keydown', event => {
        if (event.key === 'Escape' && indice.open) {
          indice.open = false;
          abrir.focus();
          event.preventDefault();
        }
      });

      // No telemóvel a fonte vem logo a seguir à pergunta. O comentário mantém-se
      // aberto e o leitor de voz conserva a relação direta com a figura.
      function ordenar(emPapel = false) {
        if (estreito.matches && !emPapel && !emProjecao()) {
          const entrada = leitura.querySelector(':scope > .pt-lente, :scope > .pt-situar, :scope > p');
          if (entrada && corpo.nextElementSibling !== entrada) entrada.before(corpo);
        } else if (corpo.parentElement !== colunas) colunas.insertBefore(corpo, leitura);
      }
      ordenar();
      estreito.addEventListener('change', () => ordenar());
      window.addEventListener('beforeprint', () => ordenar(true));
      window.addEventListener('afterprint', () => ordenar());
    }

    // O lápis monta-se de forma assíncrona e fica associado ao próprio texto.
    // A origem e o crédito passam a ser lidos de seguida, antes das ferramentas.
    for (const bloco of document.querySelectorAll('.pv-passagem,.pt-intro-unidade .pt-intro-excerto')) {
      const ajustar = () => {
        const lapis = bloco.querySelector(':scope > .pt-lapis');
        if (!lapis) return;
        if (bloco.matches('figure')) bloco.after(lapis);
        else if (lapis !== bloco.lastElementChild) bloco.append(lapis);
      };
      ajustar();
      new MutationObserver(ajustar).observe(bloco, {childList:true});
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', instalar, {once:true});
  else instalar();
})();
