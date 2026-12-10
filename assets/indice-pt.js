(() => {
  'use strict';
  const base = new URL('../', document.currentScript.src);
  const local = location.pathname.slice(base.pathname.length).replace(/index\.html$/, '');
  if (self !== top || local.startsWith('projetar/') || new URLSearchParams(location.search).get('projetar') === '1') return;
  const classView = /^(?:aula|exame\/aula|m[1-9]\/estudo\/aula)(?:\/|$)/.test(local);
  const url = path => new URL(path, base).href;
  const make = (tag, cls, value) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (value) n.textContent = value;
    return n;
  };
  function link(label, path, cls) {
    const a = make('a', cls, label);
    a.href = url(path);
    return a;
  }
  const clean = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/m([1-9])[ ._-]*f(\d+)/g,'m$1 f$2').replace(/[^a-z0-9]+/g, ' ').trim();

  const lessonPath = /^m[1-9]\/licao-m[1-9]-f\d+\/$/;
  const unitPath = /^m[1-9]\/estudo\/#u\d+-ler$/;
  function prepareCatalog(rows) {
    const unitWords = new Map(rows.filter(row => unitPath.test(row[1]))
      .map(row => [row[2], clean(row[3])]));
    return rows.map(([title, path, group, words]) => {
      const type = unitPath.test(path) ? 'unidades' : lessonPath.test(path) ? 'licoes' : path.startsWith('obras/') ? 'obras' :
        path.startsWith('exame/') ? 'exame' : '';
      return {title, path:type==='unidades' ? path.replace(/-ler$/,'-excerto') : path, group, type, name:clean(title), label:clean(group),
        terms:clean(words+' '+path), context:type==='licoes' ? unitWords.get(group) || '' : ''};
    });
  }

  let catalog;
  function load() {
    if (!catalog) catalog = fetch(url('assets/indice-pt.json')).then(response => {
      if (!response.ok) throw Error();
      return response.json();
    }).then(prepareCatalog).catch(error => {catalog = null; throw error;});
    return catalog;
  }

  // Um único regresso por separador, apenas para a passagem que abriu o destino.
  // O apontador conserva a unidade mesmo quando o caderno foi percorrido por scroll.
  const returnKey='pt-indice-regresso';
  const branchSelector = 'a[data-bifurcar-leitura], .pt-intro-dialogo > a.pt-intro-outra, .pt-intro-ligacoes a[href*="/obras/ler/"], .leitura-complementar a[href]';
  const projection = () => classView || document.querySelector('html:is(.aula-projetada,.projected,[data-mode="projection"],[data-modo="projecao"]),body:is(.aula-projetada,.projected,[data-mode="projection"],[data-modo="projecao"])');
  const branchPage = path => /(?:\/|\.html)$/.test(path) &&
    !/(?:^|\/)(?:aula|diapositivos|projetar|atlas|glossario|conceitos|mapa|assets|docs|scripts|tests)(?:\/|$)/.test(path);

  function readingBranches() {
    if (!branchPage(local) || projection()) return;
    const pointer = matchMedia('(hover: hover) and (pointer: fine)');
    const pendingKey = 'pt-bifurcacao-pendente';
    const anchors = new Map();
    const primary = document.querySelector('main') || document.body;
    let pointerType;
    function setup(a) {
      if (anchors.has(a) || a.hasAttribute('download') || a.closest('[data-glossario],.glossario,.atlas,dialog,[data-ampliar-leitura]')) return;
      const dest = new URL(a.href, location.href);
      if (dest.origin !== base.origin || !dest.pathname.startsWith(base.pathname) || !branchPage(dest.pathname.slice(base.pathname.length)) ||
          dest.pathname === location.pathname || dest.searchParams.has('projetar') || (a.target && a.target !== '_self')) return;
      const note = make('small', 'pt-derivacao-modo');
      anchors.set(a, note);
      a.relList.add('noopener');
      a.referrerPolicy='no-referrer';
      if (a.hasAttribute('aria-label')) {
        note.id='pt-derivacao-modo-'+anchors.size;
        a.setAttribute('aria-describedby', [a.getAttribute('aria-describedby'),note.id].filter(Boolean).join(' '));
      }
      a.append(note);
      mark(a, pointer.matches);
    }
    function mark(a, desktop) {
      const label = desktop ? ' (novo separador)' : ' (com regresso)';
      if (anchors.get(a).textContent !== label) anchors.get(a).textContent = label;
      anchors.get(a).hidden=Boolean(projection());
      if (desktop && !anchors.get(a).hidden) a.target = '_blank';
      else a.removeAttribute('target');
    }
    function inspect(el) {
      if (el.matches(branchSelector)) setup(el);
      el.querySelectorAll(branchSelector).forEach(setup);
    }
    inspect(primary);
    const observer = new MutationObserver(records => records.forEach(record =>
      record.addedNodes.forEach(el => {if (el.nodeType === 1) inspect(el);})));
    observer.observe(primary, {childList:true, subtree:true});
    const syncModes=() => anchors.forEach((_, a) => mark(a, pointer.matches));
    pointer.addEventListener('change', syncModes);
    const modes = new MutationObserver(syncModes);
    for (const el of [document.documentElement,document.body]) {
      modes.observe(el,{attributes:true,attributeFilter:['class','data-mode','data-modo']});
    }
    document.addEventListener('pointerdown', e => {
      const a = e.target.closest('a');
      if (!anchors.has(a) || projection()) return;
      pointerType = e.pointerType;
      mark(a, pointerType === 'touch' ? false : pointerType === 'mouse' ? true : pointer.matches);
    }, true);
    function originLink(record) {
      const group = record.id ? document.getElementById(record.id) : primary;
      return group && [...group.querySelectorAll(branchSelector)].filter(a => anchors.has(a))[record.index];
    }
    function restoreOrigin() {
      const state = history.state?.ptLeituraOrigem;
      if (!state || projection()) return;
      // The marker belongs to this history entry and is consumed on its next visit.
      const rest = {...history.state}; delete rest.ptLeituraOrigem;
      history.replaceState(rest, '');
      const a = originLink(state);
      if (!a) return;
      for (let el=a.parentElement; el; el=el.parentElement) if (el.tagName==='DETAILS') el.open=true;
      a.focus({preventScroll:true});
      a.scrollIntoView({block:'center'});
    }
    document.addEventListener('click', e => {
      const a=e.target.closest('a');
      if (!anchors.has(a) || projection() || e.defaultPrevented || e.button !== 0 || e.altKey || e.ctrlKey || e.shiftKey || e.metaKey) return;
      if (e.detail === 0 || !pointerType) mark(a, pointer.matches);
      pointerType = undefined;
      if (a.target === '_blank') return;
      const group=a.parentElement.closest('[id]') || primary;
      const index=[...group.querySelectorAll(branchSelector)].filter(el=>anchors.has(el)).indexOf(a);
      const source={id:group.id || '',index};
      history.replaceState({...history.state,ptLeituraOrigem:source}, '');
      const record={from:location.pathname,to:new URL(a.href).pathname,source,time:Date.now(),entry:window.navigation?.currentEntry?.index};
      try {sessionStorage.setItem(pendingKey,JSON.stringify(record));}
      catch {
        const nav=window.navigation;
        if (nav?.currentEntry) nav.updateCurrentEntry({state:{...nav.currentEntry.getState(),ptPartida:record}});
      }
    });
    // Keep the address and QR clean. Only structural coordinates travel inside this tab.
    let back=history.state?.ptLeituraRegresso;
    try {
      let pending;
      try {pending=JSON.parse(sessionStorage.getItem(pendingKey) || 'null');}
      catch {pending=window.navigation?.activation?.from?.getState()?.ptPartida;}
      if (pending && pending.to===location.pathname && Date.now()-pending.time < 120000 &&
          (!document.referrer || new URL(document.referrer).pathname===pending.from)) {
        back={...pending,arrivalLength:history.length};
        history.replaceState({...history.state,ptLeituraRegresso:back}, '');
        sessionStorage.removeItem(pendingKey);
      }
    } catch {}
    if (back && back.to===location.pathname && back.from.startsWith(base.pathname) && branchPage(back.from.slice(base.pathname.length))) {
      const rewind = make('a','pt-indice-regresso','← Voltar à passagem de partida');
      const previous=new URL(back.from,base);
      if (back.source.id) previous.hash=back.source.id;
      rewind.href=previous.href;
      rewind.addEventListener('click', e => {
        if (e.button===0 && !e.altKey && !e.ctrlKey && !e.shiftKey && !e.metaKey && history.length>1) {
          const current=window.navigation?.currentEntry?.index;
          if (Number.isInteger(current) && Number.isInteger(back.entry) && back.entry < current) {
            e.preventDefault(); history.go(back.entry-current);
          } else if (Number.isInteger(back.arrivalLength)) {
            e.preventDefault(); history.go(-1-Math.max(0,history.length-back.arrivalLength));
          }
        }
      });
      const banner = make('nav','pt-indice-atalhos');
      banner.setAttribute('aria-label','Regresso à leitura');
      banner.append(rewind);
      const point=document.getElementById(location.hash.slice(1));
      if (point && primary.contains(point)) {
        const heading=point.matches('h1,h2,h3,h4,summary') ? point : point.querySelector(':scope > h1,:scope > h2,:scope > h3,:scope > h4,:scope > summary');
        if (heading) heading.after(banner);
        else point.before(banner);
      } else primary.prepend(banner);
    }
    function afterNavigation() { requestAnimationFrame(() => requestAnimationFrame(restoreOrigin)); }
    window.addEventListener('pageshow', afterNavigation);
    if (document.readyState === 'complete') afterNavigation();
  }
  document.addEventListener('click',event=>{
    if (event.button!==0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const a=event.target.closest('a[href]');
    if (!a || a.matches(branchSelector) || a.classList.contains('pt-indice-abrir') || a.hasAttribute('download') || a.target==='_blank') return;
    const dest=new URL(a.href,base);
    if (dest.origin!==base.origin || !dest.pathname.startsWith(base.pathname) || dest.pathname===location.pathname) return;
    const study=/^m([1-9])\/estudo\/(aula\/)?$/.exec(local);
    const lesson=/^(m[1-9])\/licao-(m[1-9]-f\d+)\/$/.exec(local);
    if (!study && !lesson) return;
    const back=new URL(location.href);
    const part=a.closest('.etapa-caderno[id], .vista-aula[id], section.unit[id]');
    const card=a.closest('.cartao-leitura')?.querySelector('h4[id]');
    if (card || part) back.hash=(card || part).id;
    const unit=/(?:^#|-)u(\d+)/.exec(back.hash);
    const label=lesson?'Regressar à lição '+lesson[2].toUpperCase():
      'Regressar '+(study[2]?'à aula projetada':'ao caderno')+' M'+study[1]+(unit?' · Unidade '+unit[1]:'');
    try {sessionStorage.setItem(returnKey,JSON.stringify([dest.pathname,back.href,label]));} catch {}
  }, true);

  let lastPosition;
  function pageOutline(jump) {
    const main=document.querySelector('main') || document.body;
    const hash=location.hash.slice(1);
    const units=[...main.querySelectorAll('section.unit[id]')];
    const current=units.find(unit=>{
      const rect=unit.getBoundingClientRect();
      return rect.top<=innerHeight/2 && rect.bottom>innerHeight/2;
    }) || document.getElementById(hash)?.closest('section.unit');
    const visible=node=>{
      if(node.closest('nav,dialog,footer,[hidden],[aria-hidden="true"],[data-pesquisa-indice]')) return false;
      for(let d=node.closest('details:not([open])');d;d=d.parentElement.closest('details:not([open])')) {
        if(!d.querySelector(':scope > summary')?.contains(node)) return false;
      }
      return node.getClientRects().length && getComputedStyle(node).visibility==='visible';
    };
    const headings=[...main.querySelectorAll('h2,h3')].filter(node=>
      visible(node) && (node.tagName==='H2' || !units.length || current?.contains(node)));
    if(headings.length<2) return null;
    const details=make('details','pt-indice-local');
    details.append(make('summary','','Nesta página'));
    const list=make('ul');
    for(const node of headings) {
      const title=node.textContent.trim().replace(/\s+/g,' ');
      if(!title) continue;
      const item=make('li'), button=make('button','',title);
      if(node.tagName==='H3') item.className='pt-indice-subseccao';
      button.type='button';
      button.addEventListener('click',()=>jump(node));
      item.append(button); list.append(item);
    }
    details.append(list);
    return details;
  }

  function previousPassage() {
    try {
      const [to,from,label]=JSON.parse(sessionStorage.getItem(returnKey)||'[]');
      if (classView || to!==location.pathname || !from || !document.referrer) return;
      const previous=new URL(from), ref=new URL(document.referrer);
      if (previous.origin===base.origin && previous.pathname.startsWith(base.pathname) &&
          previous.pathname===ref.pathname && previous.origin===ref.origin) return {href:previous.href,label};
    } catch {}
  }

  function shortcuts(host,jump,restore) {
    const code = /^(?:tarefas\/)?m([1-9])(?:\/|-u)/.exec(local);
    const inView=[...document.querySelectorAll('section.unit[id]')].find(section=>{
      const r=section.getBoundingClientRect();
      return r.top<=innerHeight/2 && r.bottom>innerHeight/2;
    });
    const unit = document.body.dataset.unitNumber || /^u(\d+)$/.exec(inView?.id || '')?.[1] ||
      /(?:^#|-)u(\d+)(?:-|$)/.exec(location.hash)?.[1] || /^tarefas\/m\d-u(\d+)/.exec(local)?.[1];
    const nav = make('nav', 'pt-indice-atalhos');
    const back=previousPassage();
    if(back) nav.append(link(back.label,back.href,'pt-indice-regresso'));
    if (code) {
      const prefix='m'+code[1]+'/', year=Math.ceil(Number(code[1])/3);
      nav.setAttribute('aria-label','O teu percurso');
      const study=prefix+'estudo/'+(unit?'#u'+unit:'#sumario');
      nav.append(link((9+year)+'.º ano',year+'/'));
      if (back?.href!==url(study)) nav.append(link(unit?'Caderno · Unidade '+unit:'Unidades do caderno',study));
    } else {
      nav.setAttribute('aria-label','Escolher o ano');
      for (let year=1; year<=3; year++) nav.append(link((year+9)+'.º ano',year+'/'));
    }
    host.replaceChildren(nav);
    if(jump) {
      const outline=pageOutline(jump);
      if(lastPosition?.url===location.href) {
        const back=make('button','pt-indice-voltar','Voltar ao ponto anterior nesta página');
        back.type='button'; back.addEventListener('click',restore); host.append(back);
      }
      if(outline) host.append(outline);
    }
    const extra=make('details','pt-indice-local');
    const other=make('nav','pt-indice-atalhos');
    other.setAttribute('aria-label','Consultar outros recursos');
    other.append(link('Ler uma obra','obras/ler/'),link('Esquemas e documentos','obras/percursos/'),
      link('Praticar para o exame','exame/'),link('Jogos de palavras','apoios/apagao/'));
    extra.append(make('summary','','Outros recursos'),other);
    host.append(extra);
  }

  function panel(container, modal, jump, restore) {
    const head = make('header','pt-indice-topo');
    const heading = make('h2','',modal?'Índice de Português':'Pesquisar no PT');
    heading.id = 'pt-indice-titulo';
    head.append(heading);
    if (modal) {
      const close = make('button','pt-indice-fechar','Fechar');
      close.type = 'button';
      close.addEventListener('click',()=>container.close());
      head.append(close);
    }
    const label = make('label','pt-indice-label','Obra, autor, conceito ou código de lição');
    const input = make('input','pt-indice-input');
    input.type='search'; input.id='pt-indice-consulta'; input.autocomplete='off';
    input.placeholder='Ex.: Tabacaria, paralelismo, M4-F02';
    label.htmlFor=input.id;
    const filters = make('div','pt-indice-filtros');
    filters.setAttribute('role','group');
    filters.setAttribute('aria-label','Filtrar resultados');
    let activeType = 'todos';
    for (const [type,title] of [['todos','Tudo'],['unidades','Unidades'],['licoes','Lições'],['obras','Obras'],['exame','Exame']]) {
      const button = make('button','',title);
      button.type='button';
      button.dataset.tipo=type;
      button.setAttribute('aria-pressed',String(type===activeType));
      button.addEventListener('click',()=>selectType(type));
      filters.append(button);
    }
    const short = make('div','pt-indice-portas');
    const status = make('p','pt-indice-estado');
    status.setAttribute('role','status');
    const list = make('ul','pt-indice-resultados');
    const more = make('button','pt-indice-mais','Mostrar mais resultados');
    more.type='button'; more.hidden=true;
    const all = link('Ver o mapa completo','mapa/','pt-indice-mapa');
    container.append(head,label,input,filters,short,status,list,more);
    if (modal) container.append(all);
    let matches=[], shown=0, revision=0;

    function display() {
      const start = shown;
      for (const row of matches.slice(start,start+16)) {
        const a = link('',row.path);
        const group=row.type==='unidades' ? row.group.replace(/· U(\d+)$/, '· Unidade $1') : row.group;
        a.append(make('strong','',row.title),make('span','',group));
        const li = make('li'); li.append(a); list.append(li);
        shown++;
      }
      more.hidden=shown>=matches.length;
      if (start && list.children[start]) list.children[start].firstChild.focus();
    }
    async function search() {
      const version=++revision, query=clean(input.value);
      list.replaceChildren(); matches=[]; shown=0; more.hidden=true;
      short.hidden=Boolean(query) || activeType!=='todos';
      if (!query && activeType==='todos') {status.textContent=''; return;}
      status.textContent='A pesquisar…';
      try {
        const rows=await load();
        if (version!==revision) return;
        const tokens=query.split(' ').filter(Boolean);
        const ranked=[];
        for (const r of rows) {
          if (activeType!=='todos' && activeType!==r.type) continue;
          const content=r.name+' '+r.label+' '+r.terms+' '+r.context;
          if (!tokens.every(t=>content.includes(t))) continue;
          let score=(r.name===query?100:0)+(r.name.includes(query)?25:0)+
            (r.terms.startsWith(query+' ')?20:0);
          if (query && r.type==='unidades' && tokens.every(t=>(r.name+' '+r.terms).includes(t))) score+=40;
          for (const t of tokens) score+=r.name.includes(t)?5:r.label.includes(t)?2:r.terms.includes(t)?1:0;
          ranked.push([score,r]);
        }
        matches=ranked.sort((a,b)=>b[0]-a[0]).map(x=>x[1]);
        status.textContent=matches.length===0?(activeType==='todos'?'Sem resultados. Experimenta outra palavra ou o código da lição.':
          'Sem resultados neste filtro. Experimenta «Tudo» ou outra palavra.'):
          matches.length+(matches.length===1?' resultado':' resultados');
        display();
      } catch {
        if (version!==revision) return;
        status.textContent='A pesquisa ficou indisponível. Podes usar os acessos diretos.';
        short.hidden=false;
      }
    }
    function selectType(type) {
      activeType=type;
      for (const button of filters.children) button.setAttribute('aria-pressed',String(button.dataset.tipo===type));
      search();
    }
    input.addEventListener('input',search);
    more.addEventListener('click',display);
    if(!modal) shortcuts(short);
    return (type='todos') => {
      input.value=''; selectType(type); shortcuts(short,jump,restore);
      input.focus({preventScroll:true});
    };
  }

  function init() {
    readingBranches();
    const back=previousPassage();
    if (lessonPath.test(local) && back && /^m[1-9]\/estudo\/$/.test(new URL(back.href).pathname.slice(base.pathname.length))) {
      const brand=document.querySelector('.casca-topo a.c-marca');
      if (brand) {
        brand.href=back.href;
        brand.setAttribute('aria-label',back.label);
        brand.title=back.label;
      }
    }
    const inline=document.querySelector('[data-pesquisa-indice]');
    if (inline) { panel(inline,false); return; }
    const trigger=link('Índice','mapa/','pt-indice-abrir');
    trigger.setAttribute('aria-label','Abrir o índice de Português');
    trigger.title='Índice de Português';
    const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');
    icon.setAttribute('viewBox','0 0 24 24'); icon.setAttribute('aria-hidden','true');
    icon.innerHTML='<circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6"/>';
    trigger.replaceChildren(icon,make('span','','Índice'));
    function mount() {
      const theme=document.querySelector('.epi-appearance-toggle');
      if (theme && theme.parentElement!==trigger.parentElement) theme.before(trigger);
    }
    mount();
    document.addEventListener('pt:controlo-aparencia',mount);
    const courseNav = local==='' && document.querySelector('.portas-curso');
    let lessonTrigger;
    if (courseNav && typeof HTMLDialogElement!=='undefined' && HTMLDialogElement.prototype.showModal) {
      lessonTrigger=link('Procurar uma lição','mapa/','site-map-link pt-indice-licoes');
      lessonTrigger.prepend(icon.cloneNode(true));
      courseNav.prepend(lessonTrigger);
    }
    if (typeof HTMLDialogElement==='undefined' || !HTMLDialogElement.prototype.showModal) return;
    trigger.setAttribute('aria-haspopup','dialog');
    lessonTrigger?.setAttribute('aria-haspopup','dialog');
    let dialog,focusSearch,destination,returning,opener;
    function open(event) {
      if (event.ctrlKey||event.metaKey||event.altKey||event.shiftKey||event.button!==0) return;
      event.preventDefault();
      opener=event.currentTarget;
      if (!dialog) {
        dialog=make('dialog','pt-indice-painel');
        dialog.setAttribute('aria-labelledby','pt-indice-titulo');
        focusSearch=panel(dialog,true,node=>{
          const offsets=[];
          for(let el=node.parentElement;el && el!==document.documentElement;el=el.parentElement) {
            if(el.scrollHeight>el.clientHeight || el.scrollWidth>el.clientWidth) offsets.push([el,el.scrollLeft,el.scrollTop]);
          }
          lastPosition={url:location.href,x:scrollX,y:scrollY,offsets};
          destination=node; dialog.close();
        },()=>{returning=true; dialog.close();});
        dialog.addEventListener('keydown',e=>{
          e.stopPropagation();
          if (e.key==='Escape') { e.preventDefault(); dialog.close(); }
        });
        dialog.addEventListener('click',e=>{
          if (e.target.closest('a') && !e.ctrlKey && !e.metaKey && !e.shiftKey) dialog.close();
          else if (e.target===dialog) {
            const b=dialog.getBoundingClientRect();
            if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom) dialog.close();
          }
        });
        dialog.addEventListener('close',()=>{
          if(returning && lastPosition) {
            const saved=lastPosition;
            returning=false; lastPosition=null;
            opener.focus({preventScroll:true});
            for(const [el,x,y] of saved.offsets) if(el.isConnected) el.scrollTo({left:x,top:y,behavior:'instant'});
            window.scrollTo({left:saved.x,top:saved.y,behavior:'instant'});
            return;
          }
          const node=destination;
          destination=null;
          if(!node?.isConnected) {opener.focus({preventScroll:true}); return;}
          if(!node.hasAttribute('tabindex')) {
            node.tabIndex=-1;
            node.addEventListener('blur',()=>node.removeAttribute('tabindex'),{once:true});
          }
          node.focus({preventScroll:true});
          node.scrollIntoView({block:'start',behavior:'instant'});
        });
      }
      (document.fullscreenElement||document.body).append(dialog);
      dialog.showModal(); focusSearch(opener===lessonTrigger?'licoes':'todos');
    }
    trigger.addEventListener('click',open);
    lessonTrigger?.addEventListener('click',open);
  }
  if (document.readyState==='loading') document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
})();
