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
  function prepareCatalog(rows) {
    const unitWords = new Map(rows.filter(row => /^m\d\/estudo\/#u\d+-ler$/.test(row[1]))
      .map(row => [row[2], clean(row[3])]));
    return rows.map(([title, path, group, words]) => {
      const type = lessonPath.test(path) ? 'licoes' : path.startsWith('obras/') ? 'obras' :
        path.startsWith('exame/') ? 'exame' : '';
      return {title, path, group, type, name:clean(title), label:clean(group),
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
  document.addEventListener('click',event=>{
    if (event.button!==0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const a=event.target.closest('a[href]');
    if (!a || a.classList.contains('pt-indice-abrir') || a.hasAttribute('download') || a.target==='_blank') return;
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

  function shortcuts(host,jump,restore) {
    const code = /^(?:tarefas\/)?m([1-9])(?:\/|-u)/.exec(local);
    const inView=[...document.querySelectorAll('section.unit[id]')].find(section=>{
      const r=section.getBoundingClientRect();
      return r.top<=innerHeight/2 && r.bottom>innerHeight/2;
    });
    const unit = document.body.dataset.unitNumber || /^u(\d+)$/.exec(inView?.id || '')?.[1] ||
      /(?:^#|-)u(\d+)(?:-|$)/.exec(location.hash)?.[1] || /^tarefas\/m\d-u(\d+)/.exec(local)?.[1];
    const nav = make('nav', 'pt-indice-atalhos');
    nav.setAttribute('aria-label','Acessos diretos');
    try {
      const [to,from,label]=classView ? [] : JSON.parse(sessionStorage.getItem(returnKey)||'[]');
      if (to===location.pathname && from && document.referrer) {
        const previous=new URL(from), ref=new URL(document.referrer);
        if (previous.origin===base.origin && previous.pathname.startsWith(base.pathname) &&
            previous.pathname===ref.pathname && previous.origin===ref.origin) nav.append(link(label,previous.href,'pt-indice-regresso'));
      }
    } catch {}
    if (code) {
      const prefix = 'm'+code[1]+'/';
      nav.append(link('M'+code[1]+' · Aulas e tarefas',prefix+(unit?'#unidade-pedagogica-'+unit:'')),
        link(unit?'Estudar a unidade '+unit:'Estudar a matéria',prefix+'estudo/'+(unit?'#u'+unit+'-ler':'#sumario')),
        link('Praticar',prefix+'estudo/'+(unit?'#u'+unit+'-praticar':'#pratica')));
    } else {
      for (let year=1; year<=3; year++) nav.append(link((year+9)+'.º ano',year+'/'));
    }
    nav.append(link('Obras','obras/ler/'),link('Esquemas e documentos','obras/percursos/'),
      link('Exame','exame/'),link('Jogos de palavras','apoios/apagao/'));
    host.replaceChildren(nav);
    if(jump) {
      const outline=pageOutline(jump);
      if(lastPosition?.url===location.href) {
        const back=make('button','pt-indice-voltar','Voltar ao ponto anterior nesta página');
        back.type='button'; back.addEventListener('click',restore); host.append(back);
      }
      if(outline) host.append(outline);
    }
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
    const label = make('label','pt-indice-label','Pesquisar por título, autor, conceito ou código de lição');
    const input = make('input','pt-indice-input');
    input.type='search'; input.id='pt-indice-consulta'; input.autocomplete='off';
    input.placeholder='Ex.: Tabacaria, paralelismo, M4-F02';
    label.htmlFor=input.id;
    const filters = make('div','pt-indice-filtros');
    filters.setAttribute('role','group');
    filters.setAttribute('aria-label','Filtrar resultados');
    let activeType = 'todos';
    for (const [type,title] of [['todos','Tudo'],['licoes','Lições'],['obras','Obras'],['exame','Exame']]) {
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
        a.append(make('strong','',row.title),make('span','',row.group));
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
    const lesson = /^m([1-9])\/licao-m\1-f\d+\/$/.exec(local);
    const unit = Number(document.body.dataset.unitNumber);
    if (lesson && Number.isInteger(unit) && unit >= 1 && unit <= ([4,7].includes(Number(lesson[1])) ? 3 : 2)) {
      const nav = document.querySelector('[data-c-painel] nav');
      if (nav) {
        const path = 'm'+lesson[1]+'/estudo/#u'+unit+'-comparar';
        const exercise = link('Comparar duas leituras · Unidade '+unit,path);
        const crumbs = nav.querySelector('.c-migalhas');
        if (crumbs) crumbs.after(exercise); else nav.prepend(exercise);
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
    if (courseNav) {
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
