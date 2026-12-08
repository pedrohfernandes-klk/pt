(() => {
  'use strict';
  const panes = [...document.querySelectorAll('.vista-aula')];
  const phases = [...document.querySelectorAll('[data-fase]')];
  const unit = document.querySelector('#unidade-aula');
  const previous = document.querySelector('#anterior-aula');
  const next = document.querySelector('#seguinte-aula');
  const back = document.querySelector('#sair-aula');
  const full = document.querySelector('#ampliar-aula');
  let index = 0;

  function show(focus) {
    const current = panes.find(pane => '#' + pane.id === location.hash) || panes[0];
    index = panes.indexOf(current);
    const [uid, phase] = current.id.split('-');
    unit.value = uid;
    for (const pane of panes) {
      pane.hidden = pane !== current;
      if (pane.hidden) pane.querySelectorAll('details[open]').forEach(detail => { detail.open = false; });
    }
    for (const link of phases) {
      link.href = '#' + uid + '-' + link.dataset.fase;
      if (link.dataset.fase === phase) link.setAttribute('aria-current', 'step');
      else link.removeAttribute('aria-current');
    }
    back.href = '../#' + (current.dataset.regresso || uid + (phase === 'esquema' ? '-quadro-aula' : '-ler'));
    previous.disabled = index === 0;
    next.textContent = index === panes.length - 1 ? 'Concluir aula' :
      (panes[index + 1].dataset.unidade !== uid ? 'Unidade seguinte →' : 'Seguinte →');
    document.querySelector('#posicao-aula').textContent =
      (phases.findIndex(link => link.dataset.fase === phase) + 1) + ' de ' + phases.length;
    if (focus) current.querySelector('h2').focus({preventScroll:true});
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
    const active = panes.findIndex(pane => '#' + pane.id === location.hash);
    const pane = panes[(active < 0 ? 0 : active) + delta];
    if (pane) location.hash = pane.id;
  };
  unit.addEventListener('change', () => { location.hash = unit.value + '-texto'; });
  previous.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => {
    if (index === panes.length - 1) location.assign(back.href);
    else move(1);
  });
  document.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
        event.target.closest('select,input,textarea,video,audio,iframe,[contenteditable="true"]')) return;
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
