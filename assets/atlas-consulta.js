(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const dados = JSON.parse($('catalogo').textContent);
  const editorial = window.ATLAS_EDITORIAL || {};
  const pessoas = new Map([...dados.FIG, ...(editorial.autores || [])].map(p => [p.id, p]));
  const extra = new Map();
  const vozes = new Map();
  let lugares = [];
  const normal = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const escapar = s => String(s ?? '').replace(/[&<>"']/g, x => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
  const texto = s => escapar(s).replace(/_([^_]+)_/g, '<i>$1</i>');
  const destino = u => {
    try {const x = new URL(u, location.href); return /^https?:$/.test(x.protocol) ? x.href : '';} catch {return '';}
  };
  const ler = chave => {try{return JSON.parse(localStorage.getItem(chave));}catch{return null;}};
  const chave = 'pt-atlas-pessoas-guardadas-v1';
  function guardadas() {
    const atual = ler(chave);
    if (Array.isArray(atual)) return new Set(atual);
    return new Set();
  }
  const pais = p => dados.NOME[p.pais] || p.pais || '';
  const area = p => dados.AREA[p.area] || p.area || '';
  const ordem = (a,b) => a.nome.localeCompare(b.nome,'pt');
  const link = (url,rotulo) => destino(url) && url ? '<a href="'+escapar(destino(url))+'">'+texto(rotulo)+'</a>' : texto(rotulo);
  const hiper = p => '<a href="#figura-'+escapar(p.id)+'">'+texto(p.nome)+'</a>';
  const urlPagina = new URL(location.href);
  const raiz = new URL('../',location.href);
  const origem = urlPagina.searchParams.get('origem');
  let voltar = '';
  if (origem && !/[\\:?#]/.test(origem) && !origem.startsWith('/')) {
    const alvo = new URL(origem, raiz);
    if (alvo.origin === raiz.origin && alvo.pathname.startsWith(raiz.pathname)) {
      const ancora = urlPagina.searchParams.get('ancora');
      if (ancora && /^[\w-]{1,100}$/.test(ancora)) alvo.hash = ancora;
      voltar = alvo.href;
    }
  }
  const entrada = location.hash.slice(8);
  function colecao() {
    const todas = [...pessoas.values()].sort(ordem);
    const qs = normal($('pesquisa').value).trim().split(/\s+/).filter(Boolean);
    const salvas = guardadas();
    const visiveis = todas.filter(p => {
      if ($('pais').value && pais(p) !== $('pais').value || $('area').value && area(p) !== $('area').value || $('guardadas').checked && !salvas.has(p.id)) return false;
      const e = extra.get(p.id) || {};
      const campos = [p.nome,pais(p),area(p),p.quem,p.obra?.tm,p.ponte?.licao,...(e.aliases || []),...(e.obras || []).map(x => typeof x === 'string' ? x : x.titulo),...(vozes.get(p.id) || []).flatMap(v=>[v.nome,...(v.aliases||[])])].join(' ');
      return qs.every(q => normal(campos).includes(q));
    });
    $('contagem').textContent = visiveis.length === 1 ? '1 pessoa' : visiveis.length+' pessoas';
    $('lista').innerHTML = visiveis.map(p => '<li>'+hiper(p)+'<small>'+texto([pais(p),area(p)].filter(Boolean).join(' · '))+'</small></li>').join('');
    const mostrarLugares = qs.length && !$('guardadas').checked && !$('area').value && !$('pais').value;
    const encontrados = mostrarLugares ? lugares.filter(l=>qs.every(q=>normal([l.nome,...l.aliases].join(' ')).includes(q))) : [];
    const listaLugares = $('lugares-encontrados');
    if (listaLugares) {
      listaLugares.hidden = !encontrados.length;
      if (encontrados.length) {
        listaLugares.innerHTML = '<h3>Lugares</h3><ul>'+encontrados.map(l=>'<li><a href="lugares/#'+encodeURIComponent(l.id)+'">'+texto(l.nome)+'</a></li>').join('')+'</ul>';
        $('contagem').textContent += ' · '+encontrados.length+(encontrados.length===1?' lugar':' lugares');
      }
    }
    if (!visiveis.length && !encontrados.length) $('contagem').textContent += '. Retira um filtro ou procura por outro nome.';
  }
  function seletores() {
    for (const [id, campo] of [['pais',pais],['area',area]]) {
      const sel = $(id), previa = sel.value;
      sel.length = 1;
      [...new Set([...pessoas.values()].map(campo).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pt')).forEach(v=>sel.add(new Option(v,v)));
      sel.value = previa;
    }
    $('paises-mapa').innerHTML = dados.ORDEM.map(id=>'<a href="#pessoas-'+id+'">'+texto(dados.NOME[id])+'</a>').join(' ');
  }
  function referencias(p, suplemento) {
    const originais = p.fontes || [];
    const enderecos = new Set(originais.flatMap(f => typeof f === 'string' ? [f] :
      f.urls ? f.urls.map(z => z.u) : [f.url || f.u]).filter(Boolean).map(destino));
    const fontesNovas = (suplemento.fontes || []).filter(f => {
      const url = destino(typeof f === 'string' ? f : f.url || f.u);
      if (!url || enderecos.has(url)) return false;
      enderecos.add(url);
      return true;
    });
    const grupos = [...originais,...fontesNovas].map(x => {
      if (typeof x === 'string') return '<li>'+link(x,x)+'</li>';
      if (x.urls) return '<li>'+texto(x.facto)+' '+x.urls.map(z=>link(z.u,z.d)).join(' · ')+'</li>';
      return '<li>'+link(x.url || x.u,x.titulo || x.nome || x.rotulo || x.fonte || x.url || x.u)+'</li>';
    });
    return grupos.length ? '<details><summary>Fontes do perfil</summary><ul>'+grupos.join('')+'</ul></details>' : '';
  }
  function perfil(p, focar) {
    const ficha = $('perfil'), e = extra.get(p.id) || {};
    const autorAtual = entrada === p.id && voltar;
    const papel = {autoria:'Autoria',imagem:'Crédito de imagem',audiovisual:'Participação no vídeo',fonte:'Fonte da passagem',mencao:'Referência nesta leitura'};
    const nomeObra = autorAtual && urlPagina.searchParams.get('obra');
    let contexto = nomeObra ? '<p><strong>'+texto(papel[urlPagina.searchParams.get('papel')] || 'Nesta passagem')+'</strong> · '+texto(nomeObra)+'</p>' : '';
    if (e.contexto && typeof e.contexto === 'string') contexto += '<p>'+texto(e.contexto)+'</p>';
    const obras = p.obra?.tm ? '<section><h3>'+texto(p.obra.tm)+'</h3><p>'+texto([p.obra.tipo,p.obra.ano].filter(Boolean).join(' · '))+'</p><p>'+texto(p.obra.porque)+'</p>'+link(p.obra.liga,p.obra.acao || 'Consultar a obra')+'</section>' : '';
    const outras = [p.ponte,p.comparar].filter(Boolean).map(z=>'<p>'+link(z.url,z.titulo || z.licao)+' · '+texto(z.porque)+'</p>').join('');
    const extraObras = (e.obras || []).map(o=>typeof o === 'string' ? texto(o) : link(o.url,o.titulo || o.nome)).filter(Boolean);
    const locais = [e.onde,e.quando].filter(Boolean).map(s=>'<p>'+texto(s)+'</p>').join('');
    const creditos = (e.creditos||[]).map(c=>'<li>'+texto(c.papel)+' · '+link(c.url,c.titulo)+'</li>').join('');
    const vozesDaPessoa = (vozes.get(p.id)||[]).map(v=>'<li><strong>'+texto(v.nome)+'</strong> · '+texto(v.tipo)+'. '+texto(v.contexto)+'</li>').join('');
    const acao = guardadas().has(p.id) ? 'Retirar das guardadas' : 'Guardar pessoa';
    ficha.innerHTML = '<div class="acoes"><a href="#pessoas-pais">Consultar outras pessoas</a>'+(voltar ? link(voltar,'Voltar à passagem') : '')+'</div><h2>'+texto(p.nome)+'</h2><p class="meta">'+texto([pais(p),p.epoca,area(p)].filter(Boolean).join(' · '))+'</p><p>'+texto(p.quem)+'</p>'+contexto+
      locais+'<button id="guardar-pessoa" type="button" aria-pressed="'+guardadas().has(p.id)+'">'+acao+'</button>'+obras+
      (extraObras.length ? '<p>'+extraObras.join(' · ')+'</p>' : '')+(p.xtra || '')+outras+
      (vozesDaPessoa?'<h3>Vozes literárias</h3><ul>'+vozesDaPessoa+'</ul>':'')+(creditos?'<h3>Participações no site</h3><ul>'+creditos+'</ul>':'')+
      (p.paraTi ? '<details><summary>Uma pergunta sobre a obra</summary><p>'+texto(p.paraTi)+'</p></details>' : '')+referencias(p,e);
    ficha.hidden = false;
    for (const caixa of ficha.querySelectorAll('.at-v[data-yt]')) {
      const botao = caixa.querySelector('button');
      if (!botao || !/^[\w-]{11}$/.test(caixa.dataset.yt)) continue;
      botao.onclick = () => {
        const filme = document.createElement('iframe');
        filme.src = 'https://www.youtube-nocookie.com/embed/' + caixa.dataset.yt;
        filme.title = caixa.dataset.titulo || 'Vídeo do Atlas';
        filme.allowFullscreen = true;
        caixa.replaceChildren(filme);
        filme.focus();
      };
    }
    ficha.querySelectorAll('img[data-grande]').forEach(img => {
      if (img.closest('a') || !destino(img.dataset.grande)) return;
      const a = document.createElement('a');
      a.href = destino(img.dataset.grande);
      a.title = 'Abrir a fotografia no tamanho original';
      img.replaceWith(a); a.append(img);
    });
    $('guardar-pessoa').onclick = () => {
      const salvas = guardadas(), guardar = !salvas.has(p.id);
      if (guardar) salvas.add(p.id); else salvas.delete(p.id);
      try {localStorage.setItem(chave, JSON.stringify([...salvas]));} catch { $('guardar-pessoa').textContent='O navegador não permite guardar';return; }
      $('guardar-pessoa').textContent = guardar ? 'Retirar das guardadas' : 'Guardar pessoa';
      $('guardar-pessoa').setAttribute('aria-pressed',String(guardar));
      colecao();
    };
    if (focar) { ficha.focus({preventScroll:true}); ficha.scrollIntoView({block:'start'}); }
  }
  function filtros() {
    return {pesquisa:$('pesquisa').value, pais:$('pais').value, area:$('area').value, guardadas:$('guardadas').checked};
  }
  function aplicarFiltros(f) {
    for (const id of ['pesquisa','pais','area']) $(id).value = f[id] || '';
    $('guardadas').checked = Boolean(f.guardadas);
  }
  function recordarFiltros() {
    const atual = filtros(), anterior = history.state?.ptAtlasFiltros;
    if (anterior && Object.keys(atual).every(k => atual[k] === anterior[k])) return;
    try {history.replaceState({...history.state,ptAtlasFiltros:atual},'');} catch {}
  }
  function rota(focar=true) {
    const h = location.hash.slice(1);
    const nomePais = h.startsWith('pessoas-') && dados.NOME[h.slice(8)];
    if (history.state?.ptAtlasFiltros) aplicarFiltros(history.state.ptAtlasFiltros);
    else if (nomePais) aplicarFiltros({pais:nomePais});
    recordarFiltros();
    colecao();
    if (h.startsWith('figura-') && pessoas.has(h.slice(7))) { perfil(pessoas.get(h.slice(7)),focar);return; }
    $('perfil').hidden = true;
    if (nomePais && focar) $('pessoas-pais').scrollIntoView();
    if (h === 'atlas-investigar') $('atlas-investigar').scrollIntoView();
  }
  function escolherPais(id) {
    if (!dados.NOME[id]) return;
    const hash = '#pessoas-'+id;
    if (location.hash !== hash) {location.hash=hash;return;}
    aplicarFiltros({pais:dados.NOME[id]});
    recordarFiltros();
    rota();
  }
  $('limpar').onclick = () => {aplicarFiltros({}); recordarFiltros(); colecao(); $('pesquisa').focus();};
  ['pesquisa','pais','area','guardadas'].forEach(id=>$(id).addEventListener('input',()=>{recordarFiltros();colecao();}));
  $('paises-mapa').addEventListener('click',evento=>{
    const a=evento.target.closest('a');
    if (!a || evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) return;
    evento.preventDefault();escolherPais(a.hash.slice('#pessoas-'.length));
  });
  document.querySelectorAll('g[data-pais]').forEach(g=>g.addEventListener('click',()=>escolherPais(g.dataset.pais)));
  window.addEventListener('hashchange',()=>rota());
  window.addEventListener('storage',()=>{colecao();rota(false);});
  seletores();colecao();rota();
  fetch('../assets/atlas-lugares-indice.json').then(r=>r.ok?r.json():[]).then(itens=>{
    lugares=Array.isArray(itens)?itens:[];
    colecao();
  }).catch(()=>{});
  fetch('../assets/atlas-pessoas-citadas.json').then(r=>r.ok?r.json():null).then(banco=>{
    if (!banco?.pessoas) return;
    for (const v of banco.vozes||[]) {if(!vozes.has(v.autorId)) vozes.set(v.autorId,[]);vozes.get(v.autorId).push(v);}
    for (const e of banco.pessoas) {
      extra.set(e.id,e);
      if (!pessoas.has(e.id)) pessoas.set(e.id,{...e,quem:e.quem || e.perfil || e.bio || e.descricao || '',area:e.area || e.tipo,epoca:e.epoca || e.datas || ''});
    }
    seletores();colecao();rota(location.hash.startsWith('#figura-') && $('perfil').hidden);
  }).catch(()=>{});
})();
