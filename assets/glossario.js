(() => {
  'use strict';
  const campo=document.getElementById('gl-filtro');
  const nav=document.querySelector('#gl-indice nav');
  const grupos=Array.from(nav.querySelectorAll('details'));
  const termos=new Map(Array.from(document.querySelectorAll('article.pt-verbete'),article=>[article.id,article]));
  const normal=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
  const entradas=Array.from(nav.querySelectorAll('a[href^="#"]'),a=>({
    a,li:a.parentElement,grupo:a.closest('details'),texto:normal(a.textContent+' '+a.dataset.ali),id:a.hash.slice(1)
  }));
  const status=document.getElementById('gl-estado');
  function filtrar() {
    const consulta=normal(campo.value);
    for (const e of entradas) e.li.hidden=!consulta.split(/\s+/).every(p=>e.texto.includes(p));
    for (const grupo of grupos) {
      grupo.hidden=!grupo.querySelector('li:not([hidden])');
      if (consulta) grupo.open=!grupo.hidden;
      else grupo.open=false;
    }
    const n=entradas.filter(e=>!e.li.hidden).length;
    status.textContent=consulta?(n===0?'Nenhum conceito encontrado.':n===1?'1 conceito encontrado.':n+' conceitos encontrados.'):'';
  }
  function mostrar(focar) {
    const id=location.hash.slice(1);
    const atual=termos.get(id) || termos.values().next().value;
    for (const a of termos.values()) a.hidden=a!==atual;
    for (const sec of document.querySelectorAll('.gl-familia')) sec.hidden=!sec.contains(atual);
    for (const e of entradas) {
      if (e.id===atual.id) e.a.setAttribute('aria-current','page');
      else e.a.removeAttribute('aria-current');
    }
    if (focar && termos.has(id)) {
      atual.querySelector('h2').focus({preventScroll:true});
      atual.scrollIntoView({block:'start'});
    }
  }
  campo.addEventListener('input',filtrar);
  campo.addEventListener('keydown',e=>{
    if (e.key!=='Enter') return;
    const alvo=entradas.find(x=>!x.li.hidden);
    if (alvo) {e.preventDefault(); if(location.hash===alvo.a.hash) mostrar(true); else location.hash=alvo.a.hash;}
  });
  document.addEventListener('click',e=>{
    if (e.ctrlKey||e.altKey||e.shiftKey||e.metaKey||e.button!==0) return;
    const a=e.target.closest('a[href^="#"]');
    if (a&&a.hash===location.hash&&termos.has(a.hash.slice(1))) {e.preventDefault();mostrar(true);}
  });
  window.addEventListener('hashchange',()=>mostrar(true));
  document.querySelector('.gl-pesquisa').hidden=false;
  document.documentElement.classList.add('gl-ativa');
  mostrar(Boolean(location.hash));
})();
