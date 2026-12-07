/* Palco audiovisual comum. Os leitores só são carregados após escolha do professor. */
(() => {
  'use strict';
  const main=document.querySelector('main');
  if(!main || document.querySelector('.av-barra')) return;
  let panels=[...main.querySelectorAll('section.av-bloco[id],section.m5-painel[id]')];
  const farsa=main.querySelector('#acompanhar-a-peca');
  if(farsa) panels=[farsa,main.querySelector('#texto')].filter(Boolean);
  if(!panels.length) return;
  const bar=document.createElement('nav');
  bar.className='av-barra';
  bar.setAttribute('aria-label','Controlos audiovisuais');
  bar.innerHTML='<strong>Leitura audiovisual</strong><div class="av-comandos"><select aria-label="Passagem para projetar" hidden></select><button type="button" class="av-alternar" aria-pressed="false">Modo de projeção</button><button type="button" class="av-ecrã" hidden>Ecrã inteiro</button></div>';
  main.before(bar);
  function barSize(){document.body.style.setProperty("--av-bar-size",bar.offsetHeight+"px");}
  if(typeof ResizeObserver==="function") new ResizeObserver(barSize).observe(bar);
  const picker=bar.querySelector('select'), toggle=bar.querySelector('.av-alternar'), full=bar.querySelector('.av-ecrã');
  for(const panel of panels) {
    const option=document.createElement('option');
    option.value=panel.id;
    option.textContent=panel.dataset.avTitulo || (panel.id==='texto'?'Texto da peça':panel.querySelector('h2')?.textContent.trim() || panel.id);
    picker.append(option);
  }
  let on=false;
  const closePlayers=(except=null,within=main)=>{
    within.querySelectorAll('.yt-fechar,.av-player-fechar').forEach(button=>{
      if(!except || !except.contains(button)) button.click();
    });
  };
  function selected() {
    let id;
    try{id=decodeURIComponent(location.hash.slice(1));}catch{id=location.hash.slice(1);}
    const anchor=document.getElementById(id);
    return panels.find(panel=>anchor && (panel===anchor || panel.contains(anchor))) || panels[0];
  }
  function focusPanel(panel,position=true) {
    for(const node of panels) node.classList.toggle('av-painel-oculto',on && node!==panel);
    picker.value=panel.id;
    if(!on) return;
    for(const node of panels) if(node!==panel) closePlayers(null,node);
    const first=panel.querySelector('[data-yt-abrir],.av-player-abrir');
    if(first) {
      let fold=first.closest('details');
      while(fold && panel.contains(fold)){fold.open=true;fold=fold.parentElement?.closest('details');}
    }
    if(position) panel.scrollIntoView({block:'start'});
  }
  function setMode(value,rewrite=true) {
    on=value;
    if(on) document.body.dataset.avProjecao='1'; else delete document.body.dataset.avProjecao;
    toggle.textContent=on?'Sair da projeção':'Modo de projeção';
    toggle.setAttribute('aria-pressed',String(on));
    picker.hidden=!on || panels.length<2;
    full.hidden=!on || !document.documentElement.requestFullscreen;
    if(rewrite){
      const url=new URL(location.href);
      if(on) url.searchParams.set('projetar','1'); else url.searchParams.delete('projetar');
      history.replaceState(null,'',url);
    }
    barSize();
    focusPanel(selected(),on && rewrite);
  }
  toggle.addEventListener('click',()=>setMode(!on));
  picker.addEventListener('change',()=>{
    const panel=panels.find(x=>x.id===picker.value);
    if(!panel) return;
    history.replaceState(null,'','#'+panel.id);
    focusPanel(panel);
    picker.focus({preventScroll:true});
  });
  full.addEventListener('click',async ()=>{
    try{if(document.fullscreenElement) await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{}
  });
  document.addEventListener('fullscreenchange',()=>{full.textContent=document.fullscreenElement?'Sair do ecrã inteiro':'Ecrã inteiro';});
  window.addEventListener('hashchange',()=>{if(on) focusPanel(selected());});
  main.addEventListener('click',event=>{
    const button=event.target.closest('[data-yt-abrir],.av-player-abrir');
    if(!button) return;
    const box=button.closest('.yt,.av-vimeo');
    if(!box) return;
    closePlayers(box);
    if(button.matches('.av-player-abrir')){
      const id=box.dataset.vimeo;
      if(!/^\d+$/.test(id || '') || box.querySelector('iframe')) return;
      const frame=document.createElement('iframe');
      frame.src='https://player.vimeo.com/video/'+id+'?app_id=122963&autoplay=1';
      frame.title=box.dataset.titulo || 'Vídeo';
      frame.allow='autoplay; fullscreen; picture-in-picture; encrypted-media';
      frame.allowFullscreen=true;
      frame.referrerPolicy='strict-origin-when-cross-origin';
      const holder=document.createElement('div');
      holder.className='av-vimeo-quadro';
      holder.append(frame);
      const close=document.createElement('button');
      close.type='button';
      close.className='av-player-fechar';
      close.textContent='Fechar o vídeo';
      button.hidden=true;
      button.after(holder,close);
      close.addEventListener('click',()=>{
        holder.remove();
        close.remove();
        button.hidden=false;
        if(!box.closest('.av-painel-oculto')) button.focus({preventScroll:true});
      });
      close.focus({preventScroll:true});
    }
    if(on) requestAnimationFrame(()=>{
      box.querySelector('.yt-quadro,.av-vimeo-quadro')?.scrollIntoView({block:'start'});
    });
  },true);
  main.addEventListener('toggle',event=>{
    if(event.target.tagName==='DETAILS' && !event.target.open)closePlayers(null,event.target);
  },true);
  setMode(new URL(location.href).searchParams.get('projetar')==='1',false);
  if(on) requestAnimationFrame(()=>selected().scrollIntoView({block:'start'}));
})();
