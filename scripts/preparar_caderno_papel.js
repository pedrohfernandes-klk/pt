// Executado só na cópia da página que o Chromium imprime.
({ numeroUnidades, modulo, prosa, vinheta }) => {
  const main = document.querySelector('main');
  const unidades = [...main.querySelectorAll(':scope > .unit')];
  const respostas = main.querySelector(':scope > .answers');
  const titulo = main.querySelector('h1')?.textContent.trim();
  if (!titulo || unidades.length !== numeroUnidades || !respostas ||
      respostas.querySelectorAll(':scope > section').length !== numeroUnidades) {
    throw new Error('A fonte não contém o título, as unidades e as respetivas respostas.');
  }
  if (modulo && (!main.querySelector('.panorama') || !main.querySelector('.chaves-novas') ||
      main.querySelectorAll('.oficinas-papel .folha-unidade').length !== numeroUnidades)) {
    throw new Error('Faltam o panorama, as respostas ou as oficinas de papel pré-existentes.');
  }
  if (!modulo && (!main.querySelector('.revisao-escrita') || !main.querySelector('.resolucoes-revisao'))) {
    throw new Error('A ficha complementar não contém a secção de revisão e as suas resoluções.');
  }
  const criar = (tag, texto) => {
    const el = document.createElement(tag);
    el.textContent = texto;
    return el;
  };
  document.documentElement.classList.add('edicao-pdf');
  if (prosa) main.querySelectorAll('.passagem blockquote').forEach(el => el.classList.add('excerto-prosa'));
  const sumario = document.createElement('header');
  sumario.className = 'indice-pdf';
  if (vinheta) {
    const imagem = document.createElement('img');
    imagem.src = vinheta;
    imagem.alt = '';
    imagem.className = 'vinheta-pdf';
    sumario.append(imagem);
  }
  const cabecalho = main.querySelector('.cover .meta')?.cloneNode(true);
  cabecalho?.querySelectorAll('[aria-hidden="true"],button').forEach(el => el.remove());
  const rubrica = criar('p', cabecalho?.textContent.trim() || 'Português');
  rubrica.className = 'meta';
  sumario.append(rubrica, criar('h1', titulo), criar('h2', 'Sumário'));
  const lista = document.createElement('ul');
  sumario.append(lista);
  main.prepend(sumario);
  const adicionarAoIndice = (el, texto, id) => {
    if (!el) return;
    if (!el.id) el.id = id;
    const item = document.createElement('li');
    const link = criar('a', texto);
    link.setAttribute('href', '#' + el.id);
    item.append(link);
    lista.append(item);
  };
  adicionarAoIndice(main.querySelector('.panorama'), 'Visão de conjunto', 'pdf-panorama');
  const criterios = [];
  const modelos = [];
  for (const [i, unidade] of unidades.entries()) {
    const nome = unidade.querySelector('h2').textContent.trim();
    const prefixo = modulo ? 'Unidade ' : 'Leitura ';
    adicionarAoIndice(unidade, prefixo + (i + 1) + ' · ' + nome, 'pdf-unidade-' + (i + 1));
    if (!modulo) continue;
    const seccao = unidade.querySelector('.oficina-da-unidade');
    const oficina = seccao?.querySelector('.oficina-textual');
    const revisao = oficina?.querySelector('.oficina-revisao');
    const modelo = revisao?.querySelector('details p');
    if (!modelo || !oficina.querySelector('.oficina-fontes > p') ||
        !oficina.querySelector('blockquote') || revisao.querySelectorAll('li').length !== 2) {
      throw new Error('Oficina ou matéria do manual incompleta na unidade ' + (i + 1));
    }
    const nomeOficina = seccao.querySelector('h3').textContent.trim();
    adicionarAoIndice(seccao, 'Oficina · ' + nomeOficina, 'pdf-oficina-' + (i + 1));
    const resolucao = document.createElement('article');
    resolucao.append(criar('h3', prefixo + (i + 1) + ' · ' + nomeOficina), modelo.cloneNode(true));
    modelos.push(resolucao);
    modelo.closest('details').remove();
    revisao.querySelector('summary').textContent = 'Critérios de revisão';
    const enunciado = oficina.querySelector('.oficina-trabalho > p:nth-of-type(2)');
    const pauta = document.createElement('div');
    pauta.className = 'resposta-pautada-pdf';
    pauta.setAttribute('aria-hidden', 'true');
    enunciado.after(pauta);
    const pista = oficina.querySelector('.oficina-trabalho > details:first-of-type > summary');
    if (pista) pista.textContent = 'Pista de escrita';
    const apoio = document.createElement('div');
    apoio.className = 'apoio-oficina-pdf';
    const notas = oficina.querySelectorAll('.oficina-pagina > details');
    apoio.append(revisao, ...notas);
    if (pista) apoio.prepend(pista.parentElement);
    oficina.querySelector('.oficina-colunas').after(apoio);
    criterios.push(enunciado.textContent.trim(), modelo.textContent.trim(),
      oficina.querySelector('.oficina-fontes > p').textContent.trim());
  }
  adicionarAoIndice(main.querySelector('.revisao-escrita'), 'Rever uma resposta', 'pdf-revisao');
  adicionarAoIndice(respostas, 'Respostas comentadas', 'pdf-respostas');
  adicionarAoIndice(main.querySelector('.chaves-novas'), 'Conferir o estudo', 'pdf-conferir');
  adicionarAoIndice(main.querySelector('.resolucoes-revisao'), 'Resoluções da revisão', 'pdf-resolucoes');
  if (modelos.length) {
    const chave = document.createElement('section');
    chave.className = 'resolucoes-oficinas-pdf';
    chave.append(criar('h2', 'Respostas possíveis das oficinas de leitura'), ...modelos);
    adicionarAoIndice(chave, chave.querySelector('h2').textContent, 'pdf-respostas-oficinas');
    main.querySelector('.chaves-novas').after(chave);
  }
  adicionarAoIndice(main.querySelector('.oficinas-papel'), 'Oficinas de preparação para o exame', 'pdf-oficinas-exame');
  // Estas explicações estão fechadas no ecrã. O Apagão e os outros exercícios
  // anteriores já têm enunciados e soluções próprios na sua edição de papel.
  for (const caixa of main.querySelectorAll('.panorama-toggle, .oficina-textual details:not([data-rascunho]), .rever-aula details, .oficina-foco details, .quadro-da-aula > details, .cartao-leitura details')) {
    caixa.open = true;
  }
  for (const imagem of main.querySelectorAll('img')) {
    imagem.loading = 'eager';
  }
  document.title = titulo + ' · Português';
  return { titulo, criterios };
}
