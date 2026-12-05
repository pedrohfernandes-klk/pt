/* Os painéis de projeção e os cadernos já têm destinos próprios para os alunos. */
(() => {
  'use strict';
  const normalize = text => text.replace(/[_*]/g, '').replace(/\s+/g, ' ').trim().normalize('NFC');

  function getURL(doc, url) {
    const path = doc.location.pathname;
    if (/\/m[1-9]\/estudo\/aula\/(?:index\.html)?$/.test(path)) {
      const back = doc.querySelector('#sair-aula[href]');
      if (back) {
        const target = new URL(back.href);
        if (target.origin === doc.location.origin && target.hash &&
            target.pathname === path.replace(/aula\/(?:index\.html)?$/, '')) {
          url.pathname = target.pathname;
          url.hash = target.hash;
        }
      }
      return url;
    }

    const panel = /\/(m[1-9])\/painel-(m[1-9]-f\d+)\/(?:index\.html)?$/.exec(path);
    if (!panel || !panel[2].startsWith(panel[1] + '-')) return url;
    const group = doc.querySelector('.pedido');
    const label = group?.querySelector('[data-rot]')?.textContent || '';
    if (!/^Relâmpago\b/i.test(label)) return url;

    // O seletor permite preparar a próxima pergunta enquanto a anterior ainda está no ecrã.
    const visible = normalize(group.querySelector('[data-pedido]')?.textContent || '');
    const choices = doc.querySelector('select[data-r-k]')?.options;
    if (!visible || !choices) return url;
    const question = Array.from(choices).find(option => normalize(option.textContent) === visible);
    if (question && /^\d+$/.test(question.value)) {
      url.pathname = path.replace('/painel-' + panel[2] + '/', '/licao-' + panel[2] + '/');
      url.searchParams.set('cartao', String(Number(question.value) + 1));
      url.hash = '';
    }
    return url;
  }
  window.PTPartilhaPercursos = Object.freeze({getURL});
})();
