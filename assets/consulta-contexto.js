/* As referências abrem sobre a leitura e mantêm uma página de destino utilizável. */
(() => {
  'use strict';
  const raiz=new URL('../',document.currentScript.src);
  if(location.origin!==raiz.origin||!location.pathname.startsWith(raiz.pathname))return;
  const local=location.pathname.slice(raiz.pathname.length);
  if(/^(?:atlas|glossario)(?:\/|$)/.test(local))return;
  const limpar=s=>(s||'').trim().replace(/\s+/gu,' ');
  const chave=s=>limpar(s).normalize('NFC').toLocaleLowerCase('pt-PT');
  const regexp=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  const fontes={termo:{url:'glossario/',indice:'assets/glossario-indice.json'},lugar:{url:'atlas/lugares/',indice:'assets/atlas-lugares-indice.json'}};
  const excluir='nav,footer,button,summary,form,select,script,style,dialog,pre,code,textarea,input,q,.texto-obra,.pt-voz,.pt-ouvir,.rc-passos,.pt-consulta-textual,.respostas-opcoes,[contenteditable="true"],[data-nota-pessoal],[data-anotar-unidade],[data-pergunta-docente],.lp-pergunta-mostrada,[role="status"],[role="alert"]';
  const blocos='p,li,dd,figcaption,.model,.feedback,.exemplo-lido,.comentario-texto,.fala-explica,.enunciado';
  const universo='main,article,.pg,.wrap,.sala,.pt-intro,.li,.ficha,.pagina-livro,#app';
  const indices=new Map(),paginas=new Map();let padrao,ultima=0,aberta=null;
  function el(tag,txt){const n=document.createElement(tag);if(txt)n.textContent=txt;return n;}
  function urlFicha(r){return new URL(fontes[r.tipo].url+'#'+encodeURIComponent(r.id),raiz);}
  function descreverConsulta(a,tipo){
    a.removeAttribute('aria-label');
    a.setAttribute('aria-description',tipo==='lugar'?'Consultar o lugar no Atlas':'Ler a definição no glossário');
    a.setAttribute('aria-haspopup','dialog');
  }
  function preparar(a,r){
    a.href=urlFicha(r).href;a.classList.add('pt-referencia');a.dataset.consultaTipo=r.tipo;a.dataset.consultaId=r.id;
    descreverConsulta(a,r.tipo);
  }
  function ligar(bloco){
    if(!bloco.isConnected||!bloco.closest(universo)||bloco.closest(excluir)||bloco.closest('a'))return;
    if(bloco.matches('li,.model,.exemplo-lido')&&bloco.querySelector('p,li'))return;
    const walker=document.createTreeWalker(bloco,NodeFilter.SHOW_TEXT);const nodes=[];
    while(walker.nextNode()){
      const no=walker.currentNode, parent=no.parentElement;
      if(!parent||parent.closest(excluir+',a,h1,h2,h3,h4,label,mark')||!no.nodeValue.trim())continue;
      nodes.push(no);
    }
    const feitos=new Set([...bloco.querySelectorAll('a.pt-referencia')].map(a=>a.dataset.consultaTipo+'/'+a.dataset.consultaId));
    for (const no of nodes){
      const s=no.nodeValue;let inicio=0;const frag=document.createDocumentFragment();
      for(const m of s.matchAll(padrao)){
        const k=chave(m[0]),r=indices.get(k); if(!r)continue;
        const key=r.tipo+'/'+r.id,ante=s.slice(0,m.index);
        if(feitos.has(key)||feitos.size>=4)continue;
        if(r.tipo==='lugar'&&m[0][0]!==m[0][0].toLocaleUpperCase('pt')&&!/^(?:rio|frente ribeirinha)/iu.test(m[0]))continue;
        if(r.id==='conto'&&/\b(?:eu|te|lhe)\s*$/iu.test(ante))continue;
        if(r.id==='exposicao'&&/\b(?:ir à|visitar a|abertura da)\s*$/iu.test(ante))continue;
        if(r.id==='romance'&&/\b(?:viveram um|teve um)\s*$/iu.test(ante))continue;
        const a=el('a',m[0]);preparar(a,r);frag.append(s.slice(inicio,m.index),a);inicio=m.index+m[0].length;feitos.add(key);
      }
      if(inicio){frag.append(s.slice(inicio));no.replaceWith(frag);}
    }
  }
  function corrigir(a){
    if(a.classList.contains('pt-referencia')||a.closest(excluir))return;
    const r=indices.get(chave(a.textContent));if(!r)return;
    const href=new URL(a.href,raiz);if(href.origin!==raiz.origin)return;
    if(a.hasAttribute('data-pt-leitura')||a.closest(universo)&&/\/m[1-9]\/(?:licao-|estudo\/)/.test(href.pathname)&&a.closest('p,li,dd,figcaption,.model,.exemplo-lido'))preparar(a,r);
  }
  function visitar(node){
    if(node.nodeType!==1||node.closest(excluir)||node.matches('.pt-referencia'))return;
    if(node.matches('a[href]')){corrigir(node);return;}
    for(const a of node.querySelectorAll('a[data-pt-leitura],p a[href*="/licao-"],.exemplo-lido a[href],.model a[href]'))corrigir(a);
    if(node.matches(blocos))ligar(node);
    for(const b of node.querySelectorAll(blocos))ligar(b);
  }
  async function inventario(tipo){
    const f=fontes[tipo];const res=await fetch(new URL(f.indice,raiz));if(!res.ok)throw Error('Índice indisponível');
    const registos=await res.json();
    for(const item of registos){
      if(!item.id||!item.nome)continue;
      for(const nome of [item.nome,...(item.aliases||[])]){
        const key=chave(nome);if(key.length<3)continue;
        const antigo=indices.get(key);if(antigo&&antigo.id!==item.id){indices.set(key,null);continue;}
        if(!indices.has(key))indices.set(key,{...item,tipo});
      }
    }
  }
  async function pagina(tipo) {
    if(!paginas.has(tipo)){
      const pedido=fetch(new URL(fontes[tipo].url,raiz)).then(async r=>{
        if(!r.ok)throw Error('Ficha indisponível');return new DOMParser().parseFromString(await r.text(),'text/html');});
      paginas.set(tipo,pedido);pedido.catch(()=>paginas.delete(tipo));
    }
    return paginas.get(tipo);
  }
  async function abrir(a){
    const vez=++ultima,tipo=a.dataset.consultaTipo,id=a.dataset.consultaId,url=new URL(fontes[tipo].url,raiz);
    let art;
    try {art=(await pagina(tipo)).getElementById(id);if(!art?.matches('article.pt-verbete'))throw Error('Entrada indisponível');}
    catch{if(vez===ultima)location.assign(a.href);return;}
    if(vez!==ultima)return;
    if(aberta?.open)aberta.close();
    const d=el('dialog');d.className='pt-consulta-ficha';
    const top=el('header'),close=el('button','Fechar');close.type='button';close.autofocus=true;close.onclick=()=>d.close();
    top.append(el('span',tipo==='termo'?'Glossário de Português':'Atlas · Lugar'),close);
    const content=document.importNode(art,true);content.removeAttribute('id');
    for(const n of content.querySelectorAll('[id]'))n.removeAttribute('id');
    for(const l of content.querySelectorAll('a[href]')){
      const dest=new URL(l.getAttribute('href'),url);
      l.href=dest.href;
      if(dest.pathname===url.pathname&&dest.hash){l.dataset.consultaId=decodeURIComponent(dest.hash.slice(1));l.dataset.consultaTipo=tipo;descreverConsulta(l,tipo);}
    }
    const h=content.querySelector('h2,h3');if(h){h.id='pt-consulta-titulo';d.setAttribute('aria-labelledby',h.id);}else d.setAttribute('aria-label',limpar(a.textContent));
    const fim=el('footer'),completa=el('a',tipo==='termo'?'Abrir no glossário':'Abrir no Atlas de lugares');
    completa.href=url.href+'#'+encodeURIComponent(id);completa.dataset.consultaCompleta='';fim.append(completa);
    const origem=a.closest('dialog')?aberta?._origem||a:a;
    d._origem=origem;d.append(top,content,fim);document.body.append(d);aberta=d;
    d.addEventListener('close',()=>{d.remove();if(aberta===d){aberta=null;origem.focus?.({preventScroll:true});}},{once:true});
    d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}});
    d.showModal();
  }
  document.addEventListener('click',e=>{
    const a=e.target.closest?.('a[href]');if(!a||a.hasAttribute('data-consulta-completa')||e.defaultPrevented||e.button!==0||e.ctrlKey||e.shiftKey||e.altKey||e.metaKey||!window.HTMLDialogElement)return;
    if(!a.dataset.consultaTipo){
      const u=new URL(a.href);if(u.origin!==raiz.origin||!/^#[\w-]+$/.test(u.hash))return;
      const tipo=Object.keys(fontes).find(t=>new URL(fontes[t].url,raiz).pathname===u.pathname);
      if(!tipo)return;a.dataset.consultaTipo=tipo;a.dataset.consultaId=u.hash.slice(1);
    }
    e.preventDefault();abrir(a);
  });
  async function iniciar(){
    await Promise.allSettled(Object.keys(fontes).map(inventario));
    const nomes=[...indices].filter(([,v])=>v).map(([nome])=>regexp(nome)).sort((a,b)=>b.length-a.length);
    if(!nomes.length)return;
    padrao=new RegExp('(?<![\\p{L}\\p{N}])(?:'+nomes.join('|')+')(?![\\p{L}\\p{N}])','giu');
    visitar(document.body);
    const observer=new MutationObserver(lote=>{observer.disconnect();try{const novos=new Set();for(const m of lote)for(const no of m.addedNodes)if(no.nodeType===1)novos.add(no);for(const n of novos)visitar(n);}
      finally{observer.observe(document.body,{childList:true,subtree:true});}});
    observer.observe(document.body,{childList:true,subtree:true});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',iniciar,{once:true});else iniciar();
})();
