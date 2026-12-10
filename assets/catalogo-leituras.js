(() => {
  'use strict';

  const form = document.getElementById('catalogo-filtros');
  if (!form) return;
  const input = form.elements.q;
  const yearSelect = form.elements.ano;
  const clear = form.querySelector('button[type="reset"]');
  const count = document.getElementById('catalogo-contagem');
  const empty = document.getElementById('catalogo-vazio');

  function normalize(value) {
    return value.normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/\bmodulo\s*(\d+)/g, ' m$1 ')
      .replace(/\bunidade\s*(\d+)/g, ' u$1 ')
      .replace(/\bm\s*(\d+)\s*[-/. ]?\s*u\s*(\d+)\b/g, ' m$1 u$2 ')
      .replace(/\b(10|11|12)\s*(?:\.?[º°o]\s*)?ano\b/g, ' ano$1 ')
      .replace(/\b(10|11|12)\.?[º°o](?=\s|$)/g, ' ano$1 ')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  }

  // Keep author and work metadata on each entry: collections can mix authors.
  const groups = Array.from(document.querySelectorAll('.colecao'), section => {
    const year = section.dataset.ano;
    const units = Array.from(section.querySelectorAll('.catalogo-unidades > section'), unit => {
      const context = [unit.id, year + '.º ano', unit.querySelector('h3').textContent];
      const entries = Array.from(unit.querySelectorAll('.links-obra li'), entry => {
        const anchor = entry.querySelector('a');
        const text = [...anchor.childNodes].map(node => node.textContent).join(' ');
        return {entry, index: normalize([...context, text, entry.dataset.materia].join(' '))};
      });
      const details = unit.querySelector('.catalogo-leituras');
      const title = normalize(details?.querySelector('summary strong')?.textContent || '');
      return {unit, entries, details, title};
    });
    return {section, year, units};
  });

  function updateUrl() {
    const url = new URL(location.href);
    for (const field of [input, yearSelect]) {
      const value = field.value.trim();
      if (value) url.searchParams.set(field.name, value);
      else url.searchParams.delete(field.name);
    }
    if (url.href !== location.href) history.replaceState(history.state, '', url.href);
  }

  function render() {
    const terms = normalize(input.value).split(/\s+/).filter(Boolean);
    const expanded = new Set(history.state?.unidadesAbertas || []);
    let entriesFound = 0;
    let unitsFound = 0;
    for (const group of groups) {
      const matchesYear = !yearSelect.value || group.year === yearSelect.value;
      let groupCount = 0;
      for (const {unit, entries, details, title} of group.units) {
        let unitCount = 0;
        const wholeUnit = terms.length > 0 && terms.join(' ') === title;
        for (const {entry, index} of entries) {
          const matches = matchesYear && (wholeUnit || terms.every(term => index.includes(term)));
          entry.hidden = !matches;
          if (matches) unitCount++;
        }
        unit.hidden = !unitCount;
        if (details) {
          details.open = Boolean(unitCount && (terms.length || expanded.has(unit.id) ||
            location.hash === '#' + unit.id));
        }
        if (unitCount) unitsFound++;
        groupCount += unitCount;
      }
      group.section.hidden = !groupCount;
      entriesFound += groupCount;
    }
    count.textContent = entriesFound + (entriesFound === 1 ? ' entrada' : ' entradas') +
      ' em ' + unitsFound + (unitsFound === 1 ? ' unidade' : ' unidades');
    clear.disabled = !input.value && !yearSelect.value;
    empty.hidden = entriesFound !== 0;
  }

  function applyFilters() {
    updateUrl();
    render();
  }

  // Ao voltar de um texto, o navegador pode reconstruir o catálogo de raiz.
  // Guarda a escolha nesta entrada do histórico, inclusive sem cache de página.
  form.closest('article').addEventListener('click', event => {
    const summary = event.target.closest('.catalogo-leituras > summary');
    if (!summary) return;
    const opened = new Set(history.state?.unidadesAbertas || []);
    const unit = summary.closest('section[id]');
    const url = new URL(location.href);
    if (summary.parentElement.open) {
      opened.delete(unit.id);
      if (url.hash === '#' + unit.id) url.hash = '';
    } else {
      opened.add(unit.id);
    }
    history.replaceState({...history.state, unidadesAbertas: [...opened]}, '', url);
  });

  function restoreFilters() {
    const params = new URLSearchParams(location.search);
    input.value = params.get('q') || '';
    const year = params.get('ano') || '';
    yearSelect.value = ['10', '11', '12'].includes(year) ? year : '';
    render();
  }

  input.addEventListener('input', applyFilters);
  yearSelect.addEventListener('change', applyFilters);
  form.addEventListener('submit', event => {
    event.preventDefault();
    applyFilters();
  });
  form.addEventListener('reset', event => {
    event.preventDefault();
    input.value = '';
    yearSelect.value = '';
    applyFilters();
    input.focus();
  });
  window.addEventListener('pageshow', restoreFilters);
  window.addEventListener('popstate', restoreFilters);
  window.addEventListener('hashchange', restoreFilters);
  let antesDeImprimir = [];
  window.addEventListener('beforeprint', () => {
    antesDeImprimir = [...document.querySelectorAll('.catalogo-leituras:not([open])')];
    antesDeImprimir.forEach(details => { details.open = true; });
  });
  window.addEventListener('afterprint', () => {
    antesDeImprimir.forEach(details => { details.open = false; });
  });
  restoreFilters();
  form.hidden = false;
  count.hidden = false;
})();
