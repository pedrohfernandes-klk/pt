/* A ficha acompanha a referência à pessoa e conserva o lugar de leitura. */
(() => {
  'use strict';
  const script = document.currentScript;
  if (!script) return;
  const raiz = new URL('../', script.src);
  if (location.origin !== raiz.origin || !location.pathname.startsWith(raiz.pathname)) return;
  const origem = location.pathname.slice(raiz.pathname.length) || 'index.html';
  if (/^atlas(?:\/|$)/.test(origem)) return;

  const alvos = ['.pagina-livro > .rubrica', '.capa .sub', 'header.topo .rot', '.pt-intro-excerto figcaption',
    '.pt-intro-fonte', '.rc-fonte', '.credito-video', '.video-autor > h4', '.ml-documento figcaption small',
    '.oficina-imagem figcaption small', '.excerto-foco figcaption', '.pass-fonte', '[data-credito-editorial]',
    'main p','main figcaption','main li','main h1','main h2','main h3','main h4',
    'article p','article figcaption','.aula-projetada p','.pv-autor'].join(',');
  const excluir = 'a,button,summary,nav,form,dialog,textarea,input,select,script,style,[contenteditable="true"],' +
    '.texto-obra,.rc-passos,blockquote,q,[data-anotar-unidade],.nota-pessoal,[data-nota-pessoal],.pt-voz,.pt-ouvir,.retoma-estudo,[data-pergunta-docente],.lp-pergunta-mostrada';
  const limpo = t => t.trim().replace(/\s+/g,' ');
  const chave = nome => limpo(nome).normalize('NFC').toLocaleLowerCase('pt');
  const seguro = nome => nome.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  let catalogo;

  async function indice() {
    const r = await fetch(new URL('assets/atlas-pessoas-citadas.json',raiz));
    if (!r.ok) throw new Error('Inventário indisponível');
    const dados = await r.json();
    const nomes = new Map();
    const vozes = new Set((dados.vozes || []).flatMap(p => [p.nome,...(p.aliases || [])]).filter(Boolean).map(chave));
    for (const p of dados.pessoas || []) {
      if (!p.id || !p.nome || !/^[\w-]+$/u.test(p.id)) continue;
      for (const forma of [p.nome,...(p.aliases || [])]) {
        if (typeof forma !== 'string' || limpo(forma).length < 3) continue;
        const n = chave(forma);
        if (vozes.has(n)) continue;
        if (nomes.has(n) && nomes.get(n)?.id !== p.id) nomes.set(n,null);
        else if (!nomes.has(n)) nomes.set(n,p);
      }
    }
    const formas = [...nomes].filter(([,p])=>p).map(([nome])=>seguro(nome)).sort((a,b)=>b.length-a.length);
    if (!formas.length) return null;
    return {nomes, pessoas:new Map(dados.pessoas.map(p=>[p.id,p])), re:new RegExp('(?<![\\p{L}\\p{N}])(' + formas.join('|') + ')(?![\\p{L}\\p{N}])','giu')};
  }

  function contexto(el, nome) {
    const ficha = el.closest('.ficha-video');
    const fig = el.closest('figure');
    const livro = el.closest('.pagina-livro');
    if (ficha) return ['audiovisual',ficha.querySelector('.credito-video cite')?.textContent];
    if (fig?.querySelector('img')) return ['imagem',fig.querySelector('img').alt];
    if (livro) return [el.matches('.rubrica,[data-credito-editorial]')?'autoria':'mencao',livro.querySelector('h1')?.textContent];
    if (el.closest('.video-autor')) return ['audiovisual',el.closest('.video-autor').querySelector('.credito-video cite')?.textContent];
    if (!el.matches('.pt-intro-fonte,.rc-fonte,.pass-fonte,[data-credito-editorial],figcaption,small,.pv-autor') && !fig) {
      const pergunta = el.closest('.pt-estudo-texto')?.querySelector(':scope > summary');
      return ['mencao',pergunta?.textContent || el.closest('section,article')?.querySelector('h2,h3,h4')?.textContent || document.querySelector('main h1')?.textContent || document.title];
    }
    const titulo = el.querySelector('cite,i')?.textContent;
    const credito = el.querySelector('input,textarea,[contenteditable],[data-nota-pessoal],[data-anotar-unidade]') ? '' : limpo(el.textContent);
    return ['fonte',titulo || (credito && credito !== nome && credito.length < 205 ? credito : document.title.split(' · Português')[0])];
  }

  function ligar(el, dados) {
    if (!el.isConnected || el.closest(excluir) || el.children.length && el.matches('li') && el.querySelector('p,li') || el.textContent.length > 6000) return;
    const usados = new Set([...el.querySelectorAll('a[data-pessoa-atlas]')].map(a=>a.dataset.pessoaAtlas));
    const walker = document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
    const textos = [];
    while (walker.nextNode()) {
      const no = walker.currentNode;
      if (!no.parentElement.closest(excluir)) textos.push(no);
    }
    for (const no of textos) {
      const str = no.textContent;
      const partes = document.createDocumentFragment();
      let inicio = 0;
      for (const achado of str.matchAll(dados.re)) {
        const nome = achado[0], p = dados.nomes.get(chave(nome));
        if (!p || usados.has(p.id)) continue;
        const antes = str.slice(0,achado.index);
        if (/(?:casa|museu|fundação|escolas?|biblioteca|instituto|teatro|cátedra|colégio)\s+(?:(?:de|do|da)\s+)?$/iu.test(antes)) continue;
        if (no.parentElement.closest('.credito-video cite') &&
            !/(?:[»”"]\s*,?\s*de|(?:leitura|voz|encenação|realização|interpretação)\s+de|\bpor)\s+$/iu.test(antes)) continue;
        // Um apelido curto só vale como etiqueta isolada ou como parte de uma atribuição explícita.
        if (!nome.includes(' ') && !(nome === p.nome || limpo(str) === nome ||
            str.split(/[·,;|]/).some(s=>limpo(s) === nome) || /^(Camões|Garrett|Saramago|Cesário|Antero|Eça|Bocage|Codax)$/.test(nome) ||
            nome === 'Pessoa' && /(?:Fernando|poeta|poesia|heterónimos?|poética|obra|versos?|ortónimo|em|por|de)\s+$/iu.test(antes))) continue;
        const [papel,titulo] = contexto(el,nome);
        const url = new URL('atlas/',raiz);
        url.searchParams.set('obra',limpo(titulo || document.title).slice(0,200));
        url.searchParams.set('origem',origem);
        url.searchParams.set('papel',papel);
        const ancora = el.closest('[id]')?.id;
        if (ancora && /^[\w-]{1,100}$/.test(ancora) && !/^(?:root|main|texto|conteudo)$/.test(ancora)) url.searchParams.set('ancora',ancora);
        url.hash = 'figura-' + p.id;
        const a = document.createElement('a');
        a.href = url.href; a.className = 'pt-pessoa-atlas'; a.dataset.pessoaAtlas = p.id;
        a.textContent = nome;
        a.setAttribute('aria-description','Abrir ficha no Atlas');
        a.setAttribute('aria-haspopup','dialog');
        partes.append(str.slice(inicio,achado.index),a);
        usados.add(p.id); inicio=achado.index+nome.length;
      }
      if (inicio) { partes.append(str.slice(inicio)); no.replaceWith(partes); }
    }
  }

  const pendentes = new Set();
  let emCurso = false;
  function semMarcaDeJogo(el) {
    // O atalho continua a abrir a pessoa. Só desaparecem a marca de coleção e o selo associado.
    const antigos = el.matches('a[data-fig]') ? [el] : el.querySelectorAll('a[data-fig]');
    for (const a of antigos) {
      if (!a.href || new URL(a.href).pathname !== new URL('atlas/',raiz).pathname) continue;
      a.removeAttribute('data-fig');
      a.classList.remove('feito');
      a.querySelector('[data-atlas-estado]')?.remove();
    }
  }
  function agendar(no) {
    if (no.nodeType !== Node.ELEMENT_NODE || no.matches('script,style,svg,.pt-pessoa-atlas')) return;
    semMarcaDeJogo(no);
    if (no.matches(alvos)) pendentes.add(no);
    for (const el of no.querySelectorAll(alvos)) pendentes.add(el);
    if (!pendentes.size || emCurso) return;
    emCurso = true;
    (catalogo ||= indice()).then(dados=>{
      if (dados) for (const el of pendentes) ligar(el,dados);
    }).catch(()=>{}).finally(()=>{pendentes.clear(); emCurso=false;});
  }
  function iniciar() {
    const css = document.createElement('link');
    css.rel='stylesheet'; css.href=new URL('assets/atlas-creditos.css',raiz);
    document.head.append(css);
    const popup = document.createElement('script');
    popup.src = new URL('assets/atlas-ficha.js',raiz);
    document.head.append(popup);
    document.addEventListener('pt:atlas-pedido',async e=>{
      const {id,mostrar} = e.detail;
      try {const d = await (catalogo ||= indice()); mostrar(d?.pessoas.get(id));} catch {mostrar(null);}
    });
    agendar(document.body);
    const observer = new MutationObserver(lote=>{
      for (const mudanca of lote) for (const no of mudanca.addedNodes) agendar(no);
    });
    observer.observe(document.body,{childList:true,subtree:true});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',iniciar,{once:true});
  else iniciar();
})();
