(() => {
  'use strict';
  const base = new URL('../',document.currentScript.src);
  const local = location.pathname.slice(base.pathname.length);
  const notebook = /^m([1-9])\/estudo\/$/.exec(local);
  const exam = /^exame(?:\/|$)/.test(local);
  const game = local.startsWith('apoios/apagao/');
  if (!notebook && !exam && !game) return;

  const doc = document.documentElement;
  const body = document.body;
  const to = path => new URL(path,base).href;
  const params = new URLSearchParams(location.search);
  const from = /^m[1-9]$/.test(params.get('caderno') || '') ? params.get('caderno') : '';
  const sessionOrigin = /^s[0-9]{2,3}\/(aquecer|ler|escrever|corrigir|fechar)$/.test(params.get('sessao')||'') ? params.get('sessao') : '';
  const projected = body.classList.contains('projected') || params.get('projetar')==='1';
  const make = (tag, cls, txt) => {
    const node=document.createElement(tag);
    if(cls) node.className=cls;
    if(txt) node.textContent=txt;
    return node;
  };
  const link = (text,href,active=false) => {
    const a=make('a','',text);
    a.href=href;
    if(active) a.setAttribute('aria-current','location');
    return a;
  };
  const bar=make('nav','pt-orientacao');
  bar.setAttribute('aria-label','Onde estás e o que podes fazer');
  const inside=make('div','pt-orientacao-dentro');
  const context=make('div','pt-orientacao-contexto');
  const actions=make('div','pt-orientacao-acoes');
  const place=make('span','pt-orientacao-local');
  const home=link('PT',to('#cadernos-de-modulo'));
  home.className='pt-orientacao-marca';
  home.setAttribute('aria-label','Português · Página inicial e cadernos');
  const menu=make('details','pt-orientacao-menu');
  const summary=make('summary','','Mais');
  const menuList=make('div','pt-orientacao-lista');
  menu.append(summary,menuList);
  context.append(home,place,menu);
  inside.append(context,actions);
  bar.append(inside);
  const skip=body.querySelector(':scope > .skip');
  if(skip) skip.after(bar); else body.prepend(bar);

  const themeToggle = body.querySelector('.top [data-appearance-control], [data-appearance-floating]');
  if(!projected && themeToggle) {
    themeToggle.removeAttribute('data-appearance-floating');
    menuList.append(themeToggle);
  }
  function extras(entries) {
    for(const [text,href] of entries) menuList.append(link(text,href));
  }
  const examinationExtras = [
    ['Início da preparação',examURL('exame/#inicio')],
    ['Laboratório de respostas',examURL('exame/laboratorio/')],
    ['Treinar resposta restrita',examURL('exame/resposta-restrita/')],
    ...(!projected?[['O meu dossiê',examURL('exame/#dossie')]]:[]),
    ['Programa e fontes',examURL('exame/#cobertura')]
  ];
  if(notebook) {
    document.querySelectorAll('#exame a[href*="/exame/#s"]').forEach(a => {
      const url=new URL(a.href);
      url.searchParams.set('caderno','m'+notebook[1]);
      a.href=url.href;
    });
    const pdf=document.querySelector('.top a[download]');
    if(pdf) {
      const download=link('Descarregar o PDF',pdf.href);
      download.download='';
      menuList.append(download);
    }
    const moduleIndex=document.querySelector('.top a[href="../"]');
    if(moduleIndex) extras([['Abrir o módulo e as lições',moduleIndex.href]]);
    if(sessionOrigin) extras([['Voltar à sessão de exame',to('exame/'+(projected?'?projetar=1':'')+'#'+sessionOrigin)]]);
    extras([['Preparação geral de exame',to('exame/#inicio')]]);
  } else if(exam) {
    extras(examinationExtras);
  } else {
    extras([['Forca literária',to('apoios/forca/')],['Cinco letras',to('apoios/cinco-letras/')]]);
  }
  if(!menuList.children.length) menu.remove();
  menuList.addEventListener('click',event=>{if(event.target.closest('a')) menu.open=false;});
  document.addEventListener('click',event => { if(menu.open&&!menu.contains(event.target)) menu.open=false; });
  menu.addEventListener('keydown',event => {
    if(menu.open&&event.key==='Escape') {event.preventDefault();menu.open=false;summary.focus();}
  });

  function examURL(path) {
    const url=new URL(path,base);
    if(from) url.searchParams.set('caderno',from);
    return url.href;
  }
  const phaseNames = {aquecer:'Aquecer',ler:'Ler',escrever:'Escrever',corrigir:'Corrigir',fechar:'Fechar'};
  const primaryExam = examURL('exame/');
  function refresh() {
    const hash=location.hash;
    if(notebook) {
      let target;
      try{ target=document.getElementById(decodeURIComponent(hash.slice(1))); }catch{}
      const unit=target?.closest('.unit');
      const step=target?.closest('.etapa-caderno')?.dataset.etapa || 'ler';
      const number=notebook[1];
      const isGame=Boolean(target?.closest('.quiz'));
      const label=unit ? 'M'+number+' · Unidade '+unit.id.slice(1)+' · '+(isGame?'Apagão':{ler:'Estudar',exemplo:'Exemplo',praticar:'Praticar'}[step])
        : 'M'+number+' · '+(hash==='#exame'?'Preparar o exame':hash==='#pratica'?'Escolher prática':'Caderno de estudo');
      place.textContent=label;
      const examLink=sessionOrigin ? ['Sessão',to('exame/'+(projected?'?projetar=1':'')+'#'+sessionOrigin),false]
        : ['Exame','#exame',false];
      const all=unit?[
        ['Sumário','#sumario',false],
        ['Ler','#'+unit.id+'-ler',step==='ler'],
        ['Exemplo','#'+unit.id+'-exemplo',step==='exemplo'],
        ['Praticar','#'+unit.id+'-praticar',step==='praticar'],
        examLink
      ]:[
        ['Estudar','#sumario',hash!=='#pratica'&&hash!=='#exame'],
        ['Praticar','#pratica',hash==='#pratica'],
        ['Preparar exame','#exame',hash==='#exame']
      ];
      const navLinks=all.map(x=>link(...x));
      if(unit&&sessionOrigin) navLinks.at(-1).setAttribute('aria-label','Retomar sessão de exame');
      actions.replaceChildren(...navLinks);
    } else if(exam) {
      const session=/^#(s[0-9]{2,3})(?:\/([^/]+))?$/.exec(hash);
      const warmup=/^exame\/aquecimentos\/(s\d+)/.exec(local);
      const sessionStep=session ? session[2]||'aquecer' : '';
      const lesson=local.includes('/treinos/')||local.includes('/resposta-restrita/');
      const paper=local.includes('/provas/');
      const title= warmup ? 'Sessão '+warmup[1].slice(1)+' · Aquecimento' : session
        ? 'Sessão '+session[1].slice(1)+' · '+(phaseNames[sessionStep]||'Exame')
        : lesson ? (local.includes('/resposta-restrita/')?'Resposta restrita':'Treinos de exame')
        : paper ? 'Provas de exame' : local.includes('/laboratorio/')?'Laboratório de respostas'
        : ({'#sessoes':'Escolher sessão','#diagnostico':'Diagnóstico','#dossie':'Dossiê','#cobertura':'Programa e fontes'}[hash]||'Preparação de exame');
      place.textContent=title;
      const notebookHref=(from?to(from+'/estudo/#exame'):to('#cadernos-de-modulo'));
      const items=[
        [from?'Caderno':'Cadernos',notebookHref,false],
        ['Percurso',primaryExam+'#inicio',local==='exame/'&&(!hash||hash==='#inicio'||hash==='#diagnostico')],
        ['Sessões',primaryExam+'#sessoes',Boolean(session||warmup||hash==='#sessoes')],
        ['Treinos',examURL('exame/treinos/'),lesson],
        ['Provas',examURL('exame/provas/'),paper]
      ];
      const navLinks=items.map(x=>link(...x));
      if(from) navLinks[0].setAttribute('aria-label','Caderno '+from.toUpperCase());
      if(session && local==='exame/') {
        const phases=link('Etapas',session[0]);
        phases.addEventListener('click',event=>{
          const step=document.querySelector('.phase-nav [aria-current]');
          if(!step) return;
          event.preventDefault();
          step.focus({preventScroll:true});
          step.scrollIntoView({block:'start'});
        });
        navLinks[1]=phases;
      }
      if(warmup) navLinks[1]=link('Sessão',primaryExam+'#'+warmup[1]+'/aquecer');
      actions.replaceChildren(...navLinks);
    } else {
      place.textContent='Apagão · Conceitos-chave';
      actions.replaceChildren(link('Cadernos',to('#cadernos-de-modulo')),link('Apagão',to('apoios/apagao/'),true),link('Preparar exame',to('exame/#inicio')));
    }
  }
  // Só substitui a navegação antiga depois de instalar a equivalente.
  refresh();
  body.dataset.ptOrientacao=notebook?'caderno':exam?'exame':'jogo';
  if(exam&&projected) bar.hidden=true;
  doc.classList.add('pt-nav-ativa');
  window.addEventListener('hashchange',refresh);
  if('ResizeObserver' in window) new ResizeObserver(()=>{
    doc.style.setProperty('--pt-nav-h',bar.offsetHeight+12+'px');
  }).observe(bar);
})();
