/* Projeção da transcrição pública. A edição e as notas do leitor ficam no documento original. */
(() => {
  'use strict';
  const obra = document.querySelector('.texto-obra');
  if (!obra || window.ptProjetarObra) return;
  const pagina = obra.closest('main, .pagina-livro, article') || document.body;
  const limpo = t => String(t || '').replace(/\s+/gu, ' ').trim();
  const titulo = limpo(pagina.querySelector('h1')?.textContent || document.title);
  const autoria = limpo(pagina.querySelector('.rubrica')?.textContent);
  const versos = '.estrofe, .versos-camoes, .bloco-versos';
  const drama = obra.matches('.dramatico,.teatro-vicentino,.teatro') ||
    Boolean(obra.querySelector('.replica,.fala-vicentina,.estrofe strong.verso'));
  const poesia = !drama && Boolean(obra.querySelector(versos));
  const guiao = /\/obras\/ler\/(?:contemporaneos|documentos)\/|\/medieval\/vindel\.html$/i.test(location.pathname);
  if (obra.querySelector('.lista-obras') && !obra.hasAttribute('data-transcricao')) return;
  if ((guiao || obra.querySelector('.edicao-exterior')) && !obra.hasAttribute('data-transcricao') && !drama && !poesia) return;
  if (!obra.querySelector('p,.estrofe,.fala-vicentina,blockquote')) return;
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = new URL('projetar-obra.css', document.currentScript.src).href;
  document.head.append(css);

  const el = (tag, classe, texto) => {
    const n = document.createElement(tag);
    if (classe) n.className = classe;
    if (texto) n.textContent = texto;
    return n;
  };
  const acao = (texto, fn) => {
    const b = el('button', '', texto);
    b.type = 'button';
    b.addEventListener('click', fn);
    return b;
  };
  const ignorar = 'nav,aside,figure,details,table,form,script,style,button,svg,.numero,.rubrica,.fonte,.nota-leitura,.indice-poemas,.pt-indice-painel,[aria-hidden="true"],[hidden]';
  const seccoes = 'h2,h3,h4';
  const copia = (no, destino, manterLigacoes = false) => {
    for (const filho of no.childNodes) {
      if (filho.nodeType === Node.TEXT_NODE) {
        destino.append(filho.textContent);
        continue;
      }
      if (!(filho instanceof Element) || filho.matches(ignorar)) continue;
      if (filho.matches('br')) { destino.append(el('br')); continue; }
      const linha = filho.matches('.verso,.linha-poema,.versos-fala,li');
      if (linha && destino.textContent.trim() && destino.lastChild?.nodeName !== 'BR') destino.append(el('br'));
      const tag = filho.matches('em,i,.indicacao-cenica,.didascalia') ? 'em' :
        filho.matches('strong,b,.personagem') ? 'strong' :
        manterLigacoes && filho.matches('a[href]') && /^https?:$/i.test(filho.protocol) ? 'a' : '';
      const trecho = tag ? el(tag) : destino;
      if (tag) {
        if (tag === 'a') { trecho.href = filho.href; trecho.target = '_blank'; trecho.rel = 'noopener noreferrer'; }
        destino.append(trecho);
      }
      copia(filho, trecho, manterLigacoes);
    }
  };
  function linhasDe(no) {
    const f = el('div');
    copia(no, f);
    for (const br of f.querySelectorAll('br')) br.replaceWith('\n');
    return f.textContent.split(/\n+/).map(limpo).filter(Boolean);
  }
  function separarProsa(texto) {
    const frases = typeof Intl.Segmenter === 'function'
      ? [...new Intl.Segmenter('pt', {granularity:'sentence'}).segment(texto)].map(v=>v.segment)
      : texto.match(/[^.!?…]+(?:[.!?…]+[»”"')\]]*\s*|$)|[.!?…]+/gu) || [texto];
    const partes = [];
    for (const frase of frases) {
      if (partes.length && partes.at(-1).length + frase.length <= 445) partes[partes.length - 1] += frase;
      else partes.push(frase);
    }
    return partes.map(limpo).filter(Boolean);
  }
  function passagensDoParagrafo(no, texto) {
    const marcos = [...no.querySelectorAll('span[id]')].filter(n => !n.closest(ignorar) && limpo(n.textContent));
    if (!marcos.length) return separarProsa(texto).map(t => ({texto:t, marco:null}));
    const partes = [];
    // A frase assinalada pela edição pode começar muito depois do princípio do parágrafo.
    // Dividir nesses limites conserva o destino partilhável e todo o texto que o precede.
    for (let i=0;i<=marcos.length;i++) {
      const r = document.createRange();
      r.selectNodeContents(no);
      if (i) r.setStartBefore(marcos[i-1]);
      if (i<marcos.length) r.setEndBefore(marcos[i]);
      const segmento = linhasDe(r.cloneContents()).join(' ');
      for (const t of separarProsa(segmento)) partes.push({texto:t, marco:marcos[i-1] || null});
    }
    return partes;
  }
  const cartoes = [];
  let recolhido = false;
  function indexar() {
    if (recolhido) return;
    recolhido = true;
    let cab = '', ato = '', ancora = obra, numero = 0, poema = null, blocoCena = null;
    const proprio = no => {
      numero++;
      if (!no.id) {
        let id = 'leitura-passo-' + numero;
        while (document.getElementById(id)) id += '-t';
        no.id = id;
      }
      return no;
    };
    const criar = (tipo, no, nome) => {
      const item = {tipo, no, nome, cab, ancora, nos:[no], indice:cartoes.length};
      cartoes.push(item);
      return item;
    };
    const partes = obra.querySelectorAll('h2,h3,h4,p,blockquote,.fala-vicentina,.bloco-versos,ul.elenco');
    for (const no of partes) {
      if (no.closest(ignorar) || no.parentElement.closest('blockquote,.fala-vicentina,.estrofe,.bloco-versos')) continue;
      if (no.matches(seccoes)) {
        const nome = limpo(no.textContent);
        if (/^a[ct]+o\s/i.test(nome)) ato = nome;
        cab = ato && /^(?:scena|cena)\s/i.test(nome) ? ato + ' · ' + nome : nome;
        ancora = no; poema = null; blocoCena = null;
        continue;
      }
      if (poesia) {
        if (!no.matches(versos)) continue;
        const linhas = linhasDe(no);
        if (!linhas.length) continue;
        proprio(no);
        if (!poema) {
          poema = criar('poema', no, cab || titulo);
          poema.estrofes = [];
        }
        let grupos = [linhas];
        if (no.matches('.versos-camoes') && linhas.length === 14) {
          grupos = [linhas.slice(0,4), linhas.slice(4,8), linhas.slice(8,11), linhas.slice(11)];
        }
        for (const grupo of grupos) {
          const ordinal = poema.estrofes.length + 1;
          const nome = no.querySelector('.numero')?.getAttribute('aria-label') || 'Estrofe ' + ordinal;
          const estrofe = criar('estrofe', no, nome);
          estrofe.linhas = grupo;
          estrofe.poema = poema;
          poema.estrofes.push(estrofe);
        }
        continue;
      }
      const textoLimpo = linhasDe(no).join(' ');
      if (!textoLimpo) continue;
      if (drama) {
        if (obra.matches('.versos-fonte') && !no.matches('.estrofe,.replica,.didascalia,.presencas,.fala-vicentina')) continue;
        proprio(no);
        if (!blocoCena || blocoCena.nos.length >= 3 || blocoCena.extensao + textoLimpo.length > 420) {
          blocoCena = criar('teatro', no, cab || titulo);
          blocoCena.extensao = textoLimpo.length;
        } else {
          blocoCena.nos.push(no);
          blocoCena.extensao += textoLimpo.length;
        }
        continue;
      }
      proprio(no);
      const fragmentos = passagensDoParagrafo(no, textoLimpo);
      fragmentos.forEach(({texto,marco}, n) => {
        const carta = criar('prosa', no, cab || titulo);
        carta.texto = texto; carta.marco = marco; carta.parte = n; carta.partes = fragmentos.length;
      });
    }
  }

  const navega = [...pagina.querySelectorAll('.navega-livro a[href],link[rel=prev], link[rel=next]')];
  const pasta = new URL('./', location.href);
  function localDaObra(href) {
    const url = new URL(href, location.href);
    return url.origin === location.origin && new URL('./', url).pathname === pasta.pathname;
  }
  function adjacente(rel, re) {
    return navega.find(a => localDaObra(a.href) && new URL(a.href).pathname !== location.pathname &&
      (a.relList.contains(rel) || re.test(limpo(a.textContent))));
  }
  const anterior = adjacente('prev', /^anterior$/i);
  const seguinte = adjacente('next', /^(?:seguinte|próxim[oa])$/i);
  const indiceObra = navega.find(a => localDaObra(a.href) && /índice/i.test(a.textContent) && new URL(a.href).pathname !== location.pathname);
  const romance = !drama && !poesia && Boolean(anterior || seguinte);
  const edicao = [...pagina.querySelectorAll('details')].find(d => /^(?:sobre|fonte|crédito).*(?:edição|texto|transcrição)|^fonte/i.test(limpo(d.querySelector(':scope > summary')?.textContent)));
  const fonte = edicao || pagina.querySelector('.fonte,.pass-credito');
  const leituras = new URL(location.pathname, location.origin);
  const indiceDe = alvo => {
    if (!(alvo instanceof Element) || !obra.contains(alvo)) return -1;
    const naPassagem = cartoes.find(c => c.marco && (c.marco === alvo || c.marco.contains(alvo)));
    if (naPassagem) return naPassagem.indice;
    const preciso = cartoes.find(c => c.tipo !== 'poema' && c.nos.some(no => no === alvo || no.contains(alvo)));
    if (preciso) return preciso.indice;
    return cartoes.findIndex(c => c.ancora === alvo || alvo.contains(c.no) || c.ancora.contains(alvo));
  };
  const alvoURL = () => {
    try { return document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch { return null; }
  };
  const caixa = el('dialog','po-tela');
  caixa.setAttribute('aria-label','Projeção da obra');
  const cabecalho = el('header','po-topo');
  const identidade = el('div','po-identidade');
  identidade.append(el('small','',autoria), el('strong','',titulo));
  const escolher = acao('Escolher passagem', () => abrirEscolha());
  const fechar = acao('Fechar', () => caixa.close());
  const fonteBtn = acao('Edição', () => {
    fonteVisivel.hidden = !fonteVisivel.hidden;
    fonteBtn.setAttribute('aria-expanded', String(!fonteVisivel.hidden));
  });
  fonteBtn.hidden = !fonte;
  fonteBtn.setAttribute('aria-expanded','false');
  cabecalho.append(identidade, escolher, fonteBtn, fechar);
  const fonteVisivel = el('aside','po-edicao');
  fonteVisivel.hidden = true;
  if (fonte) {
    if (fonte.matches('details')) {
      for (const filho of fonte.children) {
        if (filho.matches('summary')) continue;
        const p = el('p'); copia(filho, p, true); fonteVisivel.append(p);
      }
    } else copia(fonte, fonteVisivel, true);
  }
  const painelEscolha = el('section','po-escolha');
  painelEscolha.hidden = true;
  const tituloEscolha = el('h2','', romance ? 'Escolher capítulo ou passagem' : 'Escolher passagem');
  tituloEscolha.tabIndex = -1;
  painelEscolha.append(tituloEscolha);
  const rotuloCap = el('label','', 'Capítulo ou parte');
  const capitulos = el('select');
  rotuloCap.append(capitulos);
  rotuloCap.hidden = !indiceObra;
  const rotuloPassagem = el('label','', 'Passagem nesta página');
  const passagens = el('select');
  rotuloPassagem.append(passagens);
  const abrirPassagem = acao('Projetar passagem', () => {
    if (indiceObra && capitulos.value && capitulos.value !== location.pathname) {
      irPara(capitulos.value, '1'); return;
    }
    apresentar(Number(passagens.value) || 0, true);
  });
  painelEscolha.append(rotuloCap, rotuloPassagem, abrirPassagem);
  const area = el('section','po-palco');
  const ref = el('p','po-referencia');
  const texto = el('div','po-texto');
  texto.tabIndex = 0;
  texto.setAttribute('aria-label','Texto projetado');
  area.append(ref,texto);
  const rodape = el('footer','po-rodape');
  const nave = el('div','po-navegacao');
  const atras = acao('Anterior', () => avancar(-1));
  const numeroCartao = el('output','po-numero');
  numeroCartao.setAttribute('aria-live','polite');
  const frente = acao('Seguinte', () => avancar(1));
  nave.append(atras, numeroCartao, frente);
  const ferramentas = el('div','po-ferramentas');
  const ampliarEstrofe = acao('Ampliar estrofe', () => {
    const c = cartoes[atual];
    if (c.tipo === 'estrofe') { apresentar(c.poema.indice, true); return; }
    const primeira = c.estrofes?.[0];
    if (primeira) apresentar(primeira.indice, true);
  });
  const diminuir = acao('A−', () => corpo(-1));
  diminuir.setAttribute('aria-label','Diminuir letra');
  const aumentar = acao('A+', () => corpo(1));
  aumentar.setAttribute('aria-label','Aumentar letra');
  const sublinhar = acao('Sublinhar', () => marcar());
  const limpar = acao('Apagar sublinhados', () => {
    marcas.clear(); apresentar(atual, true);
  });
  sublinhar.disabled = true;
  limpar.hidden = true;
  ferramentas.append(ampliarEstrofe, diminuir, aumentar, sublinhar, limpar);
  rodape.append(nave, ferramentas);
  caixa.append(cabecalho,fonteVisivel,painelEscolha,area,rodape);
  document.body.append(caixa);
  const lancar = acao('Projetar obra', () => abrir());
  lancar.className = 'po-abrir';
  lancar.setAttribute('aria-haspopup','dialog');
  obra.before(lancar);
  let atual = 0, escala = 0, opcoesProntas = false, procurouCapitulos = false, selecao = null, origem = null;
  const marcas = new Map();
  const poemas = () => cartoes.filter(c => c.tipo === 'poema');
  function corpo(delta) {
    escala = Math.min(5,Math.max(-3,escala + delta));
    caixa.style.setProperty('--po-escala', String(1 + escala * .12));
    diminuir.disabled = escala === -3; aumentar.disabled = escala === 5;
  }
  function linhaDoPoema(c, pai) {
    const p = el('p','po-estrofe');
    for (const [i,linha] of c.linhas.entries()) { if(i) p.append(el('br')); p.append(linha); }
    pai.append(p);
    return p;
  }
  function renderizar(c) {
    texto.replaceChildren();
    texto.dataset.tipo = c.tipo;
    if (c.tipo === 'poema') {
      for (const estrofe of c.estrofes) {
        const bloco = linhaDoPoema(estrofe,texto);
        bloco.dataset.poEstrofe = String(estrofe.indice);
      }
    } else if (c.tipo === 'estrofe') linhaDoPoema(c,texto);
    else if (c.tipo === 'teatro') {
      for (const no of c.nos) {
        const p = el('p',no.matches('.didascalia,.presencas') ? 'po-dida' : '');
        copia(no,p); texto.append(p);
      }
    } else texto.append(el('p','',c.texto));
    texto.scrollTop = 0; area.scrollTop = 0;
    aplicarMarcas();
  }
  function posicao(dir) {
    const c = cartoes[atual];
    if (c.tipo === 'poema') {
      const lista = poemas();
      return lista[lista.indexOf(c) + dir]?.indice ?? (dir < 0 ? -1 : cartoes.length);
    }
    return atual + dir;
  }
  function irPara(link, n) {
    const url = new URL(link, location.href);
    url.searchParams.set('projetar','1'); url.searchParams.set('cartao',n);
    location.assign(url.href);
  }
  function avancar(dir) {
    if (!painelEscolha.hidden) return;
    const n = posicao(dir);
    if (n >= 0 && n < cartoes.length) { apresentar(n, false); return; }
    const proxima = dir > 0 ? seguinte : anterior;
    if (proxima) irPara(proxima.href, dir > 0 ? '1' : 'ultimo');
  }
  function urls(c) {
    const leitura = new URL(leituras.href);
    leitura.hash = (c.marco || c.no).id;
    const projecao = new URL(leitura.href);
    projecao.searchParams.set('projetar','1'); projecao.searchParams.set('cartao',String(c.indice + 1));
    return {leitura,projecao};
  }
  function anunciar(c) {
    const {leitura,projecao} = urls(c);
    caixa.dataset.poLeitura = leitura.href;
    // O leitor normal volta ao parágrafo, à fala ou à estrofe que originou o cartão.
    history.replaceState(history.state,'',projecao.href);
    const detalhe = {cartao:c.indice+1,total:cartoes.length,urlLeitura:leitura.href,urlProjecao:projecao.href,trecho:c.nome};
    document.dispatchEvent(new CustomEvent('pt:cartao-obra',{detail:detalhe}));
    try {
      if (parent !== window && parent.location.origin === location.origin)
        parent.document.dispatchEvent(new CustomEvent('pt:cartao-obra',{detail:detalhe}));
    } catch { /* Projeção autónoma num enquadramento de outra origem. */ }
  }
  function apresentar(n, focar) {
    if (!Number.isInteger(n) || !cartoes[n]) return;
    atual = n;
    const c = cartoes[n];
    painelEscolha.hidden = true; area.hidden = false; rodape.hidden = false;
    fonteVisivel.hidden = true; fonteBtn.setAttribute('aria-expanded','false');
    selecao = null; sublinhar.disabled = true;
    ref.textContent = c.tipo === 'estrofe' ? c.poema.nome + ' · ' + c.nome : c.nome;
    if (c.tipo === 'prosa' && c.partes > 1) ref.textContent += ' · ' + (c.parte+1) + '/' + c.partes;
    const proximo = posicao(1), previo = posicao(-1);
    atras.disabled = previo < 0 && !anterior;
    frente.disabled = proximo >= cartoes.length && !seguinte;
    atras.textContent = previo < 0 && anterior ? (romance ? 'Capítulo anterior' : 'Parte anterior') : 'Anterior';
    frente.textContent = proximo >= cartoes.length && seguinte ? (romance ? 'Capítulo seguinte' : 'Parte seguinte') : 'Seguinte';
    numeroCartao.textContent = c.tipo === 'poema' ? 'Poema ' + (poemas().indexOf(c)+1) + ' de ' + poemas().length :
      c.tipo === 'estrofe' ? c.nome + ' de ' + c.poema.estrofes.length : (n+1) + ' de ' + cartoes.length;
    ampliarEstrofe.hidden = c.tipo !== 'poema' && c.tipo !== 'estrofe';
    ampliarEstrofe.textContent = c.tipo === 'estrofe' ? 'Poema inteiro' : 'Ampliar estrofe';
    renderizar(c);
    limpar.hidden = !marcas.size;
    if (focar) texto.focus({preventScroll:true});
    anunciar(c);
  }

  function nomeOpcao(c) {
    if (c.tipo === 'poema') return c.nome + ' · poema inteiro';
    const excerto = c.texto || c.linhas?.[0] || limpo(c.no.textContent);
    const inicio = excerto.length > 72 ? excerto.slice(0,69).trimEnd()+'…' : excerto;
    const nome = c.tipo === 'estrofe' ? c.nome : String(c.indice+1);
    return nome + ' · ' + inicio;
  }
  function prepararOpcoes() {
    if (opcoesProntas) return;
    opcoesProntas = true;
    let grupo, anteriorCab;
    for (const c of cartoes) {
      const nome = c.tipo === 'estrofe' ? c.poema.nome : c.cab;
      if (nome !== anteriorCab || !grupo) {
        grupo = nome ? el('optgroup') : passagens;
        if (nome) { grupo.label = nome; passagens.append(grupo); }
        anteriorCab = nome;
      }
      grupo.append(new Option(nomeOpcao(c),String(c.indice)));
    }
    capitulos.append(new Option(titulo,location.pathname));
  }
  async function carregarCapitulos() {
    if (procurouCapitulos || !indiceObra) return;
    procurouCapitulos = true;
    try {
      const resposta = await fetch(indiceObra.href);
      if (!resposta.ok) return;
      const doc = new DOMParser().parseFromString(await resposta.text(),'text/html');
      const lista = new Map();
      for (const a of doc.querySelectorAll('main a[href],.pagina-livro a[href]')) {
        const u = new URL(a.getAttribute('href'),indiceObra.href);
        if (!localDaObra(u.href) || !/\.html$/i.test(u.pathname) || /\/index\.html$/i.test(u.pathname)) continue;
        const nome = limpo(a.textContent);
        if (nome && !/^(?:começar|continuar|ler agora)/i.test(nome)) lista.set(u.pathname,nome);
      }
      if (lista.has(location.pathname)) {
        capitulos.replaceChildren(...[...lista].map(([href,nome])=>new Option(nome,href,false,href===location.pathname)));
      }
    } catch { /* A escolha das passagens desta página funciona também sem rede. */ }
  }
  capitulos.addEventListener('change',()=> { passagens.disabled = capitulos.value !== location.pathname; });
  function abrirEscolha() {
    prepararOpcoes(); carregarCapitulos();
    delete caixa.dataset.poLeitura;
    passagens.value = String(atual);
    capitulos.value = location.pathname; passagens.disabled = false;
    area.hidden = true; rodape.hidden = true; painelEscolha.hidden = false;
    tituloEscolha.focus({preventScroll:true});
  }
  function abrir(alvo) {
    indexar();
    if (!cartoes.length) return false;
    const parametros = new URLSearchParams(location.search);
    const pedido = parametros.get('cartao');
    const proj = parametros.get('projetar') === '1';
    if (!caixa.open) {
      origem = document.activeElement;
      caixa.showModal(); document.documentElement.classList.add('po-em-leitura');
    }
    const origemAlvo = typeof alvo === 'string' ? document.getElementById(alvo.replace(/^#/,'')) : alvo;
    let n = indiceDe(origemAlvo);
    if (n === -1 && proj && pedido === 'ultimo') n = cartoes.length-1;
    if (n === -1 && proj && /^\d+$/.test(pedido || '')) n = Math.min(cartoes.length-1,Math.max(0, Number(pedido)-1));
    if (n === -1) n = indiceDe(alvoURL());
    if (n < 0 && romance) abrirEscolha();
    else apresentar(Math.max(0,n),true);
    return true;
  }
  function selecionar() {
    if (!caixa.open) return;
    const s = getSelection();
    if (!s?.rangeCount || s.isCollapsed) return;
    const r = s.getRangeAt(0);
    if (!texto.contains(r.commonAncestorContainer) || !s.toString().trim()) return;
    const inicio = document.createRange();
    inicio.selectNodeContents(texto); inicio.setEnd(r.startContainer,r.startOffset);
    const a = inicio.toString().length;
    selecao = [a,a+r.toString().length];
    sublinhar.disabled = false;
  }
  function marcar() {
    selecionar();
    if (!selecao) return;
    const lista = marcas.get(atual) || [];
    lista.push(selecao); marcas.set(atual,lista); selecao = null;
    getSelection()?.removeAllRanges(); sublinhar.disabled = true;
    renderizar(cartoes[atual]); limpar.hidden = false;
  }
  function aplicarMarcas() {
    const zonas = marcas.get(atual);
    if (!zonas?.length) return;
    const walker = document.createTreeWalker(texto,NodeFilter.SHOW_TEXT);
    const nos = []; let pos = 0;
    while (walker.nextNode()) {
      const no = walker.currentNode;
      nos.push([no,pos]); pos += no.length;
    }
    for (const [no,base] of nos) {
      const fim = base + no.length;
      const cortes = [...new Set([base,fim,...zonas.flat().filter(x=>x>base && x<fim)])].sort((a,b)=>a-b);
      if (!zonas.some(([a,b])=>a<fim && b>base)) continue;
      const frag = document.createDocumentFragment();
      for (let n=1;n<cortes.length;n++) {
        const a=cortes[n-1], b=cortes[n], t=no.textContent.slice(a-base,b-base);
        frag.append(zonas.some(([i,j])=>i<=a && j>=b) ? el('mark','po-marca',t) : t);
      }
      no.replaceWith(frag);
    }
  }
  texto.addEventListener('pointerup',selecionar);
  document.addEventListener('selectionchange',selecionar);
  sublinhar.addEventListener('pointerdown', e => e.preventDefault());
  caixa.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.target.matches('input,select,textarea') || !painelEscolha.hidden) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault(); e.stopPropagation(); avancar(e.key === 'ArrowRight' ? 1 : -1);
    } else if (e.key === '+' || e.key === '-') {
      e.preventDefault(); e.stopPropagation(); corpo(e.key === '+' ? 1 : -1);
    }
  });
  caixa.addEventListener('close', () => {
    document.documentElement.classList.remove('po-em-leitura');
    marcas.clear(); selecao = null;
    const c = cartoes[atual];
    if (c && painelEscolha.hidden) {
      history.replaceState(history.state,'',urls(c).leitura.href);
      (c.marco || c.no).scrollIntoView({block:'center'});
    } else {
      const url = new URL(location.href); url.searchParams.delete('projetar'); url.searchParams.delete('cartao');
      history.replaceState(history.state,'',url.href);
    }
    (origem instanceof HTMLElement && origem !== document.body ? origem : lancar).focus({preventScroll:true});
  });
  window.ptProjetarObra = abrir;
  const inicio = new URLSearchParams(location.search);
  if (inicio.get('projetar') === '1') abrir();
  else if (/^#leitura-passo-/.test(location.hash)) {
    indexar(); alvoURL()?.scrollIntoView({block:'center'});
  }
})();
