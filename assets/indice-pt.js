(() => {
  'use strict';
  const base = new URL('../', document.currentScript.src);
  const local = location.pathname.slice(base.pathname.length).replace(/index\.html$/, '');
  if (self !== top || local.startsWith('projetar/') || new URLSearchParams(location.search).get('projetar') === '1') return;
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

  let catalog;
  function load() {
    if (!catalog) catalog = fetch(url('assets/indice-pt.json')).then(response => {
      if (!response.ok) throw Error();
      return response.json();
    }).then(rows => rows.map(([title, path, group, words]) => ({
      title, path, group, name:clean(title), label:clean(group), terms:clean(words+' '+path)
    }))).catch(error => {catalog = null; throw error;});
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

  function shortcuts(host) {
    const code = /^(?:tarefas\/)?m([1-9])(?:\/|-u)/.exec(local);
    const unit = document.body.dataset.unitNumber || /^#u(\d+)/.exec(location.hash)?.[1] ||
      /^tarefas\/m\d-u(\d+)/.exec(local)?.[1];
    const nav = make('nav', 'pt-indice-atalhos');
    nav.setAttribute('aria-label','Acessos diretos');
    try {
      const [to,from,label]=JSON.parse(sessionStorage.getItem(returnKey)||'[]');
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
    nav.append(link('Obras','obras/ler/'),link('Exame','exame/'),link('Jogos de palavras','apoios/apagao/'));
    host.replaceChildren(nav);
  }

  function panel(container, modal) {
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
    const short = make('div','pt-indice-portas');
    const status = make('p','pt-indice-estado');
    status.setAttribute('role','status');
    const list = make('ul','pt-indice-resultados');
    const more = make('button','pt-indice-mais','Mostrar mais resultados');
    more.type='button'; more.hidden=true;
    const all = link('Ver o mapa completo','mapa/','pt-indice-mapa');
    container.append(head,label,input,short,status,list,more);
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
      short.hidden=Boolean(query);
      if (!query) {status.textContent=''; return;}
      status.textContent='A pesquisar…';
      try {
        const rows=await load();
        if (version!==revision) return;
        const tokens=query.split(' ');
        const ranked=[];
        for (const r of rows) {
          const content=r.name+' '+r.label+' '+r.terms;
          if (!tokens.every(t=>content.includes(t))) continue;
          let score=(r.name===query?100:0)+(r.name.includes(query)?25:0)+
            (r.terms.startsWith(query+' ')?20:0);
          for (const t of tokens) score+=r.name.includes(t)?5:r.label.includes(t)?2:0;
          ranked.push([score,r]);
        }
        matches=ranked.sort((a,b)=>b[0]-a[0]).map(x=>x[1]);
        status.textContent=matches.length===0?'Sem resultados. Experimenta outra palavra ou o código da lição.':
          matches.length+(matches.length===1?' resultado':' resultados');
        display();
      } catch {
        if (version!==revision) return;
        status.textContent='A pesquisa ficou indisponível. Podes usar os acessos diretos.';
        short.hidden=false;
      }
    }
    input.addEventListener('input',search);
    more.addEventListener('click',display);
    shortcuts(short);
    return () => {shortcuts(short); input.focus({preventScroll:true});};
  }

  function init() {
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
    if (typeof HTMLDialogElement==='undefined' || !HTMLDialogElement.prototype.showModal) return;
    trigger.setAttribute('aria-haspopup','dialog');
    let dialog,focusSearch;
    trigger.addEventListener('click',event=>{
      if (event.ctrlKey||event.metaKey||event.altKey||event.shiftKey||event.button!==0) return;
      event.preventDefault();
      if (!dialog) {
        dialog=make('dialog','pt-indice-painel');
        dialog.setAttribute('aria-labelledby','pt-indice-titulo');
        focusSearch=panel(dialog,true);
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
        dialog.addEventListener('close',()=>trigger.focus({preventScroll:true}));
      }
      (document.fullscreenElement||document.body).append(dialog);
      dialog.showModal(); focusSearch();
    });
  }
  if (document.readyState==='loading') document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
})();
