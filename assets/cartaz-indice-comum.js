/* 06/11/2026: decisão 148. Recursos nativos dos nove índices (nasce de cartaz-m4-piloto.js); sem novo estado de progresso. */
(function () {
  'use strict';
  const main = document.querySelector('main[data-cz-indice]');
  if (!main) return;
  const resources = main.querySelector('.cz-recursos');
  if (!resources) return;
  const moduleRoute = window.location.pathname.match(/\/(m[1-9])(?:\/(?:index\.html)?)?$/);
  const readings = {
    m1: [
      [1, [
        ['quando-o-amor-vira-troca', 'Quando o amor vira troça'],
        ['da-danca-a-espera', 'Da dança à espera']
      ]],
      [2, [
        ['sem-rijamente', 'O que muda sem «rijamente»?'],
        ['ouvir-nao-basta', 'Ouvir não basta']
      ]]
    ],
    m2: [
      [2, [
        ['quem-ouve-ines', 'Quem ouve Inês?'],
        ['o-que-nao-se-compra', 'O que não se compra']
      ]]
    ],
    m3: [
      [1, [['o-presente-muda-o-passado', 'O presente muda o passado?']]],
      [2, [['quem-merece-ser-cantado', 'Quem merece ser cantado?']]]
    ],
    m4: [
      [1, [['vieira-ouvir-o-argumento', 'Quando é que o ouvinte entra no argumento?']]],
      [2, [['garrett-o-silencio-de-manuel', 'Como pode Maria ficar «órfã» com os pais vivos?']]]
    ],
    m5: [
      [1, [
        ['camilo-antes-do-primeiro-capitulo', 'Para que serve contar o fim antes do primeiro capítulo?'],
        ['garrett-ceu-de-papel', 'Quanto vale um céu de papel?']
      ]],
      [2, [
        ['eca-o-tempo-do-ramalhete', 'Porque passa uma década tão depressa em Os Maias?'],
        ['eca-espacos-sociais', 'Quem vai às corridas para ver cavalos?'],
        ['eca-indicios-e-revelacao', 'Quando é que um indício se torna uma certeza?']
      ]]
    ],
    m6: [
      [1, [['antero-a-porta-do-palacio', 'Quem responde ao cavaleiro?']]],
      [2, [['cesario-atraves-da-janela', 'O que se ouve do outro lado da rua?']]]
    ],
    m7: [
      [1, [['pessoa-o-som-da-foice', 'Quem ouve a tristeza na cantiga?']]],
      [2, [['caeiro-o-que-muda', 'Mudam as flores quando muda a luz?']]],
      [3, [['mensagem-a-espada-e-a-bencao', 'Porque pede o poema uma espada e uma bênção?']]]
    ]
  };

  if (moduleRoute && readings[moduleRoute[1]]) {
    for (const [unitNumber, entries] of readings[moduleRoute[1]]) {
      const unitHeader = main.querySelector('[data-unidade="' + unitNumber + '"] .grupo-topo');
      if (!unitHeader) continue;
      const nav = document.createElement('nav');
      nav.className = 'leitura-complementar';
      const label = entries.length === 1 ? 'Caderno de leitura' : 'Cadernos de leitura';
      nav.setAttribute('aria-label', label + ' da unidade ' + unitNumber);
      const caption = document.createElement('p');
      caption.textContent = label;
      const list = document.createElement('ul');
      for (const [slug, title] of entries) {
        const item = document.createElement('li');
        const link = document.createElement('a');
        link.href = './' + slug + '/';
        link.textContent = title;
        item.appendChild(link);
        list.appendChild(item);
      }
      nav.append(caption, list);
      unitHeader.appendChild(nav);
    }
  }

  const gameResources = [
    ['../apoios/apagao/', 'APAGÃO · Rever conceitos'],
    ['../apoios/sala-de-corte/', 'Sala de Corte · Experimentar no texto']
  ];
  const printResources = {
    m3: ['./Os_Lusiadas_10_ano.pdf', 'Os Lusíadas · Caderno para imprimir (PDF)'],
    m4: ['./Vieira_e_Garrett_11_ano.pdf', 'Vieira e Frei Luís de Sousa · Caderno para imprimir (PDF)']
  };
  const resourceNav = resources.querySelector('nav.ligas');
  if (moduleRoute && resourceNav) {
    const moduleId = moduleRoute[1];
    const links = ['m1', 'm2', 'm3'].includes(moduleId) ? gameResources.slice() : [];
    if (printResources[moduleId]) links.push(printResources[moduleId]);
    for (const [href, label] of links) {
      const link = document.createElement('a');
      link.href = href;
      link.textContent = label;
      resourceNav.appendChild(link);
    }
  }

  const examPractice = {
    m1: {
      prompt: 'Que papel tem o mar para a voz de cada cantiga? Como passa uma multidão a agir como uma personagem? Escolhe uma pergunta e procura dois pormenores que te ajudem a responder.',
      sessions: [['s01', 'Comparar o mar em Martim Codax e Mendinho'], ['s02', 'Acompanhar a multidão em Fernão Lopes']]
    },
    m2: {
      prompt: 'O que aprendeu Inês entre o primeiro e o segundo casamento? Confronta uma fala com uma decisão da personagem e explica o que o público percebe nessa diferença.',
      sessions: [['s03', 'Interpretar as duas escolhas de Inês Pereira']]
    },
    m3: {
      prompt: 'Na lírica, observa como duas formas poéticas tratam um tema próximo. Na epopeia, procura o ponto em que o Poeta interrompe a viagem para pensar no que ela revela.',
      sessions: [['s04', 'Comparar um soneto e uma redondilha de Camões'], ['s05', 'Interpretar uma reflexão em Os Lusíadas']],
      year: ['10.º', '../exame/resposta-restrita/', 'Escrever e rever uma resposta restrita']
    },
    m4: {
      prompt: 'Podes seguir o raciocínio do sermão ou descobrir quem sabe o quê em cena. Em cada caso, explica o efeito de uma passagem curta em quem a ouve.',
      sessions: [['s06', 'Seguir o argumento de Vieira'], ['s07', 'Ler o reconhecimento em Frei Luís de Sousa']]
    },
    m5: {
      prompt: 'Em Camilo, pergunta que liberdade tem uma personagem para decidir. Em Eça, escolhe dois pormenores de uma cena e mostra que ideia de Lisboa ou dos seus habitantes te ajudam a construir.',
      sessions: [['s08', 'Explicar uma escolha em Amor de Perdição'], ['s09', 'Ler a crítica social em dois pormenores de Os Maias']]
    },
    m6: {
      prompt: 'Experimenta seguir um pensamento de Antero de estrofe em estrofe ou o olhar de Cesário de rua em rua. Localiza a passagem em que alguma coisa muda.',
      sessions: [['s10', 'Seguir o pensamento de Antero'], ['s11', 'Percorrer a cidade de Cesário']],
      year: ['11.º', '../exame/#s23', 'Organizar uma exposição escrita']
    },
    m7: {
      prompt: 'Escolhe um poema e mostra como um verso sustenta a tua leitura.',
      sessions: [
        ['s12', 'Distinguir experiência e poema no ortónimo'],
        ['s13', 'Comparar os dois rios de Alberto Caeiro'],
        ['s14', 'Ler nas rosas de Ricardo Reis uma atitude perante o tempo'],
        ['s15', 'Explicar uma tensão em Álvaro de Campos'],
        ['s16', 'Interpretar um símbolo em Mensagem']
      ]
    },
    m8: {
      prompt: 'Podes aproximar dois poemas através de uma imagem ou justificar o que inferiste numa passagem de «George». Que palavras permitem defender a tua leitura?',
      sessions: [['s17', 'Comparar dois poemas contemporâneos'], ['s18', 'Ler o que fica implícito em «George»']]
    },
    m9: {
      prompt: 'Escolhe um acontecimento do romance. Experimenta separar aquilo que uma personagem faz do modo como a voz narrativa comenta essa ação.',
      sessions: [['s19', 'Distinguir ação e comentário em Saramago']],
      year: ['12.º', '../exame/provas/', 'Resolver uma prova em cartões']
    }
  };
  const moduleFigure = main.querySelector(':scope > figure.doc');
  if (moduleRoute && moduleFigure) {
    const practice = examPractice[moduleRoute[1]];
    const area = document.createElement('aside');
    area.className = 'exame-modulo';
    area.setAttribute('aria-labelledby', 'exame-modulo-titulo');
    const heading = document.createElement('h2');
    heading.id = 'exame-modulo-titulo';
    heading.textContent = 'Praticar para o exame';
    const prompt = document.createElement('p');
    prompt.textContent = practice.prompt;
    const list = document.createElement('ul');
    for (const [id, title] of practice.sessions) {
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.href = '../exame/#' + id;
      link.textContent = title;
      item.appendChild(link);
      list.appendChild(item);
    }
    area.append(heading, prompt, list);
    if (practice.year) {
      const [year, href, label] = practice.year;
      const yearEnd = document.createElement('p');
      yearEnd.className = 'exame-fim-ano';
      const link = document.createElement('a');
      link.href = href;
      link.textContent = label;
      yearEnd.append('No fim do ' + year + ' ano · ', link);
      area.appendChild(yearEnd);
    }
    moduleFigure.after(area);
  }

  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape' || !resources.open || !resources.contains(document.activeElement)) return;
    resources.open = false;
    resources.querySelector('summary').focus();
  });

  /* 06/11/2026: decisão 173. Abaixo de 640 px, o modo noturno passa para a barra de cima (nav.migalhas, a seguir ao botão de
     projetar que projection-launcher.js lá põe) e o acesso do docente passa para o menu «Recursos do módulo», como no M4
     publicado; nada flutua por cima do texto. A partir de 640 px, os dois voltam ao sítio de sempre, a flutuar no fim do
     <body>. Só se mudam de lugar elementos que já existem (os mesmos rótulos, a mesma ordem entre eles); nada se escreve. */
  /* 06/11/2026: decisão 173, revisão de 6/11: telemóvel é tudo o que não cumpre (min-width: 640px), o mesmo limite do CSS;
     com (max-width: 639px), uma janela com zoom (639,2 px a 125 %) não cumpria nenhum dos dois e os botões flutuavam por
     cima do texto. */
  const desktop = window.matchMedia('(min-width: 640px)');
  function phone() { return !desktop.matches; }
  const bar = document.querySelector('body > nav.migalhas');
  const tools = document.querySelector('body > details.route-teacher-tools');
  /* No M3, no M5 e no M6 há, logo antes, a ligação direta aos guiões (a.teacher-access), no mesmo canto: acompanha o menu e
     fica por baixo do botão, como estava (sai num pedido próprio, decisão 173). */
  /* 07/11/2026: acertos da decisão 173, a ligação repetida saiu do M3, do M5 e do M6 (camada indices_acertos_20261107): twin
     fica null nos nove; o código fica para as páginas com a camada desfeita. */
  const twin = tools && tools.previousElementSibling && tools.previousElementSibling.matches('a.teacher-access')
    ? tools.previousElementSibling : null;
  const home = tools ? tools.nextSibling : null;
  const menu = tools ? tools.querySelector(':scope > nav') : null;
  /* O menu dos materiais traz no HTML o lugar flutuante (position:fixed); dentro dos recursos fica no fluxo. */
  /* 07/11/2026: acertos da decisão 173, o lugar flutuante (position:fixed;left:12px;bottom:64px) passou do style do HTML para
     cartaz-indice-comum.css (só quando o menu está no fim do <body>); o style que fica (camada, largura máxima, espaço interior,
     fundo, cor e contorno) tira-se e repõe-se como antes, e com JavaScript o menu fica onde estava, em todas as larguras. */
  const floatingStyle = menu ? menu.getAttribute('style') : null;
  const holder = document.createElement('div');
  holder.className = 'cz-docente';

  function keepFocus(move) {
    const active = document.activeElement;
    move();
    if (active && active !== document.body && active.isConnected && document.activeElement !== active) {
      active.focus({preventScroll: true});
    }
  }

  function placeTeacher() {
    if (!tools) return;
    if (phone()) { // 06/11/2026: decisão 173, revisão de 6/11 (era phone.matches).
      if (holder.parentNode === resources) return;
      if (twin) holder.appendChild(twin);
      holder.appendChild(tools);
      if (menu) menu.removeAttribute('style');
      resources.appendChild(holder);
    } else {
      if (holder.parentNode !== resources) return;
      const back = home && home.parentNode === document.body ? home : null;
      if (twin) document.body.insertBefore(twin, back);
      document.body.insertBefore(tools, back);
      if (menu && floatingStyle !== null) menu.setAttribute('style', floatingStyle);
      holder.remove();
    }
  }

  function placeNight() {
    const slot = document.querySelector('[data-appearance-control]');
    if (!slot || !bar) return;
    if (phone()) { // 06/11/2026: decisão 173, revisão de 6/11 (era phone.matches).
      if (slot.parentNode === bar) return;
      slot.removeAttribute('data-appearance-floating');
      bar.appendChild(slot);
    } else {
      if (slot.parentNode !== bar) return;
      slot.setAttribute('data-appearance-floating', '');
      document.body.appendChild(slot);
    }
  }

  function place() { keepFocus(function () { placeTeacher(); placeNight(); }); }

  /* O acesso do docente muda já (está no HTML, antes deste script); o modo noturno nasce com appearance.js no
     DOMContentLoaded, e esse ouvinte foi registado antes deste. */
  placeTeacher();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', placeNight, {once: true});
  else placeNight();
  /* 06/11/2026: decisão 173, revisão de 6/11: a mudança ouve-se no (min-width: 640px). */
  if (desktop.addEventListener) desktop.addEventListener('change', place);
  else if (desktop.addListener) desktop.addListener(place);
}());
