(() => {
  'use strict';
  if(window.self!==window.top || document.documentElement.hasAttribute('data-leitor-unidades'))return;
  document.documentElement.setAttribute('data-leitor-unidades','');
  const root=new URL('../',document.currentScript.src);
  if(!('HTMLDialogElement' in window))return;
  const css=document.createElement('link');css.rel='stylesheet';css.href=new URL('assets/leitura-unidade.css',root);document.head.append(css);
  function ligarIndicios() {
    const pistas = new Map([
      ['«nós» e «todas três»', ['nós', 'todas três']],
      ['«quem» e «se»', ['quem', 'se']],
      ['«verrá bailar»', ['verrá bailar']],
      ['O sal não salga', ['o sal não salga']],
      ['A terra não se deixa salgar', ['a terra se não deixa salgar']],
      ['Ou … ou …', ['Ou', 'ou']],
      ['Caeiro · reconhecer', ['olha bem', 'as mesmas flores']],
      ['Reis · aprender', ['fitemos', 'aprendamos']],
      ['Campos · dividir-se', ['coisa real por fora', 'coisa real por dentro']]
    ]);
    for (const par of document.querySelectorAll('.par-texto-quadro')) {
      const excertos = Array.from(par.querySelectorAll('.excerto-foco blockquote'));
      const linhas = Array.from(par.querySelectorAll('.indicio-foco'));
      const cabecalhos = linhas.map(linha => linha.querySelector(':scope > strong'));
      if (!excertos.length || !cabecalhos.length || cabecalhos.some(titulo => !pistas.has(titulo?.textContent))) continue;
      const instrucoes = document.createElement('p');
      instrucoes.className = 'instrucao-indicio';
      instrucoes.textContent = 'Escolhe uma linha do quadro para assinalar as palavras no texto.';
      par.before(instrucoes);
      let ativo;
      function limpar() {
        for (const marca of par.querySelectorAll('mark.palavra-assinalada')) {
          const parent = marca.parentNode;
          marca.replaceWith(document.createTextNode(marca.textContent));
          parent.normalize();
        }
        if (ativo) {
          ativo.setAttribute('aria-pressed', 'false');
          ativo.closest('.indicio-foco').classList.remove('indicio-assinalado');
        }
        ativo = null;
      }
      cabecalhos.forEach((cabecalho, indice) => {
        const botao = document.createElement('button');
        const termos = pistas.get(cabecalho.textContent);
        botao.className = 'escolher-indicio';
        botao.type = 'button';
        botao.textContent = cabecalho.textContent;
        botao.setAttribute('aria-pressed', 'false');
        cabecalho.replaceWith(botao);
        botao.addEventListener('click', () => {
          const repetir = ativo === botao;
          limpar();
          if (repetir) return;
          const excerto = excertos.length === linhas.length ? excertos[indice] : excertos[0];
          const walker = document.createTreeWalker(excerto, NodeFilter.SHOW_TEXT);
          const trechos = [];
          while (walker.nextNode()) trechos.push(walker.currentNode);
          const palavras = new RegExp('(?<![\\p{L}\\p{N}])(' + termos.join('|') + ')(?![\\p{L}\\p{N}])', 'gu');
          for (const trecho of trechos) {
            const frase = trecho.data;
            const partes = document.createDocumentFragment();
            let inicio = 0;
            for (const resultado of frase.matchAll(palavras)) {
              partes.append(frase.slice(inicio, resultado.index));
              const marca = document.createElement('mark');
              marca.className = 'palavra-assinalada';
              marca.textContent = resultado[0];
              partes.append(marca);
              inicio = resultado.index + resultado[0].length;
            }
            if (inicio) {
              partes.append(frase.slice(inicio));
              trecho.replaceWith(partes);
            }
          }
          ativo = botao;
          ativo.setAttribute('aria-pressed', 'true');
          linhas[indice].classList.add('indicio-assinalado');
        });
      });
    }
  }
  ligarIndicios();
  let database,dialog,frame,list,question,guide,openPage,source,previousFocus,serial=0;
  const el=(tag,txt)=>{const n=document.createElement(tag);if(txt)n.textContent=txt;return n;};
  function build(){
    dialog=el('dialog');dialog.className='leitor-unidade';dialog.setAttribute('aria-labelledby','titulo-leitor-unidade');
    const header=el('header'),title=el('h2','Leitura da unidade');title.id='titulo-leitor-unidade';
    const origem = location.pathname.slice(root.pathname.length);
    let regresso = 'Fechar leitura';
    if (/\/estudo\/aula\/|^projetar\//.test(origem) || new URLSearchParams(location.search).get('projetar') === '1') regresso = 'Voltar à projeção';
    else if (/^(exame\/)?aula\//.test(origem)) regresso = 'Voltar à aula';
    else if (/^m\d+\/estudo\//.test(origem)) regresso = 'Voltar ao caderno';
    else if (origem.startsWith('exame/')) regresso = 'Voltar ao exercício';
    else if (origem.includes('/licao-')) regresso = 'Voltar à lição';
    const close=el('button',regresso);close.type='button';close.onclick=()=>dialog.close();
    header.append(title,close);
    const tools=el('nav');tools.setAttribute('aria-label','Escolher leitura');const label=el('label','Obra ou passagem');list=el('select');label.append(list);
    openPage=el('a');tools.append(label,openPage);
    const escritorio = window.matchMedia('(min-width: 48rem) and (hover: hover)');
    function atualizarDestino() {
      openPage.textContent = escritorio.matches ? 'Abrir noutro separador' : 'Abrir a página da leitura';
      openPage.target = escritorio.matches ? '_blank' : '_self';
      openPage.rel = 'noopener';
    }
    atualizarDestino();
    escritorio.addEventListener('change', atualizarDestino);
    const main=el('div');main.className='leitor-colunas';frame=el('iframe');const aside=el('aside');
    const tag=el('p','Para acompanhar a leitura');tag.className='leitor-rubrica';question=el('h3');guide=el('p');aside.append(tag,question,guide);main.append(frame,aside);
    dialog.append(header,tools,main);document.body.append(dialog);
    dialog.addEventListener('close',()=>{frame.removeAttribute('src');previousFocus?.focus({preventScroll:true});});
    frame.addEventListener('load',()=>{
      if(!dialog.open)return;
      try{
        const doc=frame.contentDocument;
        if(!doc||!doc.location.href.startsWith(root.href))return;
        if(doc.location.href!=='about:blank')openPage.href=doc.location.href;
        function followPage(){
          if(!dialog.open)return;
          openPage.href=doc.location.href;
          const i=source.leituras.findIndex(row=>new URL(row[1],root).href===doc.location.href);
          if(i>=0){list.value=String(i);annotate(source.leituras[i]);}
        }
        followPage();frame.contentWindow.addEventListener('hashchange',followPage);
        doc.querySelectorAll('a[href]').forEach(a=>{
          if(a.origin!==root.origin && /^https?:/.test(a.protocol)){a.target='_blank';a.rel='noopener';}
        });
        if(doc.body.classList.contains('sala')){
          const style=doc.createElement('style');style.textContent='.barra, .salto{display:none!important}.sala main{margin:0 auto;padding:0}.sala .pagina-livro{border:0;padding:1rem 1.25rem}.sala h1{font-size:clamp(1.7rem,5vw,2.5rem)}';doc.head.append(style);
        }
      }catch{/* External source destinations retain their own presentation. */}
    });
    function annotate(row){question.textContent=row[3]||source.pergunta;guide.textContent=row[4]||source.nota;}
    function choose(){const row=source.leituras[Number(list.value)];annotate(row);openPage.href=new URL(row[1],root).href;frame.title=row[0]+' · '+row[2];frame.src=openPage.href;}
    list.addEventListener('change',choose);
    return choose;
  }
  let choose;
  document.addEventListener('click',async event=>{
    const a=event.target.closest('a[href]');
    if(!a||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    const dest=new URL(a.href);
    if(dest.origin!==root.origin||dest.pathname!==new URL('obras/ler/',root).pathname||!/^#m[1-9]-u[1-3]$/.test(dest.hash))return;
    event.preventDefault();
    const id=++serial;
    try{
      if(!database)database=fetch(new URL('obras/ler/unidades.json',root)).then(r=>{if(!r.ok)throw Error();return r.json();}).catch(error=>{database=null;throw error;});
      const units=await database;
      if(id!==serial)return;
      source=units[dest.hash.slice(1)];
      if(!source?.leituras?.length)throw Error();
      if(!dialog)choose=build();
      previousFocus=a;list.replaceChildren();
      source.leituras.forEach((row,i)=>{const o=el('option',row[0]+' · '+row[2]);o.value=i;list.append(o);});
      const query=new URLSearchParams(location.search);
      const lesson=query.get('licao')||query.get('sessao')||location.pathname.match(/licao-(m\d+-f\d+)/)?.[1]||location.hash.match(/^#(s\d{2})(?:\/|$)/)?.[1];
      const preferred=source.selecao?.[lesson];
      const match=source.leituras.findIndex(row=>row[1]===preferred);
      list.selectedIndex=match>=0?match:0;
      dialog.showModal();choose();
    }catch{location.assign(dest.href);}
  });
})();
