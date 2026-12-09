(function () {
  'use strict';
  if (window.self !== window.top || document.getElementById('epi-projection-launcher-style')) return;

  var script = document.currentScript;
  var root = new URL('../', script.src);
  var site = script.dataset.site;
  var publicRoot = '/' + site + '/';
  var start = location.pathname.indexOf(publicRoot);
  if (start < 0 || /\/projetar\/?$/.test(location.pathname)) return;
  // Live classroom panels already have a student QR and their own fullscreen
  // control. Keep their session, handlers and F shortcut intact.
  if (/\/pt\/m[1-9]\/painel-m[1-9]-f\d+\/?$/.test(location.pathname)) return;

  var style = document.createElement('style');
  style.id = 'epi-projection-launcher-style';
  style.textContent = '.epi-projection-launcher{display:inline-flex!important;align-items:center;justify-content:center;gap:0;width:44px;height:44px;min-width:44px;min-height:44px;box-sizing:border-box;flex-shrink:0;margin:6px 0;padding:10px;border:1px solid #ad7663;color:#8f4635;background:transparent;text-decoration:none;font:700 .8rem/1 Arial,sans-serif;max-width:100%}.epi-projection-launcher svg{width:20px;height:20px;flex-shrink:0}.epi-projection-label{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}.epi-projection-launcher:hover{background:#96503c0d}.epi-projection-launcher:focus-visible,.epi-projection-menu-link:focus-visible{outline:3px solid currentColor;outline-offset:3px}.epi-projection-launcher.epi-projection-compact{margin:0 2px;padding:10px}.epi-projection-menu-link{display:flex;align-items:center;min-height:44px;padding:10px 0;color:#8f4635}.epi-projection-deck{margin:0 8px!important}.epi-projection-deck-nav{display:flex!important;align-items:center;gap:8px}.epi-projection-deck-nav>ol{flex:1;min-width:0;margin:0!important;flex-wrap:wrap}.epi-projection-deck-nav>.epi-projection-deck{flex-shrink:0}@media(prefers-color-scheme:dark){.epi-projection-launcher,.epi-projection-menu-link{color:#e9b39e}.epi-projection-launcher{border-color:#c79780}.epi-projection-launcher:hover{background:#e9b39e12}}@media(max-width:600px){.epi-projection-compact{display:none!important}}@media print{.epi-projection-launcher,.epi-projection-menu-link{display:none!important}}';
  document.head.appendChild(style);

  var link = document.createElement('a');
  link.className = 'epi-projection-launcher';
  link.setAttribute('data-projection-version', '20261019.4');
  link.setAttribute('aria-label', 'Projetar esta página com QR para a turma');
  link.title = 'Projetar esta página com QR para a turma';
  link.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true" focusable="false"><rect x="2" y="3" width="20" height="14" rx="1"/><path d="M12 17v4m-5 0h10M6 7h4v4H6zm8 0h4v4h-4zM6 13h4m4 0h4"/></svg><span class="epi-projection-label">Projetar esta página · QR para a turma</span>';

  var portalLink = document.querySelector('[data-entrada-aula]');
  var curriculum = portalLink || document.createElement('a');
  curriculum.className = 'epi-aula-comentada';
  var local = location.pathname.slice(start + publicRoot.length).replace(/index\.html$/, '');
  var lesson = /^m[1-9]\/licao-(m[1-9]-f\d+)\/$/.exec(local);
  var proof = /^exame\/provas\/(2026-[12]f\/grupo-i{1,3})\/$/.exec(local);
  var unitLessons = {"m1":[[1,2,5,4,21,19],[6,8,7,20,15,10,11]],"m2":[[1,2,16,14,7,6],[11,15,10,8,9,12,13]],"m3":[[2,3,4,5,9,19],[13,15,11,10,16,17,18]],"m4":[[1,2,4,25,6,15,10],[28,7,20,8,9,26],[14,27,11]],"m5":[[2,4,17,7,9,8],[10,16,11,12,14,13,15]],"m6":[[1,2,14,11,6,4,13],[7,5,8,15,9,12]],"m7":[[1,2,13,34,14,15],[4,35,5,23,7,6,36],[8,9,10,11]],"m8":[[1,3,4,13,5,14,15,6,10],[8,16,11,9,12]],"m9":[[1,14,15,2,3,11,12],[4,10,5,16,7,13]]};
  var reading = null;
  if (lesson) {
    var readerScript = document.createElement('script');
    readerScript.src = new URL('assets/leitura-unidade.js?v=1', root).href;
    document.head.appendChild(readerScript);
    var parts = lesson[1].split('-f');
    var unitIndex = unitLessons[parts[0]].findIndex(function(ids) {return ids.indexOf(Number(parts[1])) !== -1;});
    if (unitIndex !== -1) {
      reading = new URL('obras/ler/#' + parts[0] + '-u' + (unitIndex + 1), root).href;
    }
  }
  var assessment = /^exame\//.test(local);
  function teachingLink() {
    if (lesson) return new URL('aula/?licao=' + lesson[1], root).href;
    if (proof) return new URL('aula/?prova=' + encodeURIComponent(proof[1]), root).href;
    var session = /^#(s\d\d)(?:\/|$)/.exec(location.hash) || /^exame\/aquecimentos\/(s\d\d)\//.exec(local);
    var treino = /^exame\/treinos\/([^/]+)\//.exec(local);
    var destinos = {'apreciacao-critica':'s25',coesao:'s22',conto:'s18',escrita:'s24',exposicao:'s23',gramatica:'s21',interpretacao:'s26','poesia-contemporanea':'s17'};
    var id = session ? session[1] : treino && destinos[treino[1]];
    return new URL('exame/aula/' + (id ? '?sessao=' + id : ''), root).href;
  }
  var isTeaching = site === 'pt' && (lesson || assessment) && !/^exame\/aula\//.test(local);
  if (isTeaching) {
    curriculum.textContent = lesson || proof ? 'Aula comentada' : 'Modo de aula';
    curriculum.title = 'Projetar o texto e acompanhar a explicação';
    style.textContent += '.epi-aula-comentada{display:inline-flex!important;align-items:center;min-height:44px;padding:5px 9px;margin:2px;border:1px solid currentColor;font:700 .85rem/1.1 Arial,sans-serif;color:inherit;text-decoration:none;flex-shrink:0}.epi-aula-comentada:focus-visible{outline:3px solid currentColor;outline-offset:2px}@media print{.epi-aula-comentada{display:none!important}}';
  }

  function target() {
    var url = new URL('projetar/', root);
    url.searchParams.set('pagina', publicRoot + location.pathname.slice(start + publicRoot.length) + location.search + location.hash);
    return url.href;
  }

  function updateLinks() {
    link.href = target();
    if (isTeaching) curriculum.href = teachingLink();
    document.querySelectorAll('.epi-projection-menu-link,[data-projetar]').forEach(function (a) { a.href = link.href; });
  }

  function mount() {
    upgradeLegacy();
    var bars = Array.prototype.filter.call(document.querySelectorAll('.casca:not([hidden]) .casca-topo'), function (e) { return e.getClientRects().length > 0; });
    var bar = bars[bars.length - 1];
    var deck = document.querySelector('.deck .topo .l1');
    var main = document.querySelector('main:not(.casca-corpo)');
    var consultaCapa = !local && main && main.querySelector('.consulta-pt');
    var breadcrumb = document.querySelector('nav.migalhas');
    if (deck && breadcrumb) breadcrumb.classList.add('epi-projection-deck-nav');
    var host = consultaCapa || bar || (deck && breadcrumb) || deck || document.querySelector('nav.migalhas,.atelier-breadcrumb') || (main && main.querySelector(':scope > header,:scope > nav')) || document.querySelector('.topo > .l1') || main || document.body;
    link.classList.toggle('epi-projection-compact', !!bar);
    link.classList.toggle('epi-projection-deck', !!deck && !bar);
    link.querySelector('.epi-projection-label').textContent = consultaCapa ? 'Projetar a capa' : bar ? 'Projetar' : 'Projetar esta página · QR para a turma';
    if (consultaCapa) {
      link.title = 'Projetar a capa';
      link.setAttribute('aria-label', link.title);
    }
    if (link.parentNode !== host) {
      var menuButton = bar && bar.querySelector('[data-c-menu]');
      if (menuButton) host.insertBefore(link, menuButton);
      else if (host === main || host === document.body) host.insertBefore(link, host.firstChild);
      else host.appendChild(link);
    }
    if (isTeaching && !portalLink && curriculum.parentNode !== host) host.insertBefore(curriculum, link);
    document.querySelectorAll('.casca-menu .c-menu-in > nav').forEach(function (nav) {
      if (reading && !nav.querySelector('[data-leitura-da-unidade]')) {
        var work = document.createElement('a');work.dataset.leituraDaUnidade='';work.href=reading;work.textContent='Ler as obras desta unidade';nav.appendChild(work);
      }
      if (nav.querySelector('.epi-projection-menu-link,[data-projetar]')) return;
      var a = document.createElement('a');
      a.className = 'epi-projection-menu-link';
      a.textContent = 'Projetar esta página · QR para a turma';
      nav.appendChild(a);
    });
    if (reading && !bar && breadcrumb && !breadcrumb.querySelector('[data-leitura-da-unidade]')) {
      var books = document.createElement('a');books.dataset.leituraDaUnidade='';books.href=reading;books.textContent='Ler a obra';breadcrumb.appendChild(books);
    }
    updateLinks();
  }

  function upgradeLegacy() {
  document.querySelectorAll('[data-projetar]:not([data-epi-projection-ready]),a[href*="projetar=1"]:not([data-epi-projection-ready])').forEach(function (old) {
    var replacement;
    if (old.tagName === 'A') replacement = old.cloneNode(true);
    else {
      replacement = document.createElement('a');
      Array.prototype.forEach.call(old.attributes, function (a) { if (!/^(?:type|disabled|onclick|role|aria-pressed)$/i.test(a.name)) replacement.setAttribute(a.name, a.value); });
      replacement.style.cssText += ';display:inline-flex;align-items:center;min-height:44px;color:inherit;cursor:pointer;';
    }
    replacement.removeAttribute('onclick');
    replacement.setAttribute('data-projetar', '');
    replacement.setAttribute('data-epi-projection-ready', '');
    if (old.closest('.casca-menu')) replacement.classList.add('epi-projection-menu-link');
    replacement.setAttribute('aria-label', 'Projetar esta página com QR para a turma');
    replacement.textContent = old.tagName === 'A' ? 'Projetar esta página · QR para a turma' : 'Projetar · QR';
    old.replaceWith(replacement);
  });
  }
  mount();
  window.addEventListener('hashchange', updateLinks);
  ['click', 'keydown', 'focusin', 'contextmenu'].forEach(function (name) {
    document.addEventListener(name, function (event) {
      var entry = event.target.closest && event.target.closest('.epi-projection-launcher,.epi-projection-menu-link,a[data-projetar]');
      if (!entry) return;
      updateLinks();
      // Slide decks can use a click anywhere to advance. Opening projection
      // must remain navigation and must not advance the underlying activity.
      if ((name === 'click' && event.button === 0) || (name === 'keydown' && event.key === 'Enter')) {
        event.stopImmediatePropagation();
        if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
          event.preventDefault();
          location.assign(entry.href);
        }
      }
    }, true);
  });

  // A lesson can open its shell after the page loads. Keep the access in its
  // toolbar, never in the changing activity area, and restore it on close.
  var scheduled = false;
  new MutationObserver(function (changes) {
    var shellChanged = !link.isConnected || changes.some(function (change) {
      if (change.type === 'attributes') return change.target.matches('.casca,.deck,html,body') || !!change.target.querySelector('.casca-topo');
      return Array.prototype.some.call(change.addedNodes, function (node) {
        return node.nodeType === 1 && (node.matches('.casca,.casca-topo,.casca-menu,.deck,[data-projetar]:not([data-epi-projection-ready]),a[href*="projetar=1"]:not([data-epi-projection-ready])') || node.querySelector('.casca-topo,.casca-menu,[data-projetar]:not([data-epi-projection-ready])'));
      });
    });
    if (!shellChanged || scheduled) return;
    scheduled = true;
    requestAnimationFrame(function () { scheduled = false; mount(); });
  }).observe(document.documentElement, {childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class', 'style']});
}());
