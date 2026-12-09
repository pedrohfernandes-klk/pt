(() => {
  'use strict';
  document.querySelectorAll('[data-leitura-projetada]').forEach(vista => {
    const pergunta = vista.querySelector('[data-pergunta-docente]');
    let apagar = () => {};
    if (pergunta) {
      const entrada = pergunta.querySelector('textarea');
      const etiqueta = pergunta.querySelector('label');
      const mostrar = pergunta.querySelector('[data-publicar-pergunta]');
      const resposta = pergunta.querySelector('.lp-pergunta-mostrada');
      const limpar = pergunta.querySelector('[data-apagar-pergunta]');
      pergunta.hidden = false;
      apagar = () => {
        entrada.value = '';
        resposta.textContent = '';
        entrada.hidden = etiqueta.hidden = mostrar.hidden = false;
        resposta.hidden = limpar.hidden = true;
      };
      mostrar.addEventListener('click', () => {
        if (!entrada.value.trim()) { entrada.focus(); return; }
        resposta.textContent = entrada.value.trim();
        entrada.value = '';
        entrada.hidden = etiqueta.hidden = mostrar.hidden = true;
        resposta.hidden = limpar.hidden = false;
        limpar.focus({preventScroll:true});
      });
      limpar.addEventListener('click', () => { apagar(); entrada.focus(); });
      pergunta.addEventListener('toggle', () => { if (!pergunta.open) apagar(); });
      vista.querySelector('.lp-segunda').addEventListener('toggle', event => {
        if (!event.target.open) {
          vista.querySelectorAll('.lp-discussao details').forEach(det => { det.open = false; });
          apagar();
        }
      });
      window.addEventListener('pagehide', apagar);
    }
    const grupo = vista.querySelector('[data-foco-passagens]');
    const cartoes = grupo ? Array.from(grupo.querySelectorAll('.lp-cartao')) : [];
    let indice = 0;
    let conjunto = false;
    let apresentar = () => {};
    if (cartoes.length) {
      const comandos = grupo.querySelector('.lp-comandos');
      const anterior = comandos.querySelector('[data-anterior]');
      const seguinte = comandos.querySelector('[data-seguinte]');
      const modo = comandos.querySelector('[data-conjunto]');
      const posicao = comandos.querySelector('[role=status]');
      comandos.hidden = false;
      apresentar = () => {
        cartoes.forEach((c, i) => { c.hidden = !conjunto && indice !== i; });
        const ultimo = cartoes.length - 1;
        anterior.disabled = conjunto || indice === 0;
        seguinte.disabled = conjunto || indice === ultimo;
        modo.setAttribute('aria-pressed', String(conjunto));
        modo.textContent = conjunto ? 'Focar uma de cada vez' : 'Ver em sequência';
        posicao.textContent = conjunto ? cartoes.length + ' passagens' : (indice + 1) + ' / ' + cartoes.length;
      };
      const mudar = delta => {
        indice = Math.max(0, Math.min(indice + delta, cartoes.length - 1));
        const ativo = document.activeElement;
        apresentar();
        if (ativo === seguinte && seguinte.disabled) anterior.focus({preventScroll:true});
        if (ativo === anterior && anterior.disabled) seguinte.focus({preventScroll:true});
      };
      anterior.addEventListener('click', () => mudar(-1));
      seguinte.addEventListener('click', () => mudar(1));
      modo.addEventListener('click', () => { conjunto = !conjunto; apresentar(); });
      vista.addEventListener('keydown', e => {
        if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || conjunto ||
            e.target.closest('input,textarea,select,video,audio,summary') || !['ArrowRight','ArrowLeft'].includes(e.key)) return;
        e.preventDefault();
        mudar(e.key === 'ArrowRight' ? 1 : -1);
      });
      apresentar();
    }
    vista.addEventListener('leitura:recomecar', () => {
      indice = 0;
      conjunto = false;
      apagar();
      vista.querySelectorAll('details').forEach(det => { det.open = det.hasAttribute('data-aberto-no-inicio'); });
      apresentar();
    });
  });
})();
