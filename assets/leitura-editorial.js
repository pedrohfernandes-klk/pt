(() => {
  'use strict';
  const base = new URL('../',document.currentScript.src);
  // Apenas prosa de estudo. Os textos literários, os enunciados interativos e as
  // anotações já feitas pelo editor conservam a marcação que lhes foi dada.
  const prose = [
    '.materia > p', '.panorama-intro', '.panorama li p', '.cover > p:not([class])',
    '.jogo .ler .abre-gancho', '.jogo p.aula-linha', '.task-reader .tf-p', '.task-reader .tf-nota',
    '.comentario-texto', '.comentada p', '.indicio-foco p', '.rascunho-foco p',
    '.passos-escrita p', '.oficina-leitura p', '.ob-comp > p', 'main.ob > p',
    '.grupo-topo .prova-esperada', '.p-cab .p-lead', '.task-model p', '.task-consultation',
    '.task-example > p', '.map-header > p:not(.map-kicker)', '.vista-aula .nota-aula p',
    '.quadro-da-aula details p', '.task-theme > p', '.pagina-livro > p:not([class])',
    '#app p.context', '#app p.note', '#app p.callout', '#laboratorio .of-entrada',
    '.jogo .ler p:not([class])', '.ob-ficha p:not([class])', '.cartao-leitura > p:not([class])'
  ].join(',');
  const excluded = 'blockquote, figure, .excerto, .passagem figure, .estrofe, .verso, .fonte, .poema, .pass-prosa, .quiz, .opcoes, [contenteditable], button, nav, [role="dialog"]';
  const lessons = {
    'martim codax':'obras/ler/medieval/codax-ondas-vigo.html', 'fernão lopes':'obras/ler/cronica/primeira-parte.html',
    'luís de camões':'m3/', 'almeida garrett':'obras/ler/garrett/garrett-frei-luis-sousa.html',
    'fernando pessoa':'obras/ler/pessoa/', 'camilo castelo branco':'m5/estudo/#u1-ler',
    'eça de queirós':'obras/ler/maias/', 'cesário verde':'obras/ler/cesario/',
    'josé saramago':'m9/estudo/#u1-ler', 'padre antónio vieira':'m4/estudo/#u1-ler',
    'cantiga de amigo':'m1/licao-m1-f01/', 'paralelismo':'m1/licao-m1-f19/', 'refrão':'m1/licao-m1-f19/',
    'leixa-pren':'m1/licao-m1-f02/', 'personagem coletiva':'m1/licao-m1-f20/',
    'aparte':'m2/licao-m2-f10/', 'ironia dramática':'m4/licao-m4-f26/',
    'conceito predicável':'m4/licao-m4-f02/', 'alegoria':'m4/licao-m4-f01/',
    'didascália':'m4/licao-m4-f20/', 'analepse':'m5/licao-m5-f10/',
    'apóstrofe':'m6/licao-m6-f01/', 'heterónimos':'m7/estudo/#u2-ler',
    'fingimento poético':'m7/licao-m7-f02/', 'ritmo narrativo':'m9/licao-m9-f16/'
  };
  const titles = ['Frei Luís de Sousa','Os Lusíadas','Os Maias','Amor de Perdição',
    'Memorial do Convento','Farsa de Inês Pereira','Sermão de Santo António aos Peixes',
    'O Sentimento dum Ocidental','O Guardador de Rebanhos','Tabacaria'];
  const quotedOrTerm = new RegExp('«[^«»\\n]{1,140}»|(?<![\\p{L}\\p{N}])(?:'+
    [...titles,...Object.keys(lessons)].sort((a,b)=>b.length-a.length).join('|')+')(?![\\p{L}\\p{N}])','giu');
  function annotate(p) {
    if (p.tagName!=='P' || p.closest(excluded) || p.querySelector('br, input, select, button') || p.textContent.trim().length<55) return;
    p.classList.add('pt-prosa');
    if (p.querySelector('.ligacao-leitura, .citacao-leitura, .conceito-leitura, [data-pt-leitura]')) return;
    const seen = new Set();
    let concepts = 0, linked = Boolean(p.querySelector('a'));
    const group = p.closest('section, article, .ler, main') || p;
    const nodes = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
    const candidates = [];
    while (nodes.nextNode()) {
      if (!nodes.currentNode.parentElement.closest('a, em, i, cite, strong, b, code, mark, sup, sub, [hidden]')) candidates.push(nodes.currentNode);
    }
    for (const n of candidates) {
      const original=n.nodeValue;
      let end=0;
      const out=document.createDocumentFragment();
      for (const match of original.matchAll(quotedOrTerm)) {
        const word=match[0], key=word.toLocaleLowerCase('pt-PT');
        let element;
        if (word.startsWith('«') || titles.includes(word)) {
          element=document.createElement('em');
        } else if (lessons[key] && concepts<2 && !seen.has(key)) {
          const href=new URL(lessons[key],base);
          if (!linked && href.href!==location.href && !(href.pathname===location.pathname && !href.hash) &&
              !group.querySelector('a[data-pt-leitura="'+key+'"]')) {
            element=document.createElement('a'); element.href=href.href; linked=true;
          } else element=document.createElement('strong');
          concepts++; seen.add(key);
        } else continue;
        element.dataset.ptLeitura=lessons[key]?key:word.startsWith('«')?'citacao':'titulo';
        element.textContent=word;
        out.append(original.slice(end,match.index),element);
        end=match.index+word.length;
      }
      if (end) {out.append(original.slice(end)); n.replaceWith(out);}
    }
  }
  function visit(root) {
    if (root.nodeType!==1 || root.closest('nav, footer, [data-pt-leitura], .pt-indice-painel, [data-pesquisa-indice]')) return;
    if (root.matches(prose)) annotate(root);
    for(const p of root.querySelectorAll(prose)) annotate(p);
  }
  function start() {
    visit(document.body);
    const observer=new MutationObserver(changes=>{
      for (const change of changes) for (const node of change.addedNodes) if (node.nodeType===1) visit(node);
    });
    observer.observe(document.body,{childList:true,subtree:true});
  }
  if (document.readyState==='loading') document.addEventListener('DOMContentLoaded',start,{once:true});
  else start();
})();
