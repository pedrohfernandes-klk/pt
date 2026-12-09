(() => {
  'use strict';
  const busca = document.getElementById('procura-lugar');
  const lista = document.getElementById('lista-lugares');
  const fichas = [...document.querySelectorAll('article.pt-verbete[id]')];
  if (!busca || !lista || !fichas.length) return;
  const normal = valor => valor.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const nomes = new Map(fichas.map(f => [f.id, normal(f.textContent)]));
  const links = [...lista.querySelectorAll('[data-lugar]')];
  const total = document.getElementById('total-lugar');
  const pesquisa = document.querySelector('.controles-lugar');
  const regresso = document.createElement('a');
  regresso.href = '#lugares';
  regresso.className = 'lugar-voltar';
  regresso.textContent = 'Voltar à pesquisa de lugares';
  document.getElementById('fichas-lugares').before(regresso);
  pesquisa.hidden = false;
  function filtrar() {
    const palavras = normal(busca.value.trim()).split(/\s+/).filter(Boolean);
    let n = 0;
    for (const li of links) {
      li.hidden = !palavras.every(p => nomes.get(li.dataset.lugar).includes(p));
      if (!li.hidden) n++;
    }
    total.textContent = n === 1 ? '1 lugar' : n + ' lugares';
    if (!n) total.textContent += '. Experimenta outra palavra.';
  }
  function abrir(mover = false) {
    let id;
    try { id = decodeURIComponent(location.hash.slice(1)); } catch { id = ''; }
    const atual = fichas.find(f => f.id === id);
    for (const ficha of fichas) ficha.hidden = ficha !== atual;
    document.getElementById('lugares').hidden = !!atual;
    regresso.hidden = !atual;
    if (atual && mover) {
      const titulo = atual.querySelector('h2');
      titulo.tabIndex = -1;
      titulo.focus({preventScroll:true});
      regresso.scrollIntoView({block:'start'});
    } else if (mover && id === 'lugares') {
      busca.focus();
    }
  }
  fetch('../../assets/atlas-lugares-indice.json').then(r=>r.ok?r.json():[]).then(itens=>{
    for (const item of itens) if (nomes.has(item.id)) nomes.set(item.id,nomes.get(item.id)+' '+normal((item.aliases||[]).join(' ')));
    filtrar();
  }).catch(()=>{});
  for (const mapa of document.querySelectorAll('.lugar-mapa')) {
    mapa.addEventListener('toggle', () => {
      if (!mapa.open || mapa.querySelector('iframe')) return;
      const lat = Number(mapa.dataset.lat), lon = Number(mapa.dataset.lon);
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
      const d = mapa.dataset.regional === '1' ? .18 : .025;
      const url = new URL('https://www.openstreetmap.org/export/embed.html');
      url.searchParams.set('bbox', [lon-d,lat-d,lon+d,lat+d].join(','));
      url.searchParams.set('marker', lat+','+lon);
      url.searchParams.set('layer','mapnik');
      const frame = document.createElement('iframe');
      frame.title = 'Mapa da referência geográfica de '+mapa.closest('article').querySelector('h2').textContent;
      frame.loading = 'lazy';
      frame.referrerPolicy = 'no-referrer';
      frame.src = url.href;
      mapa.append(frame);
    });
  }
  const q = new URLSearchParams(location.search).get('q');
  if (q) busca.value = q;
  busca.addEventListener('input',filtrar);
  window.addEventListener('hashchange',()=>abrir(true));
  filtrar();
  abrir(!!location.hash);
})();
