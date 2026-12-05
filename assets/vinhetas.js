/* Os nove motivos identificam os módulos nas capas e nos índices de estudo. */
(() => {
  'use strict';
  const assets = new URL('./', document.currentScript.src);
  const root = new URL('../', assets);
  const path = location.pathname.slice(root.pathname.length).replace(/index\.html$/, '');
  const modulePage = /^(m[1-9])\/(estudo\/)?$/.exec(path);
  const yearPage = /^[123]\/$/.test(path);
  const collection = path === 'obras/percursos/';
  if (!modulePage && !yearPage && !collection) return;

  function show(host, code, variant, replace = false) {
    if (!host || !/^m[1-9]$/.test(code) || host.querySelector('img.vinheta-modulo')) return;
    const img = new Image(72, 72);
    img.className = 'vinheta-modulo';
    img.alt = '';
    img.decoding = 'async';
    img.setAttribute('data-sem-ampliacao', '');
    img.onload = () => {
      if (replace) host.replaceChildren(img);
      else host.append(img);
      host.classList.add(variant);
    };
    img.src = new URL('vinhetas/' + code + '.webp', assets).href;
  }

  function start() {
    const sheet = document.createElement('link');
    sheet.rel = 'stylesheet';
    sheet.href = new URL('vinhetas.css', assets).href;
    document.head.append(sheet);
    if (modulePage) {
      if (modulePage[2]) show(document.querySelector('.entrada-caderno .cover .marca-caderno'), modulePage[1], 'vinheta-caderno', true);
      else show(document.querySelector('main.cz-index .topo .marca'), modulePage[1], 'vinheta-capa');
    } else if (yearPage) {
      for (const card of document.querySelectorAll('.mods .mod[data-m]')) {
        show(card.querySelector('.mod-a .mod-n'), card.dataset.m.toLowerCase(), 'vinheta-ano');
      }
    } else {
      for (const item of document.querySelectorAll('.colecao-visual li')) {
        const title = item.querySelector('.titulo-oficina');
        const match = title && /\/(m[1-9])\/estudo\/(?:index\.html)?#u1-oficina-de-leitura$/.exec(title.href);
        if (match) show(item.querySelector('.codigo-oficina'), match[1], 'vinheta-colecao');
      }
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, {once: true});
  else start();
})();
