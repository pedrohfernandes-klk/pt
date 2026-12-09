(() => {
  'use strict';
  const base = new URL('../',document.currentScript.src);
  const lessons = {
    'martim codax':'obras/ler/medieval/codax-ondas-vigo.html', 'fernão lopes':'obras/ler/cronica/primeira-parte.html',
    'luís de camões':'m3/', 'almeida garrett':'obras/ler/garrett/garrett-frei-luis-sousa.html',
    'fernando pessoa':'obras/ler/pessoa/', 'camilo castelo branco':'m5/estudo/#u1-ler',
    'eça de queirós':'obras/ler/maias/', 'cesário verde':'obras/ler/cesario/',
    'josé saramago':'m9/estudo/#u1-ler', 'padre antónio vieira':'m4/estudo/#u1-ler',
    'ricardo reis':'m7/licao-m7-f05/', 'alberto caeiro':'m7/licao-m7-f04/',
    'álvaro de campos':'m7/licao-m7-f36/', 'gil vicente':'m2/estudo/#u1-ler',
    'antero de quental':'m6/estudo/#u1-ler', 'maria judite de carvalho':'m8/estudo/#u2-ler',
    'ana luísa amaral':'m8/licao-m8-f14/', 'cantiga de amigo':'glossario/#cantiga-de-amigo', 'paralelismo':'glossario/#paralelismo', 'refrão':'glossario/#refrao',
    'leixa-pren':'glossario/#leixa-pren', 'personagem coletiva':'glossario/#personagem-coletiva',
    'aparte':'glossario/#aparte', 'ironia dramática':'glossario/#ironia-dramatica',
    'conceito predicável':'glossario/#conceito-predicavel', 'alegoria':'glossario/#alegoria',
    'didascália':'glossario/#didascalia', 'analepse':'glossario/#analepse',
    'apóstrofe':'glossario/#apostrofe', 'heterónimos':'glossario/#heteronimo',
    'fingimento poético':'glossario/#fingimento-poetico', 'ritmo narrativo':'glossario/#ritmo-narrativo'
  };
  const titles = ['Frei Luís de Sousa','Os Lusíadas','Os Maias','Amor de Perdição',
    'Memorial do Convento','Farsa de Inês Pereira','Sermão de Santo António aos Peixes',
    'O Sentimento dum Ocidental','O Guardador de Rebanhos','Tabacaria'];
  const nomesDoAtlas=new Set(['martim codax','fernão lopes','luís de camões','almeida garrett','fernando pessoa','camilo castelo branco','eça de queirós','cesário verde','josé saramago','padre antónio vieira','gil vicente','antero de quental','maria judite de carvalho','ana luísa amaral']);
  const quotedOrTerm = new RegExp('«[^«»\\n]{1,140}»|(?<![\\p{L}\\p{N}])(?:'+
    [...titles,...Object.keys(lessons)].sort((a,b)=>b.length-a.length).join('|')+')(?![\\p{L}\\p{N}])','giu');
  // A unidade de leitura é o parágrafo, incluindo as páginas sem classes editoriais.
  const blocks = 'p, dd, li, div.model, div.feedback, div.exp, div.regra, div.callout, div.prosa';
  const skip = [
    'nav, footer, form, button, label, summary, table thead, .pt-voz, .pt-ouvir, .pt-consulta-textual, [contenteditable]:not([contenteditable="false"])',
    'pre, code, figure, figcaption, blockquote, cite, .texto-obra, .versos-fonte, .pass-prosa, .pass-verso',
    '.v, .vl, .ln, .dupla-v, .verso-q, .frase-toda, .prova-l, .resp-proj, .fonte-x, .rodape, .c-veredito, .gl, .cita',
    '.poema, .estrofe, .verso, .pr, .excerto, .fonte, .dramatico, .edicao-exterior',
    '.quiz, .opcoes, .cc-ops, .answers, .esquema-aula, .esquema-leitura, .links-obra',
    '[role="dialog"]:not(.leitor-unidade), dialog:not(.leitor-unidade), [aria-live], [role="status"], [role="alert"]',
    '.pt-indice-painel, [data-pesquisa-indice], .respostas-opcoes, .pass-credito, .info-i, .etiqueta, .meta, .rubrica, .kicker',
    '.cartao-leitura-tipo, .c-menu-extra, .origem-aula, .grupo-etq, .from, .state, .num, .pag-rotulo',
    '.c-num, .p-etiqueta, .task-kicker, .map-kicker, [data-pt-leitura]'
  ].join(',');
  const interactive = 'input,select,textarea,button,output,[role="button"],[role="option"],[role="textbox"]';
  const inlineOnly = 'p,li,ol,ul,div,section,figure,table,dl,details,nav,h1,h2,h3,h4';
  // Nas grelhas, comentários de figuras e painéis, só o texto discursivo recebe
  // alinhamento de leitura. As células com datas, nomes e referências continuam livres.
  const supplemental = [
    'td', 'figcaption p', 'dialog p', '[role="dialog"] p', 'details.info-i .info-i-texto > p',
    '.quiz > p', '.enunciado', '.q .exp', '.feedback', '.c-expl .fe', '.pass-cena .par',
    '.texto-obra section p', '.texto-obra.dramatico > p', '.oficina-textual .figura-logica li p', '.ampliar-leitura-legenda'
  ].join(',');
  const fixedLines = '.estrofe,.verso,.versos-camoes,.bloco-versos,.pass-verso,.excerto-verso,.excerto-teatro,.dida,.didascalia,.indicacao-cenica,.rubrica-cenica,.texto-obra [id^="poema-"]';
  const interfaceText = 'nav,button,summary,h1,h2,h3,h4,h5,h6,footer,[role="status"],[role="alert"],.pt-indice-painel,.etiqueta,.kicker,.leitor-rubrica,.fonte,.pass-credito,.credito,.rubrica,.relacao-logica,.cartao-leitura-tipo,.codigo-oficina';
  function isSentence(el) {
    const text = el.textContent.trim();
    return text.split(/\s+/).length >= 7 && /[.!?…]/u.test(text) &&
      ![...el.children].some(child => child.matches('a,small,code') && child.textContent.trim() === text);
  }
  function typeset(el) {
    if (el.closest(fixedLines + ',' + interfaceText + ',.pt-voz,.pt-ouvir,.pt-consulta-textual') || el.querySelector('br,' + interactive + ',' + inlineOnly)) return;
    if (el.matches('.texto-obra.dramatico > p')) {
      // Na transcrição de Garrett o orador, a rubrica e a fala partilham um parágrafo.
      // Uma indicação cénica autónoma nunca contém a réplica a seguir ao nome.
      if (/^(?:Magdalena|Magdadena|Manuel|Telmo|Jorge|Maria|Romeiro|Miranda|Côro|Prior)(?:,[^.?!]*)?\.\s+\S/u.test(el.textContent.trim()))
        el.classList.add('pt-fala-em-prosa');
      return;
    }
    if (el.matches('.pass-cena .par') && /^\s*(?:\[\d+\]\s*)?\([^)]*\)\s*$/u.test(el.textContent)) {
      el.classList.add('pt-rubrica-cenica');
      return;
    }
    if (isSentence(el)) el.classList.add('pt-texto-corrido');
  }
  function eligible(el) {
    if (el.closest(skip) || el.querySelector(interactive) || el.querySelector('br')) return false;
    if (el.matches('li,dd,div') && el.querySelector(inlineOnly)) return false;
    // Um item inteiramente clicável, uma assinatura ou uma legenda funciona como rótulo.
    const words=el.textContent.trim();
    if (!words || (el.children.length===1 && el.firstElementChild.matches('a,button,small') &&
        el.firstElementChild.textContent.trim()===words)) return false;
    if (el.closest(fixedLines + ',' + interfaceText)) return false;
    if (el.matches('li,dd') || el.closest('header, .figura-logica')) return isSentence(el);
    return !el.matches('p') || words.includes(' ') && (isSentence(el) || /[.!?…]$/u.test(words));
  }

  function annotate(p) {
    if (!eligible(p)) return;
    p.classList.add('pt-prosa');
    const details=p.parentElement?.closest('details');
    if (details && details.querySelector(':scope > summary') &&
        !details.closest('nav, .quiz, .casca-menu, .info-i') &&
        !details.querySelector(':scope > summary :is(h2,h3), :scope > section.unit')) {
      details.classList.add('pt-nota-editorial');
    }
    const seen=new Set([...p.querySelectorAll('a[data-pt-leitura],strong[data-pt-leitura]')].map(e=>e.dataset.ptLeitura));
    let concepts=seen.size, linked=Boolean(p.querySelector('a'));
    const group=p.closest('section, article, .ler, main') || p;
    const nodes=document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
    const candidates=[];
    while (nodes.nextNode()) {
      if (!nodes.currentNode.parentElement.closest('a,em,i,cite,strong,b,code,mark,sup,sub,[data-pt-leitura],.sr-only,.so-leitor,.vh'))
        candidates.push(nodes.currentNode);
    }
    for (const n of candidates) {
      const original=n.nodeValue;
      let end=0;
      const out=document.createDocumentFragment();
      for (const match of original.matchAll(quotedOrTerm)) {
        const word=match[0], key=word.toLocaleLowerCase('pt-PT');
        if(nomesDoAtlas.has(key))continue;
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
    if (!root.isConnected) return;
    if (root.matches(supplemental)) typeset(root);
    for (const paragraph of root.querySelectorAll(supplemental)) typeset(paragraph);
    if (root.closest(skip)) return;
    if (root.matches(blocks)) annotate(root);
    for(const p of root.querySelectorAll(blocks)) annotate(p);
  }

  function compose() {
    const local=location.pathname.slice(base.pathname.length);
    const mod=/^(?:tarefas\/)?m([1-9])(?:\/|-u)/.exec(local) ||
      /(?:^|\/)m([1-9])\/estudo\//.exec(document.querySelector('.sala .barra a[href*="/estudo/"]')?.href || '');
    const year=/^([123])\//.exec(local);
    if(mod || year) document.body.dataset.ptAno=String(mod?10+Math.floor((Number(mod[1])-1)/3):9+Number(year[1]));

    // O sumário da página inicial também dá entrada direta na leitura de cada unidade.
    for(const entry of document.querySelectorAll('.anos-g li[data-m]')) {
      const book=entry.querySelector('.abrir-caderno');
      if(!book) continue;
      for(const heading of entry.querySelectorAll('.licoes-modulo > p')) {
        const match=/^Unidade\s+(\d+)\b/.exec(heading.textContent.trim());
        if(!match || heading.querySelector('a')) continue;
        const link=document.createElement('a');
        link.href=new URL('#u'+match[1]+'-ler',book.href).href;
        link.textContent=heading.textContent;
        heading.replaceChildren(link);
      }
    }
    for(const section of document.querySelectorAll('.unidade-pedagogica[data-unidade]')) {
      const study=section.querySelector('.estudo-unidade a');
      if(!study || !/^\d+$/.test(section.dataset.unidade)) continue;
      const write=document.createElement('a');
      write.href=new URL('#u'+section.dataset.unidade+'-escrita',study.href).href;
      write.textContent='Experimentar a escrita';
      study.parentElement.append(write);
    }
    for(const panel of document.querySelectorAll('.vista-aula[id$="-leitura"][data-unidade]')) {
      const next=document.createElement('a');
      next.className='pt-aula-escrita'; next.href='../#'+panel.dataset.unidade+'-escrita';
      next.textContent='Experimentar a escrita';
      panel.append(next);
    }

    for(const lead of document.querySelectorAll('.vista-aula > .comentario-aula')) {
      const panel=lead.parentElement;
      const notes=[...panel.children].filter(el=>el.tagName==='DETAILS');
      if(!notes.length || panel.querySelector('.pt-oficinas-aula')) continue;
      const group=document.createElement('div');
      group.className='pt-oficinas-aula';
      notes[0].before(group);
      group.append(...notes);
    }
  }

  function start() {
    if(document.querySelector('.texto-obra') && location.pathname.startsWith(new URL('obras/ler/',base).pathname)){
      const folha=document.createElement('link');folha.rel='stylesheet';folha.href=new URL('assets/consulta-textual.css',base);document.head.append(folha);
      for(const nome of ['consulta-textual','projetar-obra']){
        const modulo=document.createElement('script');modulo.async=false;modulo.src=new URL('assets/'+nome+'.js',base);document.head.append(modulo);
      }
    }
    compose();
    visit(document.body);
    const options={childList:true, characterData:true, subtree:true};
    const observer=new MutationObserver(changes=>{
      const roots=new Set();
      for(const change of changes) {
        const parent=change.target.nodeType===1?change.target:change.target.parentElement;
        const paragraph=parent?.closest(blocks);
        if(paragraph) roots.add(paragraph);
        for(const node of change.addedNodes) if(node.nodeType===1) roots.add(node);
      }
      observer.disconnect();
      try {
        for(const root of roots) if (!root.parentElement?.closest('[data-pt-leitura]')) visit(root);
      } finally {observer.observe(document.body,options);}
    });
    observer.observe(document.body,options);
  }
  if (document.readyState==='loading') document.addEventListener('DOMContentLoaded',start,{once:true});
  else start();
})();
