(() => {
  'use strict';
  const assets = new URL('./',document.currentScript.src);
  if (self !== top) {
    try { if (parent.document.querySelector('#lesson-frame,.leitor-unidade[open]')) return; } catch {}
  }
  const el = (tag,text) => { const n=document.createElement(tag); if (text) n.textContent=text; return n; };
  function draw(url) {
    const qr = qrcodegen.QrCode.encodeText(url,qrcodegen.QrCode.Ecc.MEDIUM);
    const ns = 'http://www.w3.org/2000/svg', size = qr.size + 8;
    const svg = document.createElementNS(ns,'svg'), path = document.createElementNS(ns,'path');
    svg.setAttribute('viewBox','0 0 '+size+' '+size); svg.setAttribute('aria-hidden','true');
    svg.setAttribute('width',size); svg.setAttribute('height',size); svg.style.setProperty('--qr-modulos',size);
    const paper = document.createElementNS(ns,'rect');
    paper.setAttribute('width',size); paper.setAttribute('height',size); paper.setAttribute('fill','#fff');
    const parts = [];
    for (let y=0;y<qr.size;y++) for (let x=0;x<qr.size;x++) if (qr.getModule(x,y)) parts.push('M'+(x+4)+' '+(y+4)+'h1v1h-1z');
    path.setAttribute('fill','#000'); path.setAttribute('d',parts.join('')); svg.append(paper,path);
    return svg;
  }
  function start() {
    if (!document.body || document.querySelector('.pt-qr-mini')) return;
    const css = el('link'); css.rel='stylesheet'; css.href=new URL('partilhar-qr.css',assets); document.head.append(css);
    const mini=el('button'), dialog=el('dialog'), title=el('h2','Partilhar este ponto');
    mini.type='button'; mini.className='pt-qr-mini'; mini.title='Ampliar o código QR';
    mini.setAttribute('aria-label','Ampliar o código QR e partilhar este ponto'); mini.setAttribute('aria-haspopup','dialog');
    dialog.className='pt-qr-dialog'; title.id='pt-qr-titulo'; dialog.setAttribute('aria-labelledby',title.id);
    const large=el('div'), link=el('a'), copy=el('button','Copiar ligação'), close=el('button','Fechar');
    large.className='pt-qr-grande'; copy.type=close.type='button'; link.className='pt-qr-link';
    const actions=el('div'); actions.className='pt-qr-acoes'; actions.append(copy,close);
    const status=el('p'); status.setAttribute('role','status');
    dialog.append(title,large,link,actions,status); document.body.append(mini,dialog);
    let current='', frame=0, timer=0;
    const student = document.getElementById('student-link');
    const watched = new WeakSet();
    function watch(doc) {
      if (watched.has(doc)) return;
      watched.add(doc);
      doc.addEventListener('scroll',onscrollend,true);
      doc.defaultView.addEventListener('hashchange',schedule);
      doc.addEventListener('click',schedule,true);
      doc.addEventListener('change',schedule,true);
      new MutationObserver(schedule).observe(doc.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['data-partilhar-cartao','data-partilha-atual']});
    }
    function destination() {
      const projector = document.getElementById('lesson-frame');
      let doc=document, insideReader=false;
      try {
        if (projector?.contentDocument?.location.protocol.startsWith('http')) { doc=projector.contentDocument; watch(doc); }
        let reader=doc.querySelector('.leitor-unidade[open] iframe');
        while (reader?.contentDocument?.location.protocol.startsWith('http')) {
          doc=reader.contentDocument; watch(doc); insideReader=true;
          reader=doc.querySelector('.leitor-unidade[open] iframe');
        }
      } catch {}
      const enderecoDaObra = doc.querySelector('.po-tela[open][data-po-leitura]')?.dataset.poLeitura;
      if (enderecoDaObra) {
        try {
          const passagem = new URL(enderecoDaObra,doc.location.href);
          if (passagem.origin === doc.location.origin && passagem.pathname === doc.location.pathname &&
              passagem.hash && !passagem.search) return passagem.href;
        } catch { /* Mantém o destino normal quando falta uma passagem pública válida. */ }
      }
      const shared = doc.querySelector('[data-partilhar-momento]');
      const u = new URL(shared?.href || (projector && student && !insideReader ? student.href : doc.location.href));
      const panel=u.pathname.match(/\/(m[1-9])\/painel-(m[1-9]-f\d+)\/(?:index\.html)?$/);
      if (panel && panel[1]===panel[2].split('-')[0]) u.pathname=u.pathname.replace('/painel-'+panel[2]+'/', '/licao-'+panel[2]+'/');
      const card=doc.querySelector('[data-partilhar-cartao]');
      if (card && /\/licao-m\d+-f\d+\//.test(u.pathname)) u.searchParams.set('cartao',card.dataset.partilharCartao);
      else if (!card && !projector) u.searchParams.delete('cartao');
      for (const k of ['projetar','recomecar']) u.searchParams.delete(k);
      if (/^#(?:respostas|professor|docente)(?:$|[-/])/i.test(u.hash)) u.hash='';
      const slide=doc.querySelector('.vista-aula:not([hidden])');
      if (slide && /\/estudo\/aula\/(?:index\.html)?$/.test(u.pathname)) {
        u.pathname=u.pathname.replace(/aula\/(?:index\.html)?$/,'');
        u.hash=slide.dataset.regresso || (slide.dataset.unidade+'-quadro-aula');
      }
      const book=doc.querySelector('.texto-obra');
      if (book) {
        const paragraphs=book.querySelectorAll('[id]');
        for (const p of paragraphs) {
          const r=p.getBoundingClientRect();
          if (r.height && r.bottom > 90) { if (r.top < doc.defaultView.innerHeight) u.hash=p.id; break; }
        }
      }
      return window.PTPartilhaPercursos?.getURL(doc,u)?.href || u.href;
    }
    function update() {
      frame=0;
      const modal=[...document.querySelectorAll('dialog[open]')].filter(d=>d!==dialog).pop();
      const host=modal || document.fullscreenElement || document.body;
      if (mini.parentElement!==host && host!==dialog) host.append(mini);
      let floor=0;
      for (const bar of document.querySelectorAll('.casca-acoes,.phase-actions,.passos-aula')) {
        const r=bar.getBoundingClientRect();
        if (r.height && r.bottom >= innerHeight-2 && r.top > innerHeight*.55 && r.top < innerHeight) floor=Math.max(floor,innerHeight-r.top);
      }
      mini.style.setProperty('--qr-rodape',floor+'px');
      const url=destination();
      if (url===current) return;
      try {
        const svg=draw(url);
        mini.style.setProperty('--qr-modulos',svg.getAttribute('width'));
        document.documentElement.style.setProperty('--qr-modulos',svg.getAttribute('width'));
        mini.replaceChildren(svg); large.replaceChildren(svg.cloneNode(true));
        link.href=url; link.textContent=url; status.textContent=''; current=url;
        document.documentElement.classList.add('pt-qr-pronto');
      } catch { mini.textContent='QR'; link.href=url; link.textContent=url; large.textContent='Abre ou copia a ligação abaixo.'; }
    }
    function schedule() { if (!frame) frame=requestAnimationFrame(update); }
    function onscrollend() { clearTimeout(timer); timer=setTimeout(schedule,100); }
    mini.onclick=() => { update(); dialog.showModal(); close.focus(); };
    close.onclick=()=>dialog.close(); dialog.onclick=e=>{ if(e.target===dialog && !e.target.closest('.pt-qr-dialog :is(h2,a,button,svg,div,p)')) { const r=dialog.getBoundingClientRect(); if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) dialog.close(); } };
    dialog.addEventListener('close',()=>mini.focus({preventScroll:true}));
    copy.onclick=async()=>{
      try { await navigator.clipboard.writeText(link.href); status.textContent='Ligação copiada.'; }
      catch { const r=new Range(); r.selectNodeContents(link); const s=getSelection(); s.removeAllRanges(); s.addRange(r); status.textContent='Ligação selecionada para copiar.'; }
    };
    document.addEventListener('pt:cartao-obra',schedule);
    if (student) new MutationObserver(schedule).observe(student,{attributes:true,attributeFilter:['href']});
    for (const event of ['hashchange','popstate','pageshow','resize']) window.addEventListener(event,schedule);
    for (const event of ['click','change','keyup','fullscreenchange','toggle','close','load']) document.addEventListener(event,schedule,true);
    document.addEventListener('scroll',onscrollend,true);
    new MutationObserver(records=>{
      if (records.some(r=>r.type==='attributes' || [...r.addedNodes].some(n=>n.nodeType===1 && (n.matches('[data-partilhar-momento],[data-partilhar-cartao],.vista-aula,dialog') || n.querySelector('[data-partilhar-momento],[data-partilhar-cartao],.vista-aula'))))) schedule();
    }).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['open','data-partilha-atual','data-partilhar-cartao']});
    update();
  }
  const ready=()=>document.body ? start() : document.addEventListener('DOMContentLoaded',start,{once:true});
  if (window.qrcodegen) ready();
  else {
    let generator=[...document.scripts].find(s=>s.src===new URL('qrcodegen.js',assets).href);
    if (!generator) { generator=el('script'); generator.src=new URL('qrcodegen.js',assets); document.head.append(generator); }
    generator.addEventListener('load',ready,{once:true});
  }
})();
