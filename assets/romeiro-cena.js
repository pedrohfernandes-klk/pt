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
      '<div class="rc-acoes"><button type="button" class="rc-volta">Fala anterior</button>' +
      '<button type="button" class="rc-segue">Fala seguinte</button>' +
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
    const projetada = cena.classList.contains('rc-projecao');
    const vista = cena.closest('.vista-aula');
    const naObra = cena.classList.contains('rc-obra');
    const ancora = '#' + (vista || cena).id;
    const ligacoes = [...document.querySelectorAll('.rc-ligacoes a, .rc-voltar a')].filter(a =>
      a.hash === '#u2-romeiro' || a.hash === '#romeiro-cena-estudo');
    const originais = ligacoes.map(a => a.getAttribute('href'));
    let contexto, rotuloAtual;
    if (projetada) {
      contexto = document.createElement('div');
      contexto.className = 'rc-anterior-projetada';
      contexto.hidden = true;
      grupo.before(contexto);
      rotuloAtual = document.createElement('span');
      rotuloAtual.className = 'rc-rotulo-projecao';
      grupo.prepend(rotuloAtual);
      const apoio = document.createElement('details');
      const tituloApoio = document.createElement('summary');
      tituloApoio.textContent = 'Contexto e texto integral';
      apoio.append(tituloApoio, cena.querySelector('header > p'),
        cena.querySelector('.rc-ligacoes'), cena.querySelector('.rc-antes'));
      cena.querySelector('.rc-painel').after(apoio);
    }
    grupo.id = cena.id + '-passagem';
    for (const botao of [voltar, seguir, reiniciar]) botao.setAttribute('aria-controls', grupo.id);
    progresso.max = passos.length;
    let atual = -1;

    function passoNoEndereco() {
      if (!naObra && location.hash !== ancora) return 0;
      const parametro = new URLSearchParams(location.search).get('romeiro');
      const numero = Number(parametro);
      return Number.isInteger(numero) && numero > 0 && numero <= passos.length ? numero - 1 : 0;
    }

    function atualizarPonto(guardar) {
      const numero = atual + 1;
      cena.dataset.passo = String(numero);
      for (const [i, a] of ligacoes.entries()) {
        const url = new URL(originais[i], location.href);
        if (numero > 1) url.searchParams.set('romeiro', numero);
        a.setAttribute('href', numero === 1 ? originais[i] : url.href);
      }
      if (guardar) {
        const url = new URL(location.href);
        if (numero === 1) url.searchParams.delete('romeiro');
        else url.searchParams.set('romeiro', numero);
        if (!naObra) url.hash = ancora;
        if (url.href !== location.href) history.replaceState(history.state, '', url.href);
      }
      cena.dispatchEvent(new Event('romeiro:passo', {bubbles:true}));
    }

    function mostrarFalaAnterior(indice) {
      if (!contexto) return;
      contexto.replaceChildren();
      contexto.hidden = true;
      rotuloAtual.textContent = passos[indice].querySelector('.rc-replica') ? 'Fala atual' : passos[indice].dataset.rotulo;
      const cenaAtual = passos[indice].dataset.cena;
      for (let i = indice - 1; i >= 0 && passos[i].dataset.cena === cenaAtual; i--) {
        const fala = passos[i].querySelector('blockquote.rc-replica');
        if (!fala) continue;
        const titulo = document.createElement('span');
        titulo.className = 'rc-rotulo-projecao';
        titulo.textContent = 'Fala anterior';
        contexto.append(titulo, fala.cloneNode(true));
        contexto.hidden = false;
        return;
      }
    }

    function mostrar(indice, anunciar = true) {
      if (indice < 0 || indice >= passos.length || indice === atual) return;
      if (atual >= 0) passos[atual].hidden = true;
      atual = indice;
      const passo = passos[atual];
      passo.open = true;
      passo.hidden = false;
      mostrarFalaAnterior(atual);
      lugar.textContent = 'Cena ' + passo.dataset.cena + ' · ' + passo.dataset.rotulo;
      total.textContent = (atual + 1) + ' de ' + passos.length;
      progresso.value = atual + 1;
      voltar.disabled = atual === 0;
      reiniciar.disabled = atual === 0;
      seguir.setAttribute('aria-disabled', String(atual === passos.length - 1));
      seguir.textContent = atual === passos.length - 1 ? 'Fim do ato II' : 'Fala seguinte';
      atualizarPonto(anunciar);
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
    window.addEventListener('popstate', () => {
      if (naObra || location.hash === ancora) mostrar(passoNoEndereco(), false);
    });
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
    mostrar(passoNoEndereco(), false);
  }
})();
