/* Os desafios corrigem escolhas textuais delimitadas. A restante unidade mantém acesso livre. */
(() => {
  'use strict';
  const niveis = ['marca', 'explicar', 'alterar', 'defender'];
  const sinalProjecao = '.projected,.aula-projetada,[data-mode="projection"],[data-modo="projecao"]';
  const vistaColetiva = () => new URLSearchParams(location.search).get('projetar') === '1' ||
    document.documentElement.matches(sinalProjecao) || document.body.matches(sinalProjecao);

  function iniciar(raiz) {
    const unidade = raiz.dataset.unidade;
    const chave = 'pt-desafios-v1:' + unidade + ':' + raiz.dataset.dcVersao + ':';
    const mapa = raiz.querySelector('.dc-mapa');
    const botoes = Array.from(mapa.querySelectorAll('[data-dc-ir]'));
    const paineis = Array.from(raiz.querySelectorAll('.dc-painel'));
    if (botoes.length !== niveis.length || paineis.length !== niveis.length) return;
    const pessoais = new Set();
    const turma = new Set();
    let coletivo = vistaColetiva();
    let concluidos = coletivo ? turma : pessoais;
    const sessaoCompleta = () => concluidos.has('defender');

    function lerEtapas() {
      if (coletivo) return;
      try {
        for (const etapa of niveis) {
          if (localStorage.getItem(chave + etapa) === 'sim') concluidos.add(etapa);
        }
      } catch {
        // Em armazenamento privado indisponível, a atividade funciona nesta sessão.
      }
    }

    function disponivel(etapa) {
      if (etapa === 'marca') return true;
      if (!concluidos.has('marca')) return false;
      return etapa !== 'defender' || concluidos.has('explicar') || concluidos.has('alterar');
    }

    function atualizarMapa() {
      for (const b of botoes) {
        const etapa = b.dataset.dcIr;
        b.disabled = !disponivel(etapa);
        b.querySelector('.dc-estado-etapa').textContent =
          concluidos.has(etapa) ? ' · Concluído' : b.disabled ? ' · Por desbloquear' : '';
      }
    }

    function mostrar(etapa, focar) {
      if (!disponivel(etapa)) return;
      for (const painel of paineis) {
        const ativo = painel.dataset.dcEtapa === etapa;
        painel.hidden = !ativo;
        if (ativo && focar) painel.querySelector('h5').focus();
      }
      for (const botao of botoes) {
        if (botao.dataset.dcIr === etapa) botao.setAttribute('aria-current', 'step');
        else botao.removeAttribute('aria-current');
      }
    }

    function registar(etapa, titulo) {
      if (concluidos.has(etapa)) return;
      concluidos.add(etapa);
      atualizarMapa();
      if (coletivo) return;
      try { localStorage.setItem(chave + etapa, 'sim'); } catch {}
      const depois = sessaoCompleta()
        ? {titulo: 'Aplicar a um novo excerto', destino: '#' + unidade + '-transferencia'}
        : {titulo: 'Escolher o próximo desafio de leitura', destino: '#' + unidade + '-desafios'};
      document.dispatchEvent(new CustomEvent('pt:atividade-concluida', {detail: {
        unidade, atividade: 'desafios', passo: etapa, titulo,
        destino: '#' + unidade + '-desafios', etapaConcluida: sessaoCompleta(), seguinte: depois
      }}));
    }

    for (const painel of paineis) {
      const etapa = painel.dataset.dcEtapa;
      const titulo = painel.querySelector('h5').textContent;
      const formulario = painel.querySelector('form');
      const resultado = painel.querySelector('.dc-resultado');
      const correcao = painel.querySelector('.dc-correcao');
      const escolher = painel.querySelector('.dc-escolher');
      const perguntas = Array.from(formulario.querySelectorAll('.dc-pergunta'));
      correcao.hidden = true;
      formulario.querySelector('[type=submit]').hidden = false;
      formulario.addEventListener('submit', evento => {
        evento.preventDefault();
        if (!disponivel(etapa)) return;
        let emFalta = null;
        let incorretas = 0;
        for (const q of perguntas) {
          const opcao = q.querySelector('input:checked');
          const errada = Boolean(opcao && opcao.value !== q.dataset.correta);
          if (!opcao && !emFalta) emFalta = q;
          if (errada) incorretas++;
          q.querySelector('.dc-pista').hidden = !errada;
          q.classList.toggle('dc-rever', errada);
        }
        if (emFalta) {
          resultado.textContent = 'Escolhe uma resposta em cada pergunta.';
          emFalta.querySelector('input').focus();
          return;
        }
        if (incorretas) {
          resultado.textContent = incorretas === 1 ? 'Relê a pista e tenta de novo.' : 'Relê as duas pistas e tenta de novo.';
          correcao.hidden = true;
          escolher.hidden = true;
          return;
        }
        registar(etapa, titulo);
        correcao.hidden = false;
        correcao.open = true;
        escolher.hidden = false;
        resultado.textContent = etapa === 'defender' ? 'Defendeste a leitura com a prova do excerto.' :
          etapa === 'marca' ? 'Marca localizada. Já podes escolher entre explicar e experimentar.' :
          'Relação demonstrada. Podes experimentar o outro caminho ou defender uma leitura.';
      });
      escolher.addEventListener('click', () => {
        const proximo = botoes.find(b => !b.disabled && !concluidos.has(b.dataset.dcIr));
        if (proximo) proximo.focus();
        else raiz.querySelector('.dc-transferir').focus();
      });
    }
    lerEtapas();
    atualizarMapa();
    mapa.hidden = false;
    const iniciarPercurso = () => mostrar(niveis.find(e => disponivel(e) && !concluidos.has(e)) || 'defender', false);
    iniciarPercurso();
    function mudarVista() {
      if (coletivo === vistaColetiva()) return;
      coletivo = vistaColetiva();
      concluidos = coletivo ? turma : pessoais;
      for (const painel of paineis) {
        painel.querySelector('form').reset();
        painel.querySelector('.dc-correcao').hidden = true;
        painel.querySelector('.dc-escolher').hidden = true;
        painel.querySelector('.dc-resultado').textContent = '';
        for (const q of painel.querySelectorAll('.dc-pergunta')) {
          q.querySelector('.dc-pista').hidden = true;
          q.classList.remove('dc-rever');
        }
      }
      lerEtapas();
      atualizarMapa();
      iniciarPercurso();
    }
    for (const b of botoes) b.addEventListener('click', () => mostrar(b.dataset.dcIr, true));
    window.addEventListener('storage', evento => {
      if (!coletivo && evento.key?.startsWith(chave) && evento.newValue === 'sim') {
        lerEtapas();
        atualizarMapa();
      }
    });
    document.addEventListener('pt:vista-desafios', mudarVista);
  }
  document.querySelectorAll('.dc-percurso').forEach(iniciar);
  const mudarVistas = () => document.dispatchEvent(new Event('pt:vista-desafios'));
  const observador = new MutationObserver(mudarVistas);
  for (const elemento of [document.documentElement, document.body]) {
    observador.observe(elemento, {attributes:true, attributeFilter:['class', 'data-modo', 'data-mode']});
  }
  window.addEventListener('popstate', mudarVistas);
})();
