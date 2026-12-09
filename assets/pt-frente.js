(() => {
  'use strict';
  const base=new URL('../',document.currentScript.src);
  const local=location.pathname.slice(base.pathname.length).replace(/index\.html$/,'');
  const home=local==='';
  const year=/^[1-3]\/$/.test(local);
  const module=/^m([1-9])\/$/.exec(local);
  const make=(tag,cls,txt)=>{
    const node=document.createElement(tag);
    if(cls) node.className=cls;
    if(txt) node.textContent=txt;
    return node;
  };
  const nav=(label,cls)=>{
    const node=make('nav',cls);
    node.setAttribute('aria-label',label);
    return node;
  };
  const link=(title,href,cls,description)=>{
    const node=make('a',cls);
    node.href=href;
    node.append(make('strong','',title));
    if(description) node.append(make('span','',description));
    return node;
  };
  const to=path=>new URL(path,base).href;
  if(home||year) {
    const header=document.querySelector('main > header.p-cab');
    if(!header) return;
    if(home) {
      const years=nav('Escolher o ano','frente-saltos');
      for(let i=1;i<=3;i++) years.append(link((9+i)+'.º ano','#ano-'+i,''));
      const lead=header.querySelector('.pt-entry-lead');
      if(lead) lead.after(years);
      document.querySelectorAll('.ano-c .ano-tit').forEach(title=>{
        const route=title.lastElementChild;
        if(route) route.textContent='Ver o percurso do ano';
      });
    }
    const selector=home?'.anos-g .ano-c > ul > li[data-m]':'.mods .mod[data-m]';
    for(const card of document.querySelectorAll(selector)) {
      const code=card.dataset.m.toLowerCase();
      if(!/^m[1-9]$/.test(code)) continue;
      const moduleLink=card.querySelector(':scope > a:not(.cont)');
      if(!moduleLink) continue;
      if (home) continue;
      const labelText=card.querySelector('.nome,.mod-nome')?.firstChild?.textContent?.trim() || code.toUpperCase();
      const lessons=link('Lições e tarefas',to(code+'/#sumario-do-caderno'),'frente-estudar');
      lessons.setAttribute('aria-label','Lições e tarefas de '+labelText);
      moduleLink.after(lessons);
    }
    document.body.dataset.ptFrente=home?'inicio':'ano';
  } else if(module) {
    const top=document.querySelector('main.cz-index .topo');
    const original=top?.querySelector('.module-opening');
    if(!original) return;
    const c=to('m'+module[1]+'/estudo/');
    const actions=nav('Começar neste módulo','frente-acoes');
    const caderno=original.querySelector('a[href="./estudo/"]')
      || link('Abrir caderno',c,'frente-primaria');
    caderno.className='frente-primaria';
    caderno.replaceChildren(make('strong','','Abrir caderno'),make('span','','Unidades, explicações e exemplos'));
    const lessons=original.querySelector('a[href="#sumario-do-caderno"]')
      || link('Aulas e tarefas','#sumario-do-caderno','');
    lessons.replaceChildren(make('strong','','Aulas e tarefas'),make('span','','O percurso em sala de aula'));
    actions.append(
      caderno,lessons,
      link('Praticar',c+'#pratica','','Língua, escrita e Apagão')
    );
    original.before(actions);
    document.body.dataset.ptFrente='modulo';
  }
})();
