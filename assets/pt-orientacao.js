(() => {
  'use strict';
  const base = new URL('../',document.currentScript.src);
  const local = location.pathname.slice(base.pathname.length).replace(/index\.html$/,'');
  const notebook = /^m([1-9])\/estudo\/$/.exec(local);
  const exam = /^exame(?:\/|$)/.test(local);
  const game = local.startsWith('apoios/apagao/');
  const homePage=local==='';
  const yearPage=/^([1-3])\/$/.exec(local);
  const modulePage=/^m([1-9])\/$/.exec(local);
  const front=homePage||yearPage||modulePage;
  if (!notebook && !exam && !game && !front) return;

  const doc = document.documentElement;
  const body = document.body;
  const to = path => new URL(path,base).href;
  const params = new URLSearchParams(location.search);
  const from = /^m[1-9]$/.test(params.get('caderno') || '') ? params.get('caderno') : '';
  const sessionOrigin = /^s[0-9]{2,3}\/(aquecer|ler|escrever|corrigir|fechar)$/.test(params.get('sessao')||'') ? params.get('sessao') : '';
  const projected = body.classList.contains('projected') || params.get('projetar')==='1';
  if (notebook && !projected && window.self === window.top) {
    const sheet = document.createElement('link');
    sheet.rel = 'stylesheet';
    sheet.href = to('assets/desafio-caderno.css');
    const challenge = document.createElement('script');
    challenge.src = to('assets/desafio-caderno.js');
    document.head.append(sheet, challenge);
  }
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

  const tools=make('div','pt-orientacao-ferramentas');
  context.insertBefore(tools,menu);
  let themeToggle=body.querySelector('.top [data-appearance-control], [data-appearance-floating]');
  if(!themeToggle) themeToggle=make('span');
  themeToggle.removeAttribute('data-appearance-floating');
  themeToggle.setAttribute('data-appearance-control','');
  themeToggle.classList.add('pt-modo-noturno');
  tools.append(themeToggle);
  const examMain=local==='exame/';
  const projectionLink=link('Projetar','#');
  projectionLink.className='pt-orientacao-projetar';
  projectionLink.hidden=true;
  projectionLink.setAttribute('data-epi-projection-ready','');
  if(examMain&&!projected) tools.prepend(projectionLink);

  const sala=make('nav','pt-sala-bar');
  sala.setAttribute('aria-label','Controlos da projeção');
  const salaTitle=make('strong','','Em projeção');
  const exitProjection=link('Sair da projeção','#');
  exitProjection.className='pt-sala-sair';
  if(examMain&&projected&&window.self===window.top) {
    sala.append(salaTitle,themeToggle,exitProjection);
    bar.after(sala);
  }
  window.EPIAppearance?.mount(themeToggle);

  if(modulePage) {
    // O índice antigo ainda arruma o tema nas migalhas quando o ecrã encolhe.
    const retainTheme=()=>{
      themeToggle.removeAttribute('data-appearance-floating');
      if(!tools.contains(themeToggle)) tools.append(themeToggle);
    };
    document.addEventListener('DOMContentLoaded',retainTheme,{once:true});
    window.matchMedia('(min-width: 640px)').addEventListener('change',()=>requestAnimationFrame(retainTheme));
  }

  // A ação principal do diagnóstico antecede a explicação do percurso.
  if(examMain) {
    const app=document.getElementById('app');
    const orderGuide=()=>{
      const guide=app?.querySelector('.pe-guia');
      const action=guide?.querySelector('.pe-acao');
      const path=guide?.querySelector('.pe-rota');
      if(!action||!path||guide.dataset.ptEditorial) return;
      guide.dataset.ptEditorial='1';
      path.before(action);
    };
    if(app&&'MutationObserver' in window) new MutationObserver(orderGuide).observe(app,{childList:true});
    orderGuide();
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
  } else if(front) {
    if (!homePage) extras([['Mapa de Português',to('mapa/')],['Obras',to('obras/')]]);
    if(window.self===window.top) {
      const room = new URL('projetar/',base);
      room.searchParams.set('pagina',location.pathname+location.hash);
      const project=link('Projetar esta página',room.href);
      menuList.append(project);
      window.addEventListener('hashchange',()=>{
        room.searchParams.set('pagina',location.pathname+location.hash);
        project.href=room.href;
      });
    }

    if(homePage) extras([['Guardar ou repor progresso','#progresso']]);
    if(modulePage) {
      const pdf=document.querySelector('.module-entry a[download]');
      if(pdf) {
        const download=link('Descarregar o PDF',pdf.href);
        download.download='';
        menuList.append(download);
      }
    }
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
      if(examMain&&session&&!projected){
        const destination=new URL(location.href);
        destination.searchParams.set('projetar','1');
        projectionLink.href=destination.href;
        projectionLink.hidden=false;
      } else {
        projectionLink.hidden=true;
      }
      if(sala.isConnected){
        const destination=new URL(location.href);
        destination.searchParams.delete('projetar');
        exitProjection.href=destination.href;
        salaTitle.textContent=session?'Em projeção · '+title:'Em projeção';
      }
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
    } else if(front) {
      if(modulePage) {
        const c=to('m'+modulePage[1]+'/estudo/');
        place.textContent='M'+modulePage[1]+' · Aulas e tarefas';
        actions.replaceChildren(link('Estudar',c),link('Aulas','#sumario-do-caderno',true),
          link('Praticar',c+'#pratica'),link('Exame',c+'#exame'));
      } else if (homePage) {
        place.textContent='Português · EPI';
        actions.remove();
      } else {
        place.textContent=(9+Number(yearPage[1]))+'.º ano · Português';
        actions.replaceChildren(link('Cadernos','#cadernos-de-modulo',true),link('Obras',to('obras/')),
          link('Preparar exame',to('exame/#inicio')));
      }
    } else {
      place.textContent='Apagão · Conceitos-chave';
      actions.replaceChildren(link('Cadernos',to('#cadernos-de-modulo')),link('Apagão',to('apoios/apagao/'),true),link('Preparar exame',to('exame/#inicio')));
    }
  }
  // Só substitui a navegação antiga depois de instalar a equivalente.
  refresh();
  body.dataset.ptOrientacao=notebook?'caderno':exam?'exame':front?'entrada':'jogo';
  if(exam&&projected) bar.hidden=true;
  doc.classList.add('pt-nav-ativa');
  window.addEventListener('hashchange',refresh);
  if('ResizeObserver' in window) new ResizeObserver(()=>{
    doc.style.setProperty('--pt-nav-h',bar.offsetHeight+12+'px');
  }).observe(bar);
})();
