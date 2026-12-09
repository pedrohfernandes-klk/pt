/* A atividade faz-se no papel ou nas notas. Só a confirmação expressa assinala a conclusão. */
(() => {
  'use strict';
  const sinalSala = '.projected,.aula-projetada,[data-mode="projection"],[data-modo="projecao"]';

  function emSala() {
    return new URLSearchParams(location.search).get('projetar') === '1' ||
      document.documentElement.matches(sinalSala) || document.body.matches(sinalSala);
  }

  for (const bloco of document.querySelectorAll('[data-tf-unidade]')) {
    const botao = bloco.querySelector('.tf-concluir');
    const estado = bloco.querySelector('.tf-estado');
    if (!botao || !estado || botao.dataset.instalado) continue;
    botao.dataset.instalado = 'sim';
    botao.hidden = emSala();
    botao.addEventListener('click', () => {
      if (emSala() || botao.getAttribute('aria-disabled') === 'true') return;
      const unidade = bloco.dataset.tfUnidade;
      const proxima = bloco.querySelector('.tf-seguir');
      document.dispatchEvent(new CustomEvent('pt:atividade-concluida', {detail: {
        unidade,
        atividade: 'exemplos',
        passo: 'escrever',
        titulo: bloco.querySelector('h4').textContent,
        destino: '#' + bloco.id,
        seguinte: {titulo: proxima.textContent.replace(/^Passo seguinte\s*/, ''), destino: proxima.hash}
      }}));
      botao.setAttribute('aria-disabled', 'true');
      estado.textContent = ' Tarefa concluída.';
    });
  }
})();
