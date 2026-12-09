(() => {
  'use strict';
  const abrir = document.getElementById('lp-abrir');
  const janela = document.getElementById('ferramentas-leitura');
  const select = document.getElementById('lp-unidade');
  const frame = document.getElementById('lesson-frame');
  const obra = document.getElementById('lp-obra-aberta');
  const input = document.getElementById('page-url');
  const form = document.getElementById('page-form');
  const modos = janela.querySelectorAll('a[data-modo]');
  function sincronizar() {
    const [m,u] = select.value.split('-');
    modos.forEach(a => { a.href = '../' + m + '/estudo/aula/#' + u + '-' + a.dataset.modo; });
  }
  function projetar(a,e) {
    if (e.ctrlKey || e.shiftKey || e.altKey || e.metaKey || e.button !== 0) return;
    e.preventDefault();
    const caminho = new URL(a.href);
    const ini = caminho.pathname.lastIndexOf('/pt/');
    if (ini < 0) return;
    const destino = caminho.pathname.slice(ini) + caminho.search + caminho.hash;
    janela.close();
    input.value = destino;
    form.requestSubmit();
    frame.focus();
  }
  abrir.addEventListener('click', () => {
    try {
      const location = frame.contentWindow.location;
      const modulo = location.pathname.match(/\/(m[1-9])\//);
      const unidade = location.hash.match(/(?:^#|[-/])(u[1-3])(?:-|$)/) || location.hash.match(/^#(u[1-3])/);
      if (modulo) {
        const chave = modulo[1] + '-' + (unidade ? unidade[1] : 'u1');
        if ([...select.options].some(o => o.value === chave)) select.value = chave;
      }
      obra.hidden = typeof frame.contentWindow.ptProjetarObra !== 'function';
    } catch { obra.hidden = true; }
    sincronizar();
    janela.showModal();
    select.focus();
  });
  select.addEventListener('change', sincronizar);
  modos.forEach(a => a.addEventListener('click', e => projetar(a,e)));
  const catalogo = document.getElementById('lp-catalogo');
  catalogo.addEventListener('click', e => projetar(catalogo,e));
  obra.addEventListener('click', () => {
    janela.close();
    try { frame.focus(); frame.contentWindow.ptProjetarObra(); } catch { catalogo.click(); }
  });
  if (typeof janela.showModal === 'function') abrir.hidden = false;
})();
