/* Ficha de consulta com ligação permanente. Guarda apenas a pedido do leitor. */
(() => {
  'use strict';
  const atlas = new URL('../atlas/',document.currentScript.src);
  const chave = 'pt-atlas-pessoas-guardadas-v1';
  const guardar = () => {
    try {const ids=JSON.parse(localStorage.getItem(chave));return new Set(Array.isArray(ids)?ids:[]);}
    catch {return new Set();}
  };
  const criar=(tag,texto,classe)=>{
    const el=document.createElement(tag);el.textContent=String(texto||'').replace(/_([^_]+)_/g,'$1');
    if(classe)el.className=classe;return el;
  };
  let aberto, numero=0;
  function mostrar(p, link, url) {
    if(aberto?.open)aberto.close();
    const d=criar('dialog','','pt-atlas-ficha');
    const topo=criar('header');const titulo=criar('h2',p.nome);
    titulo.id='pt-atlas-ficha-titulo';d.setAttribute('aria-labelledby',titulo.id);
    const fechar=criar('button','Fechar');fechar.type='button';fechar.autofocus=true;fechar.onclick=()=>d.close();
    topo.append(criar('span','Atlas do mundo lusófono'),fechar);
    const meta=criar('p',[p.onde,p.quando].filter(Boolean).join(' · '),'pt-atlas-meta');
    d.append(topo,titulo,meta,criar('p',p.quem));
    const onde=url.searchParams.get('obra');
    if(onde){
      const papel={autoria:'Autoria da leitura',audiovisual:'Participação no audiovisual',imagem:'Crédito da imagem',fonte:'Fonte citada',mencao:'Referência nesta leitura'};
      const linha=criar('p','','pt-atlas-motivo');
      linha.append(criar('strong',papel[url.searchParams.get('papel')]||'Nesta leitura'),document.createTextNode(' · '+onde));d.append(linha);
    }
    const acoes=criar('footer');const integral=criar('a','Abrir a ficha completa');integral.href=url.href;
    if(!new URLSearchParams(location.search).has('projetar')&&!document.querySelector('.aula-projetada')&&!document.body.matches('.projected,[data-mode="projection"]')){
      const btn=criar('button');btn.type='button';
      function estado(ids){const sim=ids.has(p.id);btn.textContent=sim?'Retirar das guardadas':'Guardar pessoa';btn.setAttribute('aria-pressed',String(sim));}
      estado(guardar());
      btn.onclick=()=>{const ids=guardar();if(ids.has(p.id))ids.delete(p.id);else ids.add(p.id);
        try{localStorage.setItem(chave,JSON.stringify([...ids]));estado(ids);}catch{btn.textContent='O navegador não permite guardar';}
      };acoes.append(btn);
    }
    acoes.append(integral);d.append(acoes);document.body.append(d);
    d.addEventListener('close',()=>{d.remove();if(aberto===d)aberto=null;if(link.isConnected)link.focus({preventScroll:true});},{once:true});
    d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}});
    aberto=d;d.showModal();
  }
  document.addEventListener('click',event=>{
    const a=event.target.closest?.('a[href]');if(!a||event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey||a.closest('.pt-atlas-ficha')||!window.HTMLDialogElement)return;
    const url=new URL(a.href);
    if(url.origin!==atlas.origin || url.pathname.replace(/index\.html$/,'')!==atlas.pathname || !/^#figura-[\w-]+$/.test(url.hash))return;
    event.preventDefault();const pedido=++numero;
    document.dispatchEvent(new CustomEvent('pt:atlas-pedido',{detail:{id:url.hash.slice(8),mostrar:p=>{
      if(numero!==pedido)return;
      if(!p){location.assign(url);return;}mostrar(p,a,url);
    }}}));
  });
})();
