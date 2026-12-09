(() => {
  'use strict';
  const panes = [...document.querySelectorAll('.vista-aula')];
  const percurso = panes.filter(pane => !pane.dataset.base);
  const phases = [...document.querySelectorAll('[data-fase]')];
  const unit = document.querySelector('#unidade-aula');
  const previous = document.querySelector('#anterior-aula');
  const next = document.querySelector('#seguinte-aula');
  const back = document.querySelector('#sair-aula');
  const full = document.querySelector('#ampliar-aula');
  let index = 0;
  let vista = null;

  function prepararMapa(mapa) {
    const nos = Array.from(mapa.querySelectorAll('.ml-nos > li'));
    if (nos.length < 2) return;
    const tarefa = mapa.querySelector('.ml-verificar');
    const comandos = document.createElement('div');
    comandos.className = 'comandos-mapa';
    comandos.setAttribute('role', 'group');
    comandos.setAttribute('aria-label', 'Apresentação do mapa de leitura');
    const posicao = document.createElement('span');
    posicao.setAttribute('aria-live', 'polite');
    let visiveis = 1;
    function botao(titulo, acao) {
      const el = document.createElement('button');
      el.type = 'button';
      el.textContent = titulo;
      el.addEventListener('click', acao);
      return el;
    }
    const recuar = botao('Recuar', () => mostrar(visiveis - 1));
    const revelar = botao('Revelar seguinte', () => mostrar(visiveis + 1));
    const tudo = botao('Ver completo', () => mostrar(visiveis === nos.length ? 1 : nos.length));
    function mostrar(quantos) {
      visiveis = Math.max(1, Math.min(quantos, nos.length));
      const foco = document.activeElement;
      mapa.classList.toggle('mapa-incompleto', visiveis < nos.length);
      mapa.style.setProperty('--ml-revelados', String(visiveis));
      nos.forEach((no, i) => {
        no.hidden = i >= visiveis;
        no.classList.toggle('ultimo-revelado', i === visiveis - 1);
      });
      tarefa.hidden = visiveis < nos.length;
      recuar.disabled = visiveis === 1;
      revelar.disabled = visiveis === nos.length;
      tudo.textContent = visiveis === nos.length ? 'Recomeçar por etapas' : 'Ver completo';
      posicao.textContent = visiveis + ' de ' + nos.length;
      if (foco === revelar && revelar.disabled) tudo.focus({preventScroll:true});
      if (foco === recuar && recuar.disabled) revelar.focus({preventScroll:true});
    }
    comandos.append(recuar, posicao, revelar, tudo);
    mapa.querySelector('figcaption').after(comandos);
    comandos.addEventListener('keydown', event => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      event.stopPropagation();
      mostrar(visiveis + (event.key === 'ArrowRight' ? 1 : -1));
    });
    mostrar(1);
  }
  document.querySelectorAll('.mapa-leitura.ml-proj').forEach(prepararMapa);

  function atualizarRegresso() {
    const [uid, fase] = (vista.dataset.base || vista.id).split('-');
    const passo = Number(vista.querySelector('[data-romeiro-cena]')?.dataset.passo);
    const destino = vista.dataset.regresso || uid + (fase === 'esquema' ? '-quadro-aula' : '-ler');
    back.href = '../' + (passo > 1 ? '?romeiro=' + passo : '') + '#' + destino;
  }
  document.addEventListener('romeiro:passo', event => {
    if (vista?.contains(event.target)) atualizarRegresso();
  });

  function show(focus) {
    const current = panes.find(pane => '#' + pane.id === location.hash) || panes[0];
    if (!current.querySelector('[data-romeiro-cena]')) {
      const endereco = new URL(location.href);
      if (endereco.searchParams.has('romeiro')) {
        endereco.searchParams.delete('romeiro');
        history.replaceState(history.state, '', endereco);
      }
    }
    const principal = current.dataset.base || current.id;
    index = percurso.findIndex(pane => pane.id === principal);
    const [uid, phase] = principal.split('-');
    if (vista && vista !== current && vista.dataset.base) {
      if (vista.hasAttribute('data-leitura-projetada')) {
        vista.dispatchEvent(new Event('leitura:recomecar'));
      }
    }
    vista = current;
    unit.value = uid;
    for (const pane of panes) {
      pane.hidden = pane !== current;
      if (pane.hidden && !pane.dataset.base) {
        pane.querySelectorAll('details[open]').forEach(detail => { detail.open = false; });
      }
    }
    for (const link of phases) {
      link.href = '#' + uid + '-' + link.dataset.fase;
      if (link.dataset.fase === phase) link.setAttribute('aria-current', 'step');
      else link.removeAttribute('aria-current');
    }
    atualizarRegresso();
    previous.disabled = !current.dataset.base && index === 0;
    previous.textContent = current.dataset.base ? '← Voltar ao texto' : '← Anterior';
    next.textContent = index === percurso.length - 1 ? 'Concluir aula' :
      (percurso[index + 1].dataset.unidade !== uid ? 'Unidade seguinte →' : 'Seguinte →');
    if (current.querySelector('[data-romeiro-cena]')) next.textContent = 'Fase seguinte →';
    document.querySelector('#posicao-aula').textContent =
      current.dataset.base ? (current.dataset.designacao || 'Cena da unidade') : (phases.findIndex(link => link.dataset.fase === phase) + 1) + ' de ' + phases.length;
    if (focus) current.querySelector('h2').focus({preventScroll:true});
    if (window.parent !== window) {
      try {
        window.parent.document.dispatchEvent(new CustomEvent('pt:vista-caderno', {detail:document}));
      } catch { /* A navegação autónoma continua disponível num enquadramento de outro domínio. */ }
    }
    window.scrollTo(0, 0);
  }

  for (const link of phases) {
    link.addEventListener('click', event => {
      if (link.hash === location.hash && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
        event.preventDefault();
        show(true);
      }
    });
  }
  const move = delta => {
    if (vista?.dataset.base && delta < 0) {
      location.hash = vista.dataset.base;
      return;
    }
    const pane = percurso[index + delta];
    if (pane) location.hash = pane.id;
  };
  unit.addEventListener('change', () => { location.hash = unit.value + '-texto'; });
  previous.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => {
    if (index === percurso.length - 1) location.assign(back.href);
    else move(1);
  });
  document.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
        event.target.closest('select,input,textarea,video,audio,iframe,[contenteditable="true"],.pt-situar,[data-romeiro-cena],[data-anotar-unidade],[data-leitura-projetada]')) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      move(event.key === 'ArrowRight' ? 1 : -1);
    }
  });
  if (document.fullscreenEnabled && window.self === window.top) {
    full.hidden = false;
    full.addEventListener('click', async () => {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      } catch {
        full.textContent = 'Ecrã inteiro indisponível';
        full.disabled = true;
      }
    });
    document.addEventListener('fullscreenchange', () => {
      full.textContent = document.fullscreenElement ? 'Sair do ecrã inteiro' : 'Ecrã inteiro';
      full.setAttribute('aria-pressed', String(Boolean(document.fullscreenElement)));
    });
  }
  show(false);
  document.querySelector('.passos-aula').hidden = false;
  document.documentElement.classList.add('aula-ativa');
  window.addEventListener('hashchange', () => show(true));
  window.addEventListener('pageshow', () => show(false));
})();
