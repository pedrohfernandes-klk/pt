/* Os traços ficam ancorados à imagem ou à palavra onde o gesto começou. */
(() => {
  'use strict';
  if (window.PTDesenhoLivre || !window.PointerEvent) return;
  window.PTDesenhoLivre = true;
  const estilo = document.createElement('link');
  estilo.rel = 'stylesheet';
  estilo.href = new URL('anotar-livre.css', document.currentScript.src).href;
  document.head.append(estilo);
  const ns = 'http://www.w3.org/2000/svg';
  const make = (tag, text) => { const n = document.createElement(tag); n.textContent = text || ''; return n; };
  const svg = (tag, attrs = {}) => {
    const n = document.createElementNS(ns, tag);
    for (const [k,v] of Object.entries(attrs)) n.setAttribute(k, v);
    return n;
  };
  const colors = {ouro:'#efb812',azul:'#0071cf',coral:'#df4160'};
  const textos = 'p,blockquote,.estrofe,.verso,.replica,.fala-vicentina,li,td,dd,h1,h2,h3,h4,.source,.po-texto';
  const fora = '[data-anotar-ui],nav,footer,button,select,input,textarea,summary,[contenteditable=true],[data-private],[aria-hidden=true]';
  const modalImagens = '.ampliar-leitura-dialogo,.amp-ov,.an-img-dialogo';
  const paleta = make('section'); paleta.className = 'pt-desenho'; paleta.dataset.anotarUi = '';
  paleta.setAttribute('aria-label','Anotação à mão');
  const barra = make('div'); barra.className = 'pt-desenho-opcoes'; barra.hidden = true;
  const botao = (label,fn,parent=barra) => {
    const b=make('button',label); b.type='button'; b.addEventListener('click',fn); parent.append(b); return b;
  };
  const abrir = botao('Desenhar',()=>ativo ? sair() : entrar(),paleta);
  abrir.setAttribute('aria-expanded','false');
  const instrucoes = make('p'); barra.append(instrucoes);
  const grupo = label => { const g=make('div');g.setAttribute('role','group');g.setAttribute('aria-label',label);barra.append(g);return g; };
  const modos = grupo('Ferramenta'), tons=grupo('Cor'), acoes=grupo('Ações');
  let ferramenta='livre', cor='azul', ativo=false, gesto=null, frame=0, ctx=null, linhas=[], memoria=new Map(), historicos=new Map();
  window.ptDesenhoEmCurso=()=>ativo;
  const alvosConhecidos=new Map();
  for(const [id,nome] of Object.entries({livre:'Traço',circulo:'Círculo',marcador:'Marcador',borracha:'Borracha'})) {
    const b=botao(nome,()=>{ferramenta=id;atualizar();},modos);b.dataset.ferramenta=id;
  }
  for(const [id,nome] of Object.entries({ouro:'Amarelo',azul:'Azul',coral:'Coral'})) {
    const b=botao(nome,()=>{cor=id;atualizar();},tons);b.dataset.tinta=id;b.style.setProperty('--pt-tinta-livre',colors[id]);
  }
  const undo=botao('Desfazer',desfazer,acoes);botao('Sair do desenho',sair,acoes);
  const estado=make('p');estado.setAttribute('role','status');estado.className='pt-desenho-estado';barra.append(estado);paleta.append(barra);
  const tela=svg('svg',{'aria-hidden':'true','focusable':'false',class:'pt-desenho-tela'});tela.setAttribute('data-anotar-ui','');
  function dialogo() {
    return [...document.querySelectorAll('dialog[open],.amp-ov,[role=dialog][aria-modal=true]')].filter(n=>n.getClientRects().length).at(-1);
  }
  function contexto() {
    const d=dialogo(), projeto=!!window.ptSalaDeAnotacao?.();
    const imagem=d&&(d.matches(modalImagens)||d.querySelector('.ampliar-leitura-imagem,.amp-img,.an-img-plano'));
    const cartao=d?.matches('.po-tela') ? d.querySelector('.po-numero')?.textContent.trim() || '' : '';
    const aula=document.querySelector('[aria-current=step][data-fase],.momento:not([hidden]),.vista-aula:not([hidden])');
    const fase=(location.hash.match(/^#s\d+\/[a-z-]+/i)||[])[0]||'';
    const etapa=projeto && !cartao ? (aula?.id || aula?.dataset.fase || location.hash) : '';
    const lugar = cartao?'cartao:'+cartao:'pagina';
    return {d, publico:projeto, bloqueado:!!d && !imagem && !d.matches('.po-tela'),
      key:['pt-tracos:1',location.pathname,new URLSearchParams(location.search).get('licao')||'',fase,etapa,lugar].join('|'),
      host:d||document.body};
  }
  const valid = l => l && Object.hasOwn(colors,l.cor) && ['livre','circulo','marcador'].includes(l.tipo) &&
    typeof l.alvo==='string' && Array.isArray(l.pontos) && l.pontos.length>0 && l.pontos.length<=1024 &&
    l.pontos.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite));
  function ler(c) {
    if(c.publico)return memoria.get(c.key)||[];
    try {const a=JSON.parse(localStorage.getItem(c.key)||'[]');return Array.isArray(a)?a.filter(valid):[];} catch{return [];}
  }
  function guardar() {
    if(!ctx || contexto().key!==ctx.key || contexto().publico!==ctx.publico)return;
    if(ctx.publico){memoria.set(ctx.key,linhas);return;}
    try {if(linhas.length)localStorage.setItem(ctx.key,JSON.stringify(linhas));else localStorage.removeItem(ctx.key);}
    catch {estado.textContent='Sem espaço no navegador. As marcas desta página ficam disponíveis nesta sessão.';}
  }
  const histKey=()=> (ctx.publico?'sala:':'pessoal:')+ctx.key;
  function alterar(proximas) {
    const k=histKey(),h=historicos.get(k)||[];h.push(linhas);if(h.length>35)h.shift();historicos.set(k,h);
    linhas=proximas;guardar();atualizar();agendar();
  }
  function desfazer() {
    const h=historicos.get(histKey())||[];
    if(h.length){linhas=h.pop();guardar();}else if(linhas.length){linhas=linhas.slice(0,-1);guardar();}
    estado.textContent='Última alteração desfeita.';atualizar();agendar();
  }
  function atualizar() {
    modos.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.ferramenta===ferramenta)));
    tons.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tinta===cor)));
    undo.disabled=!ctx||(!linhas.length&&!historicos.get(histKey())?.length);
    if(ctx)instrucoes.textContent=ctx.publico?'Marcas apenas nesta projeção.':'Marcas guardadas neste navegador.';
  }
  function entrar() {
    sincronizar();if(!ctx||ctx.bloqueado)return;
    ativo=true;barra.hidden=false;abrir.setAttribute('aria-expanded','true');ctx.host.classList.add('pt-desenho-ativo');
    estado.textContent='Arrasta sobre o texto ou a imagem. Escape permite voltar a percorrer a página.';
    modos.querySelector('[aria-pressed=true]')?.focus();agendar();
  }
  function sair() {
    gesto=null;ativo=false;barra.hidden=true;abrir.setAttribute('aria-expanded','false');
    ctx?.host.classList.remove('pt-desenho-ativo');if(abrir.isConnected)abrir.focus({preventScroll:true});agendar();
  }
  function sincronizar(){
    const c=contexto();if(!c.host)return;
    if(ctx?.host===c.host && ctx.key===c.key && ctx.publico===c.publico && ctx.bloqueado===c.bloqueado)return;
    if(ctx){ctx.host.classList.remove('pt-desenho-ativo');}
    gesto=null;ativo=false;barra.hidden=true;abrir.setAttribute('aria-expanded','false');
    if(ctx?.publico && !c.publico){
      memoria.clear();for(const chave of historicos.keys())if(chave.startsWith('sala:'))historicos.delete(chave);
    }
    ctx=c;linhas=[];alvosConhecidos.clear();tela.replaceChildren();c.host.append(tela);
    const ferramentas=c.d?.matches('.po-tela') && c.d.querySelector('.po-ferramentas');
    (ferramentas || c.host).append(paleta);paleta.inert=false;paleta.hidden=c.bloqueado;
    if(!c.bloqueado)linhas=ler(c);atualizar();
  }
  const clean=s=>s.replace(/\s+/gu,' ').trim();
  function hash(s){let k=2166136261;for(let i=0;i<s.length;i++)k=Math.imul(k^s.charCodeAt(i),16777619)>>>0;return k.toString(36);}
  function identificador(el) {
    if(el.tagName==='IMG'){
      const link=el.closest('a')?.href;
      const ficheiro=el.getAttribute('data-original')||el.getAttribute('data-ampliar-leitura')||
        (link && /\.(?:png|webp|jpe?g|gif|avif|svg)(?:[?#]|$)/i.test(link)?link:null)||el.currentSrc||el.src;
      return 'img:'+new URL(ficheiro,location.href).pathname+'|'+(el.alt||'');
    }
    const txt=clean(el.textContent);
    if(el.id)return 'id:'+el.id+'|'+hash(txt);
    const caminho=[];let n=el;
    while(n && !n.id && n!==ctx.host) {
      let anterior=n.previousElementSibling, ordem=1;
      while(anterior){if(anterior.tagName===n.tagName && !anterior.hasAttribute('data-anotar-ui'))ordem++;anterior=anterior.previousElementSibling;}
      caminho.push(n.tagName+ordem);n=n.parentElement;
    }
    return 'txt:'+(n?.id||'')+'/'+caminho.reverse().join('/')+'|'+hash(txt);
  }
  function elegiveis(host){return [...host.querySelectorAll('img,'+textos)].filter(n=>!n.closest('[data-anotar-ui],.pt-lapis,.pt-voz,[hidden]'));}
  function superficie(el) {
    if(!ctx||!el||!ctx.host.contains(el)||el.closest('[data-anotar-ui]'))return null;
    if(ctx.d?.matches('.po-tela')&&!el.closest('.po-palco .po-texto'))return null;
    const imagem=el.closest('img');if(imagem && imagem.clientWidth>=50 && imagem.clientHeight>=35)return imagem;
    if(el.closest(fora))return null;
    const n=el.closest(textos);return n && !n.closest('.pt-lapis,.pt-voz') && clean(n.textContent)?n:null;
  }
  function palavras(el){
    const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let nodes=[],n,offset=0;
    while((n=w.nextNode())){nodes.push([n,offset]);offset+=n.length;}
    return nodes;
  }
  function palavraEm(el,x,y){
    if(el.tagName==='IMG')return null;
    const pos=document.caretPositionFromPoint?.(x,y), r=pos?null:document.caretRangeFromPoint?.(x,y);
    const node=pos?.offsetNode||r?.startContainer, off=pos?.offset??r?.startOffset;
    if(node?.nodeType!==Node.TEXT_NODE||!el.contains(node))return null;
    const base=palavras(el).find(v=>v[0]===node)?.[1];if(base===undefined)return null;
    const words=[...node.data.matchAll(/[\p{L}\p{M}\p{N}]+/gu)];
    const w=words.find(m=>m.index<=off&&off<=m.index+m[0].length)||words.at(-1);if(!w)return null;
    return [base+w.index,w[0]];
  }
  function ref(el,l) {
    const b=el.getBoundingClientRect();
    if(!b.width||!b.height)return null;
    if(l.palavra){
      const [i,word]=l.palavra;
      const n=palavras(el).find(([t,a])=>i>=a&&i+word.length<=a+t.length);
      if(n&&n[0].data.slice(i-n[1],i-n[1]+word.length)===word) {
        const r=new Range();r.setStart(n[0],i-n[1]);r.setEnd(n[0],i-n[1]+word.length);
        const p=r.getClientRects()[0];if(p?.height)return {x:p.left,y:p.top,w:p.height,h:p.height};
      }
    }
    if(el.tagName==='IMG' && el.naturalWidth && el.naturalHeight) {
      const style=getComputedStyle(el), conjunto=style.objectFit;
      if(conjunto==='contain'||conjunto==='scale-down'||conjunto==='cover') {
        const factors=[b.width/el.naturalWidth,b.height/el.naturalHeight];
        const factor=conjunto==='cover'?Math.max(...factors):Math.min(...factors,conjunto==='scale-down'?1:Infinity);
        const w=el.naturalWidth*factor,h=el.naturalHeight*factor;
        const pos=style.objectPosition.split(' ');
        const align=(v,resto)=>v&&v.endsWith('%')?resto*parseFloat(v)/100:parseFloat(v)||0;
        return {x:b.left+align(pos[0],b.width-w),y:b.top+align(pos[1],b.height-h),w,h};
      }
    }
    return {x:b.left,y:b.top,w:b.width,h:b.height};
  }
  const coords=(e,r)=>[(e.clientX-r.x)/r.w,(e.clientY-r.y)/r.h].map(n=>Math.round(n*10000)/10000);
  const XY=(p,r)=>[r.x+p[0]*r.w,r.y+p[1]*r.h];
  function geometria(l,r){
    const pts=l.pontos.map(p=>XY(p,r));if(l.tipo!=='circulo')return pts;
    const a=pts[0],b=pts.at(-1),cx=(a[0]+b[0])/2,cy=(a[1]+b[1])/2;
    return Array.from({length:49},(_,i)=>[cx+(b[0]-a[0])/2*Math.cos(i*Math.PI/24),cy+(b[1]-a[1])/2*Math.sin(i*Math.PI/24)]);
  }
  function dist(p,a,b){const x=b[0]-a[0],y=b[1]-a[1],n=x*x+y*y,t=n?Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*y)/n)):0;return Math.hypot(p[0]-a[0]-t*x,p[1]-a[1]-t*y);}
  function renderizar() {
    frame=0;sincronizar();if(!ctx||ctx.bloqueado)return;
    const all=gesto?[...linhas,gesto.linha]:linhas;
    if(!all.length){if(tela.childElementCount)tela.replaceChildren();return;}
    let nos;
    const orig=tela.getBoundingClientRect(),frag=document.createDocumentFragment();
    for(const [ordem,l] of all.entries()){
      let el=alvosConhecidos.get(l.alvo);
      if(!el?.isConnected || !ctx.host.contains(el) || identificador(el)!==l.alvo) {
        nos ||= elegiveis(ctx.host);
        el=nos.find(n=>identificador(n)===l.alvo&&n.getClientRects().length);
        if(el)alvosConhecidos.set(l.alvo,el);
      }
      if(!el)continue;const r=ref(el,l),b=el.getBoundingClientRect();if(!r||b.bottom<0||b.top>innerHeight)continue;
      const imagem=el.tagName==='IMG';
      let left=imagem?b.left:0,right=imagem?b.right:innerWidth,top=imagem?b.top:0,bottom=imagem?b.bottom:innerHeight;
      for(let p=el.parentElement;p&&p!==document.body;p=p.parentElement){const cs=getComputedStyle(p);if(!/(auto|scroll|hidden|clip)/.test(cs.overflowX+' '+cs.overflowY))continue;const br=p.getBoundingClientRect();left=Math.max(left,br.left);right=Math.min(right,br.right);top=Math.max(top,br.top);bottom=Math.min(bottom,br.bottom);}
      if(right<=left||bottom<=top)continue;
      const nested=svg('svg',{x:left-orig.left,y:top-orig.top,width:right-left,height:bottom-top,overflow:'hidden'});
      const points=geometria(l,r).map(p=>[p[0]-left,p[1]-top].join(',')).join(' ');
      nested.append(svg('polyline',{points,'data-ordem':ordem,fill:'none',stroke:colors[l.cor],'stroke-width':l.tipo==='marcador'?14:3,'stroke-opacity':l.tipo==='marcador'?.46:.96,'stroke-linecap':'round','stroke-linejoin':'round'}));frag.append(nested);
    }
    tela.replaceChildren(frag);
  }
  function agendar(){if(!frame)frame=requestAnimationFrame(renderizar);}
  let suprimirClique=false;
  document.addEventListener('pointerdown',e=>{
    if(!ativo||gesto||e.button!==0||!e.isPrimary)return;
    if(ferramenta==='borracha'){
      if(e.target.closest('[data-anotar-ui],button,nav,footer,input,textarea,select'))return;
      for(const path of [...tela.querySelectorAll('polyline')].reverse()){
        const caixa=path.parentElement,orig=tela.getBoundingClientRect();
        const x=e.clientX-orig.left-caixa.x.baseVal.value,y=e.clientY-orig.top-caixa.y.baseVal.value;
        if(x<0 || y<0 || x>caixa.width.baseVal.value || y>caixa.height.baseVal.value)continue;
        const p=[x,y];
        const pts=Array.from(path.points,n=>[n.x,n.y]);
        if(!pts.some((a,i)=>dist(p,a,pts[i+1]||a)<13))continue;
        const i=Number(path.getAttribute('data-ordem'));alterar(linhas.filter((_,k)=>k!==i));estado.textContent='Marca apagada.';
        e.preventDefault();e.stopImmediatePropagation();suprimirClique=true;break;
      }return;
    }
    const alvo=superficie(e.target);if(!alvo)return;
    const id=identificador(alvo), linha={alvo:id,tipo:ferramenta,cor,palavra:palavraEm(alvo,e.clientX,e.clientY),pontos:[]};
    alvosConhecidos.set(id,alvo);
    const r=ref(alvo,linha);if(!r)return;
    e.preventDefault();e.stopImmediatePropagation();suprimirClique=true;
    linha.pontos=[coords(e,r)];gesto={id:e.pointerId,alvo,linha};alvo.setPointerCapture?.(e.pointerId);agendar();
  },true);
  document.addEventListener('pointermove',e=>{
    if(!gesto||e.pointerId!==gesto.id)return;const r=ref(gesto.alvo,gesto.linha);if(!r)return;
    const pts=gesto.linha.pontos,p=coords(e,r);if(gesto.linha.tipo==='circulo')pts[1]=p;else if(pts.length<1024)pts.push(p);
    e.preventDefault();e.stopImmediatePropagation();agendar();
  },true);
  document.addEventListener('pointerup',e=>{
    if(!gesto||e.pointerId!==gesto.id)return;const g=gesto;gesto=null;const r=ref(g.alvo,g.linha);
    if(r){const p=coords(e,r);if(g.linha.tipo==='circulo')g.linha.pontos[1]=p;else if(g.linha.pontos.length<1024)g.linha.pontos.push(p);}
    if(g.linha.pontos.length>1)alterar([...linhas,g.linha]);e.preventDefault();e.stopImmediatePropagation();agendar();
  },true);
  document.addEventListener('pointercancel',()=>{gesto=null;suprimirClique=false;agendar();},true);
  document.addEventListener('click',e=>{if(suprimirClique){suprimirClique=false;if(!e.target.closest('[data-anotar-ui]')){e.preventDefault();e.stopImmediatePropagation();}}},true);
  window.addEventListener('keydown',e=>{if(!ativo)return;if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();sair();}else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&!e.target.matches('input,textarea')){e.preventDefault();desfazer();}},true);
  document.addEventListener('selectstart',e=>{if(ativo&&superficie(e.target))e.preventDefault();});
  const observer=new MutationObserver(changes=>{if(changes.some(m=>!m.target.closest?.('[data-anotar-ui]')))agendar();});
  function start(){if(!document.body)return;observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['open','hidden','src','data-mode','data-modo','class','style']});agendar();}
  document.addEventListener('scroll',agendar,{capture:true,passive:true});window.addEventListener('resize',agendar,{passive:true});
  document.addEventListener('load',e=>{if(e.target instanceof HTMLImageElement)agendar();},true);
  window.addEventListener('hashchange',agendar);window.addEventListener('popstate',agendar);
  window.addEventListener('storage',e=>{if(ctx&&!ctx.publico&&e.key===ctx.key){linhas=ler(ctx);agendar();}});
  window.addEventListener('pagehide',()=>{memoria.clear();historicos.clear();});
  if(document.body)start();else document.addEventListener('DOMContentLoaded',start,{once:true});
})();
