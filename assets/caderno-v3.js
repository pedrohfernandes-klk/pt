(() => {
  'use strict';
  const units = [...document.querySelectorAll('section.unit[id]')];
  if (!units.length) return;
  const overview = document.querySelector('.panorama details');
  const resume = document.querySelector('[data-retomar-estudo]');
  const key = 'pt-caderno-etapa-' + document.body.dataset.module;
  const labels = {ler: 'Ler', exemplo: 'Ver um exemplo', praticar: 'Praticar'};

  function addExamReturn() {
    const params = new URLSearchParams(location.search);
    const session = params.get('sessao');
    if (!session || !/^s[0-9]{2,3}\/(?:aquecer|ler|escrever|corrigir|fechar)$/.test(session)) return;
    let id;
    try { id = decodeURIComponent(location.hash.slice(1)); } catch {}
    const target = id && document.getElementById(id);
    const block = target?.closest('.oficina-origem,.materia,.aplicar-lingua');
    const link = document.createElement('a');
    link.className = 'caderno-regresso-exame';
    const destination = new URL('../../exame/', location.href);
    if (params.get('projetar') === '1') destination.searchParams.set('projetar','1');
    destination.hash = session;
    link.href = destination.href;
    link.textContent = 'Voltar à sessão de exame';
    if (block) block.append(link);
    else document.querySelector('.entrada-caderno .cover').append(link);
  }

  function remember(panel) {
    try { localStorage.setItem(key, panel.id); } catch {}
  }
  function showResume() {
    let panel;
    try { panel = document.getElementById(localStorage.getItem(key) || ''); } catch {}
    if (!panel?.matches('.etapa-caderno')) return;
    const unit = panel.closest('.unit');
    resume.href = '#' + panel.id;
    resume.textContent = 'Retomar a unidade ' + unit.id.slice(1) + ' · ' + labels[panel.dataset.etapa];
    resume.hidden = false;
  }
  function route(scroll) {
    let id;
    try { id = decodeURIComponent(location.hash.slice(1)); } catch { id = ''; }
    const target = id ? document.getElementById(id) : null;
    const unit = target?.closest('.unit') || units[0];
    const currentPanel = target?.closest('.etapa-caderno') || unit.querySelector('.etapa-caderno');
    for (const item of units) {
      item.classList.toggle('unidade-atual', item === unit);
      for (const panel of item.querySelectorAll('.etapa-caderno')) {
        panel.classList.toggle('etapa-atual', item === unit && panel === currentPanel);
      }
      for (const link of item.querySelectorAll('.etapas-nav a')) {
        if (link.hash === '#' + currentPanel.id) link.setAttribute('aria-current','location');
        else link.removeAttribute('aria-current');
      }
    }
    if (target?.closest('.panorama')) overview.open = true;
    if (target instanceof HTMLDetailsElement) target.open = true;
    if (target) {
      for (let node = target.parentElement; node; node = node.parentElement) {
        if (node instanceof HTMLDetailsElement) node.open = true;
      }
    }
    if (target?.closest('.unit')) remember(currentPanel);
    showResume();
    if (scroll && target) {
      const destination = target === currentPanel ? unit : target;
      destination.scrollIntoView({block:'start'});
      const focus = target === currentPanel ? unit.querySelector('.etapas-nav [aria-current]') : target;
      if (!focus.hasAttribute('tabindex') && !focus.matches('a,button,summary,input,select')) focus.tabIndex = -1;
      focus.focus({preventScroll:true});
    }
  }
  window.addEventListener('hashchange', () => route(true));
  // A ligação para o destino já ativo também deve voltar a posicionar a leitura.
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (link && link.hash === location.hash && !event.ctrlKey && !event.metaKey) {
      event.preventDefault();
      route(true);
    }
  });
  document.documentElement.classList.add('caderno-interativo');
  addExamReturn();
  route(Boolean(location.hash));
})();
