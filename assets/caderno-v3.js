(() => {
  'use strict';
  const units = [...document.querySelectorAll('section.unit[id]')];
  if (!units.length) return;
  const overview = document.querySelector('.panorama details');
  const resume = document.querySelector('[data-retomar-estudo]');
  const key = 'pt-caderno-etapa-' + document.body.dataset.module;
  const labels = {ler: 'Ler', exemplo: 'Ver um exemplo', praticar: 'Praticar'};

  function abrirPelasUnidades() {
    const entrada = document.querySelector('.entrada-caderno');
    const sumario = entrada?.querySelector('#sumario');
    const capa = entrada?.querySelector('.cover');
    const lista = sumario?.querySelector(':scope > ul');
    if (!capa || !lista) return;

    sumario.querySelector('h2').textContent = 'Escolher uma unidade';
    const opcoes = document.createElement('details');
    opcoes.className = 'caderno-consulta';
    const titulo = document.createElement('summary');
    titulo.textContent = 'Exercícios, exame e materiais';
    opcoes.append(titulo);
    const panorama = lista.querySelector('a[href="#panorama"]');
    if (panorama) {
      const linha = panorama.closest('li');
      opcoes.append(panorama);
      linha.remove();
    }
    const intencoes = capa.querySelector('.caderno-intencoes');
    if (intencoes) {
      const exame = intencoes.querySelector('a[href="#exame"]');
      if (exame) opcoes.append(exame);
      intencoes.remove();
    }
    for (const grupo of entrada.querySelectorAll('.pt-intro-remissao,.caderno-escolha-pratica,.retomar-foco')) {
      opcoes.append(grupo);
    }
    sumario.append(opcoes);
    const projetar = capa.querySelector('.porta-aula');
    if (projetar) {
      const projecoes = document.createElement('details');
      const titulo = document.createElement('summary');
      titulo.textContent = 'Projetar uma unidade';
      projecoes.className = 'caderno-projecoes';
      projecoes.append(titulo);
      for (const unidade of units) {
        const sala = unidade.querySelector(':scope > a[href^="aula/"]');
        const nome = lista.querySelector('a[href="#'+unidade.id+'-excerto"] strong');
        if (!sala || !nome) continue;
        const ligacao = document.createElement('a');
        ligacao.href = sala.href;
        ligacao.textContent = 'Unidade '+unidade.id.slice(1)+' · '+nome.textContent;
        projecoes.append(ligacao);
      }
      if (projecoes.childElementCount > 1) {
        projetar.remove();
        sumario.insertBefore(projecoes, opcoes);
      }
    }
    entrada.classList.add('caderno-por-unidade');
  }

  // Cada linha acompanha os três exercícios já escritos para esta unidade.
  const percursos = {
    m1: [
      ['Ouvir o «já»', 'Ver a roda alargar-se', 'Comparar dois pedidos'],
      ['Contar quem acorre', 'Seguir a multidão', 'Rever um resumo']
    ],
    m2: [
      ['Ouvir a promessa de Pêro', 'Interpretar o desfecho', 'Experimentar outro final'],
      ['Escutar o aparte', 'Encenar duas vozes', 'Mudar quem ouve']
    ],
    m3: [
      ['Marcar a pausa', 'Reler a imagem dos ferros', 'Defender uma leitura'],
      ['Escolher um tom', 'Ligar glória e memória', 'Justificar a leitura em voz alta']
    ],
    m4: [
      ['Distinguir as hipóteses', 'Seguir o argumento', 'Interpelar um ouvinte'],
      ['Ouvir a pausa de Manuel', 'Interpretar o gesto', 'Escrever para o público'],
      ['Testar a regra', 'Responder à objeção', 'Redigir uma emenda']
    ],
    m5: [
      ['Ouvir a exclamação', 'Do registo ao romance', 'Escrever duas legendas'],
      ['Situar o Ramalhete', 'Ler os sinais da fachada', 'Enquadrar o primeiro plano']
    ],
    m6: [
      ['Identificar o interlocutor', 'Interpretar a descoberta', 'Corrigir uma ilustração'],
      ['Escutar a canção', 'Seguir o olhar do poeta', 'Ler uma fotografia']
    ],
    m7: [
      ['Experimentar o fim do verso', 'Distinguir duas emoções', 'Rever uma afirmação'],
      ['Observar a mudança de luz', 'Ler com Caeiro', 'Contrapor Reis e Caeiro'],
      ['Identificar quem fica de vigília', 'Do cavaleiro ao grupo', 'Relacionar dois poemas']
    ],
    m8: [
      ['Seguir o destino da tigela', 'Descobrir a ironia', 'Comparar Amaral e Sena'],
      ['Ordenar três idades', 'Interpretar os encontros', 'Encenar as três figuras']
    ],
    m9: [
      ['Procurar quem trabalhou', 'Ligar as ações de Baltasar', 'Apresentar a passarola'],
      ['Trocar o nome próprio', 'Interpretar a morte de Francisco', 'Fundamentar a crítica']
    ]
  };

  function prepararPercurso(unit) {
    const etapas=percursos[document.body.dataset.module]?.[Number(unit.id.slice(1))-1];
    if (!etapas) return;
    const ler=unit.querySelector('[data-etapa="ler"]');
    const exemplo=unit.querySelector('[data-etapa="exemplo"]');
    const pratica=unit.querySelector('[data-etapa="praticar"]');
    const pista=ler?.querySelector(':scope > .passagem');
    const comentario=ler?.querySelector(':scope > .comentario-texto');
    const modelo=exemplo?.querySelector(':scope > .exemplo-lido');
    const escrita=pratica?.querySelector(':scope > .treino-autonomo');
    if (!pista || !comentario || !modelo || !escrita) return;
    const tabs=[...unit.querySelectorAll('.etapas-nav > a')];
    if (tabs.length!==etapas.length) return;
    for (const [i,link] of tabs.entries()) {
      const tipo=document.createElement('span');
      tipo.className='percurso-tipo';
      tipo.textContent=['Ler','Exemplo','Praticar'][i];
      const acao=document.createElement('strong');
      acao.textContent=etapas[i];
      link.replaceChildren(tipo,acao);
    }
    unit.classList.add('percurso-leitura');
    const acessos=[...unit.querySelectorAll(':scope > a.aula-unidade')];
    if(acessos.length) {
      const nav=document.createElement('nav');
      nav.className='percurso-acessos';
      nav.setAttribute('aria-label','Leitura, escrita e projeção da unidade');
      acessos[0].before(nav);
      for(const a of acessos) {
        a.setAttribute('aria-label',a.textContent);
        if(a.getAttribute('href').startsWith('aula/')) a.textContent='Projetar';
        else if(a.href.includes('/obras/ler/')) a.textContent='Ler as obras';
        nav.append(a);
      }
      const ferramentas=document.createElement('details');
      const sumario=document.createElement('summary');
      ferramentas.className='caderno-ferramentas-unidade';
      sumario.textContent='Outras atividades';
      ferramentas.append(sumario,...acessos.filter(a => a.hash && !a.pathname.includes('/obras/') && !a.getAttribute('href').startsWith('aula/')));
      nav.append(ferramentas);
    }
    // Mostra a pergunta antes da explicação e a nova situação antes dos treinos opcionais.
    const confronto=document.createElement('details');
    confronto.className='percurso-confronto';
    const resumo=document.createElement('summary');
    resumo.textContent='Conferir a leitura';
    confronto.append(resumo,comentario);
    ler.prepend(pista,confronto);
    const transferencia=exemplo.querySelector('[id$="-transferencia"]');
    if (transferencia) transferencia.after(modelo);
    else exemplo.prepend(modelo);
    const modos=pratica.querySelector(':scope > .caderno-pratica-acoes');
    if (modos) modos.after(escrita);
    else pratica.prepend(escrita);
    const etapasAtuais=[ler,exemplo,pratica];
    const atividade=[confronto,modelo,escrita];
    for (const [i,panel] of etapasAtuais.entries()) {
      const nav=panel.querySelector(':scope > .avancar-etapa');
      const link=nav?.querySelector('a');
      if (!link) continue;
      if (i<2) link.textContent=etapas[i+1]+' →';
      else {
        const proxima=document.getElementById(link.hash.slice(1));
        const entrada=proxima?.matches('section.unit') && document.querySelector('#sumario a[href="#'+proxima.id+'-excerto"]');
        if (entrada) {
          link.href=entrada.hash;
          link.textContent='Começar a unidade '+proxima.id.slice(1)+' · '+entrada.querySelector('strong').textContent;
        }
      }
      atividade[i].after(nav);
      const secundario=i===0 ? ler.querySelector('.materia [id]') :
        i===1 ? pista : pratica.querySelector('.aplicar-lingua[id]');
      if (secundario) {
        if (!secundario.id) secundario.id=unit.id+'-passagem';
        const voltar=document.createElement('a');
        voltar.className='percurso-consulta';
        voltar.href='#'+secundario.id;
        voltar.textContent=['Consultar a matéria','Reler o excerto','Explorar a língua'][i];
        nav.append(voltar);
      }
    }
  }

  function addReadingReturn() {
    const params = new URLSearchParams(location.search);
    const session = params.get('sessao');
    const target = document.getElementById(location.hash.slice(1));
    const block = target?.closest('.oficina-da-unidade,.oficina-origem,.materia,.aplicar-lingua');
    let destination, label;
    if (/^s[0-9]{2,3}\/(?:aquecer|ler|escrever|corrigir|fechar)$/.test(session || '')) {
      destination = new URL('../../exame/', location.href);
      if (params.get('projetar') === '1') destination.searchParams.set('projetar','1');
      destination.hash = session;
      label = 'Voltar à sessão de exame';
    } else if (block?.matches('.oficina-da-unidade')) {
      const exam = params.get('aulaExame');
      const lesson = params.get('aula') || params.get('licao');
      if (/^s[0-9]{2}$/.test(exam || '')) {
        destination = new URL('../../exame/aula/', location.href);
        destination.searchParams.set('sessao', exam);
        label = 'Voltar à aula de exame';
      } else if (/^m[1-9]-f\d{2,3}$/.test(lesson || '') && lesson.split('-')[0] === document.body.dataset.module) {
        if (params.has('aula')) {
          destination = new URL('../../aula/', location.href);
          destination.searchParams.set('licao', lesson);
          label = 'Voltar à aula comentada';
        } else {
          destination = new URL('../licao-' + lesson + '/', location.href);
          label = 'Voltar à lição';
        }
      }
      if (destination && (exam || params.has('aula'))) {
        if (params.get('leitura') === '1') destination.searchParams.set('leitura','1');
        const step = params.get('passo');
        if (/^[1-9]\d?$/.test(step || '')) destination.hash = 'passo-' + step;
      }
    }
    if (!destination) return;
    const link = document.createElement('a');
    link.className = 'caderno-regresso-exame';
    link.href = destination.href;
    link.textContent = label;
    if (block) block.append(link);
    else document.querySelector('.entrada-caderno .cover').append(link);
  }

  function vistaColetiva() {
    const sinal='.projected,.aula-projetada,[data-mode="projection"],[data-modo="projecao"]';
    return new URLSearchParams(location.search).get('projetar')==='1' ||
      document.body.matches(sinal) || document.documentElement.matches(sinal);
  }
  function remember(panel) {
    if (vistaColetiva()) return;
    try { localStorage.setItem(key, panel.id); } catch {}
  }
  function showResume() {
    if (vistaColetiva()) {if(resume)resume.hidden=true;return;}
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
    let target = id ? document.getElementById(id) : null;
    if (!target && id) {
      const anterior=/^(u[1-3])-(texto-da-aula|resposta-escrita)$/.exec(id);
      if (anterior) {
        const sufixo=anterior[2]==='texto-da-aula'?'-excerto':'-escrita';
        target=document.getElementById(anterior[1]+sufixo);
        if (target) history.replaceState(history.state,'','#'+target.id);
      }
    }
    document.body.classList.toggle('caderno-no-sumario',!id || target?.closest('#sumario') != null);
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
      target.scrollIntoView({block:'start'});
      const focus = target;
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
  abrirPelasUnidades();
  units.forEach(prepararPercurso);
  let notasImpressas=[];
  window.addEventListener('beforeprint',()=>{
    for (const note of document.querySelectorAll('.percurso-confronto:not([open])')) {
      notasImpressas.push(note); note.open=true;
    }
  });
  window.addEventListener('afterprint',()=>{
    for(const note of notasImpressas) note.open=false;
    notasImpressas=[];
  });
  addReadingReturn();
  route(Boolean(location.hash));
})();
