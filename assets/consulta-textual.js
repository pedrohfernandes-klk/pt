/* Índice da transcrição. As marcas não acrescentam palavras à obra. */
(() => {
  'use strict';
  const texto=document.querySelector('.texto-obra');
  if(!texto || document.querySelector('.pt-consulta-textual'))return;
  const dobrar=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-PT');
  const limpar=s=>s.replace(/\s+/gu,' ').trim();
  const criar=(tag,t='')=>{const el=document.createElement(tag);el.textContent=t;return el;};
  function digest(s){let n=2166136261;for(const c of s)n=Math.imul(n^c.codePointAt(0),16777619)>>>0;return n.toString(36);}
  const excluir='button,dialog,summary,details,nav,footer,.nota-leitura,.fonte,.nota-edicao,[aria-hidden="true"]';
  const impressao=n=>{if(n.classList.contains('estrofe')){
    const versos=[...n.children].filter(e=>e.matches('.verso,.v,p'));if(versos.length)return versos.map(v=>limpar(v.textContent)).join(' / ');
  }return limpar(n.textContent);};
  const nomes={estrofe:'Estrofe',fala:'Fala',rubrica:'Didascália',paragrafo:'Parágrafo',seccao:'Secção'};
  const contabilizar={},entradas=[];
  const candidatos=texto.querySelectorAll('h2,h3,h4,.estrofe,.replica,.fala-vicentina,.didascalia,p,section[id^="poema-"]');
  for(const n of candidatos){
    if(n.closest(excluir) || n.parentElement.closest('.estrofe,.replica,.fala-vicentina,.didascalia') || n.matches('section')&&n.querySelector('h2,h3,h4'))continue;
    const titulo=impressao(n);if(!titulo || n.matches('section')&&titulo.length>150)continue;
    const tipo=n.matches('h2,h3,h4,section')?'seccao':n.matches('.didascalia')?'rubrica':n.matches('.replica,.fala-vicentina,.pt-fala-em-prosa')||n.querySelector('.personagem')?'fala':n.matches('.estrofe')?'estrofe':'paragrafo';
    const numero=contabilizar[tipo]=(contabilizar[tipo]||0)+1;
    if(!n.id){const base=tipo+'-'+digest(titulo);let id=base,k=1;while(document.getElementById(id))id=base+'-'+(++k);n.id=id;}
    n.dataset.ptTrecho=nomes[tipo]+' '+numero;
    entradas.push({n,id:n.id,tipo,label:tipo==='seccao'?titulo:n.dataset.ptTrecho+' · '+titulo.slice(0,82)+(titulo.length>82?'…':''),busca:dobrar(titulo)});
  }
  if(!entradas.length)return;
  const box=criar('details');box.className='pt-consulta-textual';
  const sum=criar('summary','Encontrar e partilhar uma passagem');
  const inner=criar('div'),lab=criar('label','Procurar palavras no texto'),busca=criar('input');
  busca.type='search';busca.id='pt-consulta-busca';lab.htmlFor=busca.id;
  const lista=criar('select');lista.id='pt-consulta-escolha';const selecao=criar('label','Passagem');selecao.htmlFor=lista.id;
  const info=criar('p');info.setAttribute('role','status');
  const ir=criar('a','Ir para a passagem'),copiar=criar('button','Copiar ligação'),anterior=criar('button','← Anteriores'),mais=criar('button','Seguintes →');
  const marca=criar('input');marca.type='checkbox';const legenda=criar('label');legenda.append(marca,document.createTextNode(' Mostrar marcas na margem'));
  const acoes=criar('div');acoes.className='pt-consulta-acoes';acoes.append(ir,copiar);
  const navega=criar('div');navega.className='pt-consulta-nav';navega.append(anterior,mais);
  for(const b of [copiar,anterior,mais])b.type='button';
  const fonte=[...document.querySelectorAll('details')].find(d=>/edição|fonte (?:textual|da transcrição)|texto e fonte/i.test(d.querySelector(':scope > summary')?.textContent||''));
  if(fonte){if(!fonte.id)fonte.id='fonte-da-edicao';const f=criar('a','Consultar a edição');f.href='#'+fonte.id;f.onclick=()=>{fonte.open=true;};acoes.append(f);}
  inner.append(lab,busca,selecao,lista,navega,acoes,legenda,info);box.append(sum,inner);texto.before(box);
  let pagina=0,resultados=[];
  const idAtual=()=>{try{return decodeURIComponent(location.hash.slice(1));}catch{return '';}};
  const urlAtual=()=>{const url=new URL(location.pathname,location.origin);url.hash=lista.value;return url;};
  function escolher(){ir.href='#'+lista.value;ir.hidden=copiar.hidden=!lista.value;}
  function listar(alvo){
    const termos=dobrar(busca.value.trim()).split(/\s+/).filter(Boolean);
    resultados=termos.length?entradas.filter(e=>termos.every(t=>e.busca.includes(t)||dobrar(e.n.dataset.ptTrecho).includes(t))):entradas;
    if(alvo){const index=resultados.findIndex(e=>e.id===alvo);if(index>=0)pagina=Math.floor(index/50);}
    const inicio=pagina*50,grupos=resultados.slice(inicio,inicio+50);
    lista.replaceChildren(...grupos.map(e=>new Option(e.label,e.id,false,e.id===alvo)));
    anterior.hidden=pagina===0;mais.hidden=inicio+50>=resultados.length;lista.disabled=!grupos.length;
    info.textContent=!grupos.length?'Nenhuma passagem com essas palavras.':resultados.length>50?'Passagens '+(inicio+1)+' a '+(inicio+grupos.length)+' de '+resultados.length+'.':'';
    escolher();
  }
  const alvoInicial=idAtual();
  box.addEventListener('toggle',()=>{if(box.open)listar(idAtual());});
  busca.oninput=()=>{pagina=0;listar();};lista.onchange=escolher;
  anterior.onclick=()=>{if(pagina){pagina--;listar();lista.focus();}};
  mais.onclick=()=>{if((pagina+1)*50<resultados.length){pagina++;listar();lista.focus();}};
  marca.onchange=()=>texto.classList.toggle('pt-com-marcas',marca.checked);
  ir.onclick=()=>{const n=document.getElementById(lista.value);if(!n)return;n.tabIndex=-1;n.focus({preventScroll:true});n.scrollIntoView({block:'start'});};
  copiar.onclick=async()=>{const endereco=urlAtual().href;
    try {await navigator.clipboard.writeText(endereco);info.textContent='Ligação para esta passagem copiada.';}
    catch {const campo=criar('input');campo.value=endereco;campo.readOnly=true;campo.setAttribute('aria-label','Ligação para copiar');
      info.replaceChildren(campo);campo.select();}
  };
  if(alvoInicial){const item=entradas.find(e=>e.id===alvoInicial);
    if(item && !document.querySelector('dialog[open]'))requestAnimationFrame(()=>item.n.scrollIntoView({block:'start'}));}
})();
