/* Compatibilidade com fichas antigas que ainda incluem o relógio do aluno. */
(() => {
  'use strict';
  function limpar() {
    for (const n of document.querySelectorAll('[data-relogio],.tf-relogio-nota,.relogio-mini')) {
      if (n.id) {
        const anchor = document.createElement('span');
        anchor.id = n.id;
        n.replaceWith(anchor);
      } else n.remove();
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',limpar,{once:true});
  else limpar();
})();
