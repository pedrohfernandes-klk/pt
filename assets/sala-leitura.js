(() => {
  'use strict';
  const root = new URL('../', document.currentScript.src);
  const url = path => new URL(path, root).href;
  const query = new URLSearchParams(location.search);
  const exam = document.body.dataset.ambiente === 'exame';
  const key = query.get(exam ? 'sessao' : 'licao') || (exam ? query.get('arquivo') : query.get('prova'));
  if (!key) return;
  const index = document.querySelector('#indice');
  const stage = document.querySelector('#aula');
  const status = document.querySelector('#estado');
  const el = (tag, text, cls) => {
    const n = document.createElement(tag);
    if (text) n.textContent = text;
    if (cls) n.className = cls;
    return n;
  };
  const tidy = value => String(value || '').replace(/_([^_\n]+)_/g, '$1').replace(/\{([^{}|]+)\|[^{}]+\}/g, '$1');
  const link = (label, href, cls) => {const a=el('a',label,cls);a.href=href;return a;};
  const block = value => el('p',tidy(value));
  const note = (label, body) => {const d=el('details',null,'nota');d.append(el('summary',label),body);return d;};
  const bundle = (...nodes) => {const box=el('div');box.append(...nodes.filter(Boolean));return box;};
  async function get(href,json=false) {
    const response=await fetch(href);
    if(!response.ok) throw new Error('Conteúdo indisponível.');
    return json ? response.json() : response.text();
  }
  function cardData(source) {
    const start=/\bCARTOES\s*=\s*(?=\[)/.exec(source);
    if(!start) return null;
    const pos=start.index+start[0].length;
    let depth=0, quoted=false, escaped=false;
    for(let i=pos;i<source.length;i++) {
      const c=source[i];
      if(quoted) {if(escaped) escaped=false; else if(c==='\\') escaped=true; else if(c==='"') quoted=false;}
      else if(c==='"') quoted=true;
      else if(c==='[') depth++;
      else if(c===']' && --depth===0) return JSON.parse(source.slice(pos,i+1));
    }
    return null;
  }
  const externalDeck = {
    'm3-f18':'assets/pt-lessons/m3-f18.js','m4-f28':'m4/recursos/tpc-entrada.js',
    'm9-f11':'m9/recursos/f11.js','m9-f12':'m9/recursos/f12.js','m9-f13':'m9/recursos/f13.js'
  };
  // Copy only semantic reading material. The original lesson owns its interactive controls.
  const allowed = new Set('a p div span strong b i em u sup sub h2 h3 h4 h5 ul ol li dl dt dd figure figcaption blockquote img br table thead tbody tr th td caption details summary cite small hr'.split(' '));
  function content(html, origin) {
    const parsed=new DOMParser().parseFromString(html || '', 'text/html');
    parsed.querySelectorAll('script,style,form,button,iframe,audio,video,input,select,textarea,[hidden],svg').forEach(n=>n.remove());
    function copy(n) {
      if(n.nodeType===3) return document.createTextNode(tidy(n.data));
      if(n.nodeType!==1) return document.createDocumentFragment();
      const tag=n.localName;
      const out=allowed.has(tag) ? el(tag) : document.createDocumentFragment();
      if(out.nodeType===1) {
        for(const c of ['fonte','estrofe','pr','verso']) if(n.classList.contains(c)) out.classList.add(c);
        if(tag==='a' || tag==='img') {
          const attr=tag==='a'?'href':'src',raw=n.getAttribute(attr);
          if(raw) {
            const target=new URL(raw,origin);
            if(['https:','http:'].includes(target.protocol)) out.setAttribute(attr,target.href);
          }
          if(tag==='img') {out.alt=n.getAttribute('alt')||'';out.loading='lazy';}
        }
        if(tag==='td'||tag==='th') for(const attr of ['colspan','rowspan','scope']) if(n.hasAttribute(attr))out.setAttribute(attr,n.getAttribute(attr));
        if(n.hasAttribute('data-s')) out.title=n.getAttribute('data-s');
        if(n.classList.contains('ex-antes')) out.classList.add('ex-antes');
      }
      for(const child of n.childNodes) out.append(copy(child));
      return out;
    }
    const result=el('div');
    for(const n of parsed.body.childNodes) result.append(copy(n));
    return result;
  }
  function classLinks(item) {
    const module=item.id.split('-')[0];
    const resources=[link('Abrir a lição com os exercícios',url(item.path))];
    if(item.unit) {
      const escrita=link('Discutir o excerto e escrever no caderno',url(module+'/estudo/?aula='+item.id+'#'+item.unit+'-oficina-de-leitura'));
      escrita.dataset.regressarAoPasso='';
      resources.push(link('Caderno desta unidade',url(module+'/estudo/#'+item.unit)),link('Leituras desta unidade',url('obras/ler/#'+module+'-'+item.unit)),escrita);
    }
    else {
      resources.push(link('Outras aulas de exame',url('exame/aula/')));
      if(item.oficiais)resources.push(link('Enunciado oficial (PDF)',item.oficiais[0]),link('Critérios oficiais desta fase (PDF)',item.oficiais[1]));
    }
    return resources;
  }
  async function deck() {
    const catalog=await get(url('aula/catalogo.json'),true);
    const item=catalog.find(x=>x.id===key);
    if(!item) throw new Error('A lição indicada não consta do índice.');
    const origin=url(item.path);
    let cards;
    if(externalDeck[key]) cards=cardData(await get(url(externalDeck[key])));
    else {
      const html=await get(origin);
      const source=new DOMParser().parseFromString(html,'text/html');
      const script=[...source.scripts].find(s=>/\bCARTOES\s*=\s*\[/.test(s.textContent));
      cards=script && cardData(script.textContent);
    }
    if(!Array.isArray(cards)) throw new Error('O texto desta lição não ficou disponível.');
    const moments=[];
    cards.forEach((card,i)=>{
      if(card.t!=='ler'||!card.html) return;
      const following=[];
      for(let j=i+1;j<cards.length && cards[j].t!=='ler';j++) {
        const c=cards[j];
        if(typeof c.f==='string' && c.f.trim() && !following.some(n=>n.text===c.f)) following.push({question:typeof c.p==='string'?c.p:'',text:c.f});
      }
      const matter=content(card.html,origin),comment=el('div');
      if(following.length) {
        comment.append(el('h3',tidy(following[0].question)||'Leitura comentada'),block(following[0].text));
        following.slice(1).forEach((txt,j)=>comment.append(note(tidy(txt.question)||'Outra observação · '+(j+2),block(txt.text))));
      } else {
        const inside=matter.querySelector('details');
        if(inside) {comment.append(inside);}
        else {
          const prompt=card.aula?.linha;
          if(prompt) comment.append(el('h3','Percurso da lição'),block(prompt));
        }
      }
      if(i===0 && item.nota) {comment.replaceChildren(el('h3',item.nota[0]),block(item.nota[1]));}
      moments.push({title:tidy(card.titulo||card.rot||'Leitura'),label:tidy(card.rot),matter,comment});
    });
    return {title:item.title,origin:item.tema||'Prova de Português · 639',links:classLinks(item),moments};
  }
  function passage(p) {
    const wrap=el('div');
    for(const stanza of p.stanzas||[]) {
      const para=el('p',null,'estrofe');
      stanza.forEach((line,i)=>{if(i)para.append(el('br'));para.append(document.createTextNode(tidy(line)));});
      wrap.append(para);
    }
    (p.paragraphs||[]).forEach(x=>wrap.append(block(x.text||x)));
    if(p.credit) wrap.append(el('p',tidy(p.credit),'fonte'));
    if(p.note) wrap.append(note('Nota de leitura',block(p.note)));
    return wrap;
  }
  async function session() {
    const [data,notes,annotations]=await Promise.all([get(url('assets/exame/sessoes.json'),true),get(url('exame/aula/leituras.json'),true),get(url('exame/aula/passagens.json'),true)]);
    const s=data.sessions.find(x=>x.id===key),guide=notes[key];
    if(!s||!guide) throw new Error('A sessão indicada não consta do índice.');
    const src=s.source, moments=[];
    const unitKeys=['m1-u1','m1-u2','m2-u1','m3-u1','m3-u2','m4-u1','m4-u2','m5-u1','m5-u2','m6-u1','m6-u2','m7-u1','m7-u2','m7-u2','m7-u2','m7-u3','m8-u1','m8-u2','m9-u2'];
    const passages=src.passages||[];
    const links=[link('Abrir a sessão de treino',url('exame/#'+s.id+'/ler')),link('Escolher outra aula',url('exame/aula/'))];
    if(unitKeys[s.order-1])links.push(link('Ler a obra desta sessão',url('obras/ler/#'+unitKeys[s.order-1])));
    if(src.url && src.url!=='/pt/exame/') links.push(link('Consultar a lição de origem',new URL(src.url,root)));
    if(passages.length) {
      passages.forEach((p,i)=>{
        const warm=s.warmup.find(w=>(w.recycledFrom && p.link && w.recycledFrom===p.link))||null;
        const entry=annotations[key]?.[i]||guide;
        const comment=bundle(el('h3',entry[0]),block(entry[1]));
        if(i===0&&annotations[key])comment.append(note('Relacionar as passagens',block(guide[1])));
        if(warm && i===0) comment.append(note('Um pormenor a discutir',bundle(block(warm.q),block(warm.feedback))));
        moments.push({title:tidy(p.head),label:'Texto e explicação',matter:passage(p),comment});
      });
    } else {
      const example=annotations.exemplos?.[key];
      const sample=example?bundle(...example[1].split('\n').map(block)):block(src.excerpt||s.warmup[0].q);
      const matter=bundle(el('h3',example?example[0]:src.excerpt?tidy(src.title):'Ponto de partida para a turma'),sample);
      if(!src.excerpt && src.url && src.url!=='/pt/exame/') matter.append(link('Abrir o texto ou a atividade na lição',new URL(src.url,root)));
      moments.push({title:guide[0],label:'Leitura orientada',matter,comment:bundle(el('h3','Explicação'),block(example?example[2]:guide[1]),example?note('Alargar a leitura',block(guide[1])):null)});
    }
    const criter=el('ul');s.writing.criteria.forEach(x=>criter.append(el('li',tidy(x))));
    moments.push({title:'Do texto à resposta',label:'Construção da resposta',matter:bundle(el('h3','Pedido de escrita'),block(s.writing.prompt),note('Ver uma resposta possível',block(s.correction.model))),comment:bundle(el('h3','Como desenvolver o raciocínio'),block(guide[2]),note('Rever a resposta',criter))});
    const codigoUnidade=s.id==='s19'?'m9-u1':unitKeys[s.order-1];
    const oficina=codigoUnidade && s.id!=='s13' && s.id!=='s15';
    const origem=new URLSearchParams({aulaExame:s.id,passo:String(moments.length)});
    const [modulo,unidade]=(codigoUnidade||'').split('-');
    const destino=oficina ? modulo+'/estudo/?'+origem+'#'+unidade+'-oficina-de-leitura'
      : 'exame/verbos-de-comando/?'+origem;
    const ajuda=link(oficina?'Discutir o excerto e escrever no caderno':'O que pede o verbo do enunciado?',url(destino));
    ajuda.dataset.regressarAoPasso=String(moments.length);
    moments[moments.length-1].matter.append(ajuda);
    const cases=el('div');
    for(const w of s.warmup.slice(0,3)) cases.append(note(tidy(w.q),block(w.feedback)));
    const sources=el('ul');data.sources.forEach(x=>{const li=el('li');li.append(link(x.label,x.url));sources.append(li);});
    moments.push({title:'Rever a explicação com a turma',label:'Discussão e critérios',matter:bundle(el('h3','Questões para discutir'),cases),comment:bundle(el('h3','Revisão em papel'),block(s.exit),note('Referências da preparação',sources),link('Consultar provas e critérios por fase',url('exame/provas/')))});
    return {title:s.title,origin:s.group+' · Preparação de exame',links,moments};
  }
  function treinoComTurma(dados) {
    const matter=bundle(el('h3',dados.fonte),...dados.passagem.split('\n').map(block));
    if(dados.imagem){
      const image=el('img');
      image.src=url(dados.imagem[0]);
      image.alt=dados.imagem[1];
      image.className='gravura-treino';
      matter.prepend(image);
      matter.append(link('Ampliar ou imprimir a gravura',url('obras/ler/documentos/piranesi.html')));
    }
    const comment=bundle(el('h3',dados.pergunta),block(dados.explicacao),readingTable(dados.quadro),
      note('Ler uma resposta possível',block(dados.modelo)));
    const pdf=link('Descarregar este quadro para anotar (PDF)',url('exame/aula/sinteses/'+key+'-quadro.pdf'));
    pdf.download='';
    matter.append(pdf,block('Também podes escrever a tua resposta na folha e compará-la com o exemplo depois da discussão.'),
      link('Praticar no treino correspondente',url('exame/treinos/'+dados.treino+'/')));
    return {title:dados.titulo,matter,comment,treino:true};
  }
  function comparison([question,first,revised,reason]) {
    const matter=bundle(el('h3','Primeira versão'),block(first),el('h3','Segunda versão'),block(revised));
    const comment=bundle(el('h3',question),note('Abrir o comentário',block(reason)));
    return {title:'Comparar duas respostas',matter,comment};
  }
  function readingTable(rows){
    const table=el('table',null,'quadro-exame'),head=el('thead'),body=el('tbody');
    table.append(el('caption','Quadro de leitura'),head,body);
    rows.forEach((row,i)=>{
      const tr=el('tr');
      row.forEach((text,j)=>{const cell=el(i===0||j===0?'th':'td',text);if(i===0)cell.scope='col';else if(j===0)cell.scope='row';tr.append(cell);});
      (i===0?head:body).append(tr);
    });
    return table;
  }
  function sourcePage(href,label,pageNo) {
    const target=href+'#page='+pageNo;
    const external=link(label+' · p. '+pageNo+' (PDF)',target);
    external.target='_blank';external.rel='noopener';
    const preview=el('details',null,'nota documento-prova');
    preview.append(el('summary','Mostrar esta página ao lado do comentário'));
    preview.addEventListener('toggle',()=>{
      if(!preview.open||preview.querySelector('iframe'))return;
      const frame=el('iframe');frame.title=label+' · página '+pageNo;frame.src=target;
      preview.append(frame);
    });
    return bundle(external,preview);
  }
  async function archiveLesson(){
    const archive=await get(url('exame/aula/arquivo.json'),true);
    const item=archive.aulas[key];
    if(!item) throw new Error('Grupo desconhecido.');
    const phase=key.split('-').slice(0,2).join('-'),docs=archive.provas[phase];
    const origin='Prova 639 · '+docs.ano+' · '+docs.fase+'.ª fase · Grupo '+item.group;
    const pages=sourcePage(docs.enunciado,'Abrir o enunciado',item.page);
    const entry=bundle(el('h3',item.group==='III'?'Proposta de escrita':'Item '+item.item+' · versão 1'),block(item.focus));
    if(item.trecho) {
      const excerpt=el('blockquote',item.trecho);
      entry.append(excerpt);
    }
    if(item.obra)entry.append(link(item.rotuloObra||'Ler a passagem na edição do site',url(item.obra)));
    const passagePage=item.group==='I'?2:item.group==='II'?6:item.page;
    if(passagePage!==item.page){
      const readText=link('Ler o texto de partida · p. '+passagePage+' (PDF)',docs.enunciado+'#page='+passagePage);readText.target='_blank';readText.rel='noopener';entry.append(readText);
    }
    entry.append(pages);
    const moments=[{title:item.title,matter:entry,comment:bundle(el('h3',item.q),block(item.guide),readingTable(item.quadro))}];
    moments.push(comparison([item.q,item.first,item.revised,item.why]));
    const feedback=bundle(el('h3','Confrontar com os critérios'),note('Abrir a orientação de correção',block(item.check)));
    feedback.append(link('Critérios de classificação · p. '+item.criteriaPage+' (PDF)',docs.criterios+'#page='+item.criteriaPage));
    if(docs.edicao)feedback.append(note('Edição dos documentos',bundle(block(docs.edicao),link('Consultar o arquivo do EduQA',archive.fonte))));
    const writing=bundle(el('h3',item.group==='II'?'Justificar a escolha em voz alta':'Rever a escrita no papel'),block(item.group==='III'?'Relê um parágrafo. Sublinha a ideia que defendes, assinala o exemplo e explica como ele sustenta essa ideia.':item.group==='II'?'Escolhe a opção no enunciado da versão 1. Antes de abrires a chave, explica ao colega que indício te permitiu decidir.':'Sublinha na tua resposta as expressões que se apoiam em pormenores das passagens. Liga cada uma à parte do pedido a que responde.'));
    moments.push({title:'O que conta na correção',matter:writing,comment:feedback});
    if(item.composicao){
      const full=bundle(...item.composicao.map(block));
      moments.push({title:'Uma composição por inteiro',matter:bundle(el('h3','Resposta possível · '+item.palavras+' palavras'),full),comment:bundle(el('h3','Como progride o texto?'),...item.anotacoes.map(([heading,body])=>note(heading,block(body))))});
    }
    return {title:item.title,origin,links:[link('Outros grupos desta fase',url('exame/provas/#prova-'+phase)),link('Todas as aulas de exame',url('exame/aula/')),link('Arquivo de provas do EduQA',archive.fonte)],moments};
  }
  async function prepare() {
    if(exam && query.has('arquivo'))return archiveLesson();
    const lesson=await (exam?session():deck());
    if (exam || query.has('prova')) {
      const pairs=await get(url('exame/aula/comparar.json'),true);
      if (pairs[key]) lesson.moments.push(comparison(pairs[key]));
    }
    if (!exam && query.has('licao')) {
      const notes=await get(url('aula/notas-docentes.json'),true);
      const entry=notes[key];
      if(entry) {
        const [step,question,reading,writing]=entry;
        const moment=lesson.moments[step-1];
        if(moment){
          const previous=moment.comment;
          moment.comment=bundle(el('h3',question),block(reading),note('Ver uma resposta escrita',block(writing)));
          if(previous.textContent.trim()) moment.comment.append(note('Outras pistas desta lição',previous));
          moment.teacher=true;
        }
      }
    }
    if(exam && query.has('sessao')) {
      const quadros=await get(url('exame/aula/quadros-treinos.json'),true);
      if(quadros[key])lesson.moments.push(treinoComTurma(quadros[key]));
    }
    return lesson;
  }
  function classQR(target) {
    const qr=window.qrcodegen.QrCode.encodeText(target,window.qrcodegen.QrCode.Ecc.MEDIUM);
    const ns='http://www.w3.org/2000/svg',size=qr.size+8;
    const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 '+size+' '+size);svg.setAttribute('role','img');svg.setAttribute('aria-label','Código QR para abrir esta passagem');
    const paper=document.createElementNS(ns,'rect');paper.setAttribute('width',size);paper.setAttribute('height',size);paper.setAttribute('fill','white');svg.append(paper);
    const modules=[];for(let row=0;row<qr.size;row++)for(let col=0;col<qr.size;col++)if(qr.getModule(col,row))modules.push('M'+(col+4)+','+(row+4)+'h1v1h-1z');
    const path=document.createElementNS(ns,'path');path.setAttribute('d',modules.join(''));path.setAttribute('fill','black');svg.append(path);return svg;
  }
  function display({title,origin,links,moments}) {
    if(!moments.length) throw new Error('Esta aula ainda não tem passagens.');
    document.title=title+' · Aula · Português';
    const sheet=el('article',null,'folha');
    const posTreino=moments.findIndex(m=>m.treino);
    const pdf=link('Síntese para anotar (PDF)',url((exam?'exame/aula/sinteses/':'aula/sinteses/')+key.replace(/\//g,'-')+'.pdf'));
    pdf.download='';
    const learner=link('Ligação para este momento',location.href);
    const handout=el('nav',null,'recursos');handout.setAttribute('aria-label','Reencontrar a aula');handout.append(learner,pdf);
    const qrbox=el('div',null,'qr-turma'),qrpane=note('Mostrar QR à turma',qrbox);
    function showQR(){if(qrpane.open && window.qrcodegen)qrbox.replaceChildren(classQR(learner.href));}
    if(window.qrcodegen){handout.append(qrpane);qrpane.addEventListener('toggle',showQR);}
    sheet.append(el('p',origin,'rubrica'),el('h1',title));
    const controls=el('nav',null,'comandos');controls.setAttribute('aria-label','Conduzir a aula');
    const select=el('select');select.setAttribute('aria-label','Passagem ou momento da aula');
    const prev=el('button','Anterior'),next=el('button','Seguinte'),read=el('button','Leitura contínua'),full=el('button','Ecrã inteiro');
    controls.append(prev,select,next,read);if(document.fullscreenEnabled)controls.append(full);
    sheet.append(controls,handout);const panes=[];
    moments.forEach((m,i)=>{
      const opt=el('option',(i+1)+' · '+m.title);opt.value=i;select.append(opt);
      const panel=el('section',null,'momento');panel.id='passo-'+(i+1);
      if(m.treino) handout.append(link('Ver o quadro do treino','#treino'));
      if(m.teacher) handout.append(link('Ir à passagem comentada','#'+panel.id));
      if(m.title==='Comparar duas respostas') handout.append(link(m.title,'#'+panel.id));
      const heading=el('h2',m.title);heading.tabIndex=-1;
      const pair=el('div',null,'painel-duplo');m.matter.classList.add('materia');pair.append(m.matter);
      if(m.comment.textContent.trim()) {m.comment.classList.add('comentada');pair.append(m.comment);}else pair.style.gridTemplateColumns='minmax(0,76ch)';
      panel.append(heading,pair);sheet.append(panel);panes.push(panel);
    });
    const footer=el('nav',null,'recursos');footer.setAttribute('aria-label','Continuar o estudo');footer.append(...links);
    sheet.append(footer);stage.append(sheet);index.hidden=true;stage.hidden=false;status.textContent='';
    let pos=0,continuous=query.get('leitura')==='1';
    function sync(focus=false){
      const hash=/^#passo-(\d+)$/.exec(location.hash);pos=location.hash==='#treino' && posTreino>=0 ? posTreino : Math.max(0,Math.min(panes.length-1,hash?Number(hash[1])-1:0));
      panes.forEach((p,i)=>{p.hidden=!continuous&&i!==pos;});
      sheet.classList.toggle('continuo',continuous);read.setAttribute('aria-pressed',String(continuous));
      const revisit=new URL(location.href);revisit.searchParams.set('leitura','1');revisit.hash='passo-'+(pos+1);learner.href=revisit.href;showQR();
      sheet.querySelectorAll('[data-regressar-ao-passo]').forEach(a=>{
        const target=new URL(a.href);
        target.searchParams.set('passo',a.dataset.regressarAoPasso||String(pos+1));
        if(continuous)target.searchParams.set('leitura','1');else target.searchParams.delete('leitura');
        a.href=target.href;
      });
      select.value=pos;prev.disabled=pos===0;next.disabled=pos===panes.length-1;
      if(focus){panes[pos].querySelector('h2').focus({preventScroll:!continuous});if(!continuous)controls.scrollIntoView({block:'nearest'});}
    }
    function go(n){if(n<0||n>=panes.length)return;history.pushState(null,'','#passo-'+(n+1));sync(true);}
    prev.onclick=()=>go(pos-1);next.onclick=()=>go(pos+1);select.onchange=()=>go(Number(select.value));
    read.onclick=()=>{continuous=!continuous;const u=new URL(location.href);if(continuous)u.searchParams.set('leitura','1');else u.searchParams.delete('leitura');history.replaceState(null,'',u);sync();};
    full.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{status.textContent='O navegador não conseguiu abrir o ecrã inteiro.';}};
    document.addEventListener('fullscreenchange',()=>full.textContent=document.fullscreenElement?'Sair do ecrã inteiro':'Ecrã inteiro');
    window.addEventListener('hashchange',()=>sync(true));document.addEventListener('keydown',e=>{if(continuous||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.target.closest('input,select,textarea,button,summary,a'))return;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();go(pos+(e.key==='ArrowRight'?1:-1));}});
    sync();if(continuous&&location.hash)panes[pos].scrollIntoView();
  }
  status.textContent='A abrir o texto da aula…';
  prepare().then(display).catch(()=>{status.textContent='Não foi possível abrir esta aula. Escolhe uma entrada do índice ou volta a carregar a página.';});
})();
