(() => {
  'use strict';
  const moduleId = document.body.dataset.module;
  const lesson = new URLSearchParams(location.search).get('licao');
  const storageKey = 'pt-estudo-v1-' + moduleId;
  function readProgress() {
    try { return JSON.parse(localStorage.getItem(storageKey)) || {}; }
    catch { return {}; }
  }
  function saveProgress(unit, entry) {
    try {
      const current = readProgress();
      current[unit] = entry;
      localStorage.setItem(storageKey, JSON.stringify(current));
      return true;
    } catch { return false; }
  }
  function dateIn(days) {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
  }
  for (const section of document.querySelectorAll('.unit')) {
    if (lesson) {
      const row = Array.from(section.querySelectorAll('[data-lesson]')).find(el => el.dataset.lesson === lesson);
      if (row) {
        const box = section.querySelector('.from');
        const label = document.createElement('strong');
        label.textContent = 'Para a tua lição';
        box.append(label, row.querySelector('p').cloneNode(true), row.querySelector('a').cloneNode(true));
        box.hidden = false;
      }
    }
    const quiz = section.querySelector('.quiz');
    const cards = [...section.querySelectorAll('[data-cloze]')].map(item => {
      const term = item.querySelector('b').textContent.trim();
      return {type:'write', item, term, hint:'Começa por «'+term.charAt(0)+'» e tem '+term.trim().split(/\s+/).length+
        (term.trim().includes(' ') ? ' palavras.' : ' palavra.')};
    });
    try {
      const extras=JSON.parse(quiz.querySelector('[data-apagao-extra]')?.textContent || '{}');
      extras.writeHints?.forEach((hint,i)=>{if(cards[i]) cards[i].hint=hint;});
      cards.push(...(extras.cards || []));
    } catch {}
    const controls = quiz.querySelector('.controls');
    const start = quiz.querySelector('[data-start]');
    const step = quiz.querySelector('[data-step]');
    const prompt = quiz.querySelector('[data-prompt]');
    const feedback = quiz.querySelector('[data-feedback]');
    const state = quiz.querySelector('[data-state]');
    const keyAnswers = quiz.querySelector(':scope > details:not(.escolha-jogos)');
    const games = quiz.querySelector('.escolha-jogos');
    const unit = section.id;
    const types = {write:'Escrever',choice:'Escolher',order:'Ordenar'};
    const norm = s => s.normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('pt-PT')
      .replace(/[^\p{L}\p{N}\s]/gu,' ').trim().replace(/\s+/g,' ');
    const make = (tag, text, cls) => {
      const node = document.createElement(tag);
      if (text) node.textContent = text;
      if (cls) node.className = cls;
      return node;
    };
    const button = (text, cls) => {
      const node = make('button',text,cls);
      node.type = 'button';
      return node;
    };
    const shuffled = values => {
      const list = [...values];
      for (let i=list.length-1;i>0;i--) {
        const j=Math.floor(Math.random()*(i+1));
        [list[i],list[j]]=[list[j],list[i]];
      }
      return list;
    };
    const track = make('div','','rasto');
    track.setAttribute('aria-hidden','true');
    const form = make('form','','apagao-responder');
    const field = make('div','','apagao-campo');
    const actions = make('div','','buttons apagao-acoes');
    const hint = make('p','','apagao-ajuda');
    hint.setAttribute('role','status');
    const check = button('Verificar resposta','apagao-confirmar');
    check.type = 'submit';
    const reveal = button('Ver solução');
    reveal.hidden = true;
    const next = button('Continuar','apagao-confirmar apagao-continuar');
    next.hidden = true;
    actions.append(check,reveal);
    form.append(prompt,hint,field,actions);
    prompt.id = 'pergunta-apagao-' + unit;
    feedback.id = 'resposta-apagao-' + unit;
    controls.replaceChildren(step,track,form);
    const heading=quiz.querySelector(':scope > h3');
    const intro=quiz.querySelector(':scope > p');
    const header=make('div','','apagao-cabecalho');
    heading.before(header);
    header.append(heading);
    intro.classList.add('apagao-intro');
    feedback.after(next);
    let order=[], cursor=0, review=[], attempts=0, locked=false, solved=0;
    let input=null, selected=[], layout=[];
    function drawTrack() {
      track.replaceChildren();
      order.forEach((cardIndex,pos) => {
        let marker = make('span',String(pos+1),pos===cursor?'atual':'');
        if (pos<cursor || (pos===cursor && locked)) {
          const needsReview = review.includes(cardIndex);
          marker = make('span',needsReview?'↻':'✓',needsReview?'rever':'sim');
        }
        track.append(marker);
      });
    }
    function status() {
      const entry = readProgress()[unit];
      if (!entry || !entry.due) return;
      const date = new Date(entry.due + 'T12:00:00').toLocaleDateString('pt-PT',{day:'numeric', month:'long'});
      state.textContent = (entry.due <= dateIn(0) ? 'Já podes rever esta unidade.' : 'Próxima revisão sugerida a ' + date + '.') +
        (entry.misses?.length ? ' Os desafios em que precisaste de ajuda aparecem primeiro.' : '');
    }
    function focusField() {
      (field.querySelector('input:not(:disabled),button:not(:disabled)') || check).focus({preventScroll:true});
    }
    function renderOrder() {
      field.replaceChildren();
      const available = make('div','','apagao-opcoes');
      const instruction = make('p','Toca nos passos pela ordem certa. Toca num passo da tua sequência para o retirar.');
      const result = make('ol','','apagao-ordem');
      result.setAttribute('aria-label','A tua sequência');
      layout.forEach((value,i) => {
        if (selected.includes(value)) return;
        const b = button(value);
        b.id = 'passo-apagao-'+unit+'-'+i;
        b.addEventListener('click',() => {
          selected.push(value);
          renderOrder();
          const target = field.querySelector('.apagao-opcoes button');
          (target || check).focus({preventScroll:true});
        });
        available.append(b);
      });
      for (const [i,value] of selected.entries()) {
        const li = make('li');
        const b = button(value);
        b.setAttribute('aria-label','Retirar passo '+(i+1)+': '+value);
        b.addEventListener('click',() => {
          selected = selected.filter(v=>v!==value);
          renderOrder();
          document.getElementById('passo-apagao-'+unit+'-'+layout.indexOf(value)).focus({preventScroll:true});
        });
        li.append(b); result.append(li);
      }
      field.append(instruction,available);
      if (selected.length) field.append(result);
      const reset = button('Limpar sequência');
      reset.disabled = !selected.length;
      reset.addEventListener('click',() => { selected=[];renderOrder();focusField(); });
      field.append(reset);
      check.disabled = selected.length !== layout.length;
    }
    function showCard() {
      const card = cards[order[cursor]];
      attempts=0; locked=false; selected=[]; input=null;
      field.replaceChildren();
      prompt.replaceChildren();
      check.disabled=false; reveal.hidden=true; next.hidden=true;
      form.hidden=false; actions.hidden=false; field.hidden=card.type==='write';
      form.dataset.mode=card.type; form.dataset.state='answer';
      feedback.textContent=''; hint.textContent=''; feedback.className='apagao-feedback';
      step.textContent = 'Desafio '+(cursor+1)+' de '+order.length+' · '+types[card.type];
      drawTrack();
      if (card.type === 'write') {
        const item = card.item.cloneNode(true);
        input = make('input','','apagao-lacuna');
        input.id = 'termo-apagao-'+unit;
        input.type='text'; input.required=true; input.maxLength=100;
        input.placeholder='escreve aqui'; input.autocomplete='off'; input.spellcheck=false;
        input.enterKeyHint='done';
        input.setAttribute('aria-label','Expressão em falta');
        input.setAttribute('aria-describedby',prompt.id);
        input.addEventListener('input',()=>input.removeAttribute('aria-invalid'));
        item.querySelector('b').replaceWith(input);
        prompt.replaceChildren(...item.childNodes);
      } else {
        prompt.textContent=card.prompt;
        layout=shuffled(card.items);
        if (card.type==='choice') {
          const group=make('fieldset','','apagao-opcoes');
          group.append(make('legend','Seleciona uma resposta'));
          layout.forEach(value=>{
            const radio=make('input');
            radio.type='radio';radio.name='opcao';radio.value=value;radio.required=true;
            const label=make('label');
            label.append(radio,make('span',value));
            group.append(label);
          });
          field.append(group);
        } else {
          if (layout.every((value,i)=>value===card.items[i])) layout.push(layout.shift());
          renderOrder();
        }
      }
      // Não abre o teclado do telemóvel sem o aluno pedir.
      step.tabIndex=-1;
      step.focus({preventScroll:true});
      step.scrollIntoView({block:'nearest'});
    }
    start.addEventListener('click',()=>{
      const entry=readProgress()[unit] || {};
      const prior=Array.isArray(entry.misses)?entry.misses.filter(i=>Number.isInteger(i)&&i>=0&&i<cards.length):[];
      const rotation=(Number(entry.rounds)||0)%Math.min(3,cards.length);
      const all=[rotation,3,(rotation+1)%3,4,(rotation+2)%3].filter(i=>i<cards.length);
      order=[...new Set([...prior,...all])]; cursor=0; review=[]; solved=0;
      if (keyAnswers) { keyAnswers.open=false;keyAnswers.hidden=true; }
      if (games) {games.open=false;games.hidden=true;}
      state.textContent='';
      start.hidden=true; controls.hidden=false; quiz.dataset.apagaoEstado='jogo';
      showCard();
    });
    function settle(correct) {
      if (locked) return;
      locked=true;
      const index=order[cursor],card=cards[index];
      if (correct) solved++;
      if (attempts || !correct) review.push(index);
      form.dataset.state='result';
      actions.hidden=true; hint.textContent='';
      let explanation=card.why || '';
      if (card.type==='write') {
        input.replaceWith(make('mark',card.term,'apagao-termo'));
      } else if (card.type==='choice') {
        const choices=field.querySelector('fieldset');
        choices.querySelector('legend').textContent='Resposta certa';
        for (const radio of choices.querySelectorAll('input')) {
          radio.checked=radio.value===card.items[0];
          radio.disabled=true;
          radio.closest('label').classList.toggle('apagao-opcao-certa',radio.checked);
        }
      } else {
        const solution=make('ol','','apagao-ordem apagao-ordem-certa');
        solution.setAttribute('aria-label','Ordem certa');
        for (const item of card.items) solution.append(make('li',item));
        field.replaceChildren(solution);
      }
      const lead=correct?(attempts?'Certo, depois da pista.':'Certo à primeira.'):'Solução.';
      feedback.className='apagao-feedback '+(correct?'apagao-certo':'apagao-pista');
      feedback.replaceChildren(make('strong',lead));
      if (explanation) feedback.append(document.createTextNode(' '+explanation));
      drawTrack();
      next.textContent=cursor+1===order.length?'Ver balanço':'Próximo desafio';
      next.hidden=false; next.focus({preventScroll:true}); next.scrollIntoView({block:'nearest'});
    }
    form.addEventListener('submit',event=>{
      event.preventDefault();
      if (locked) return;
      const card=cards[order[cursor]];
      const radio=field.querySelector('input:checked');
      if ((card.type==='write'&&!norm(input.value))||(card.type==='choice'&&!radio)||(card.type==='order'&&selected.length!==card.items.length)) return;
      const correct=card.type==='write'?norm(input.value)===norm(card.term)
        :card.type==='choice'?radio.value===card.items[0]
        :selected.every((v,i)=>v===card.items[i]);
      if (correct) {settle(true);return;}
      attempts++;
      hint.replaceChildren(make('strong','Pista. '),document.createTextNode(card.hint+(attempts===1?' Tenta outra vez.':' Podes tentar de novo ou consultar a solução.')));
      hint.scrollIntoView({block:'nearest'});
      reveal.hidden=attempts<2;
      if (radio) {radio.checked=false;radio.disabled=true;focusField();}
      else if (input) {input.setAttribute('aria-invalid','true');input.focus({preventScroll:true});input.select();}
      else {
        // Mantém a ordem proposta para o aluno poder corrigi-la.
        field.querySelector('.apagao-ordem button')?.focus({preventScroll:true});
      }
    });
    reveal.addEventListener('click',()=>{if(attempts>=2) settle(false);});
    next.addEventListener('click',()=>{
      if (!locked) return;
      cursor++;
      if (cursor<order.length) {showCard();return;}
      const previous=readProgress()[unit] || {}, today=dateIn(0);
      const days=!review.length && previous.last && previous.last<today?7:1;
      const due=!review.length && previous.last===today && previous.due>today?previous.due:dateIn(days);
      const saved=saveProgress(unit,{last:today,due,misses:review,rounds:(Number(previous.rounds)||0)+1});
      feedback.className='apagao-feedback apagao-certo';
      feedback.textContent=solved+' de '+order.length+' resolvidos'+(review.length?'. Os desafios em que precisaste de ajuda voltam primeiro na próxima ronda.':'. Agora tenta aplicar a matéria no exercício de escrita.');
      state.textContent=saved?'':(days===1?'Retoma amanhã.':'Retoma daqui a uma semana.');
      if (saved) status();
      controls.hidden=true;next.hidden=true;start.hidden=false;start.textContent='Repetir Apagão';quiz.dataset.apagaoEstado='fim';
      if (games) games.hidden=false;
      start.focus({preventScroll:true});
    });
    if (keyAnswers) keyAnswers.hidden=true;
    if (typeof window.HTMLDialogElement?.prototype.showModal === 'function') {
      const project = document.createElement('button');
      project.type = 'button';
      project.textContent = 'Projetar';
      project.setAttribute('aria-label', 'Projetar Apagão');
      project.setAttribute('aria-haspopup', 'dialog');
      header.append(project);
      project.addEventListener('click', () => {
        const dialog = document.createElement('dialog');
        dialog.className = 'projection';
        const title = document.createElement('h2');
        title.id = 'projecao-' + unit;
        title.textContent = section.querySelector('h2').textContent;
        dialog.setAttribute('aria-labelledby', title.id);
        const close = document.createElement('button');
        close.type = 'button';
        close.textContent = 'Sair da projeção';
        const marker = document.createComment('Apagão');
        const panel = make('div','','apagao-sala-topo');
        const salaLabel = make('span','Em projeção · Apagão','apagao-sala-label');
        const salaTheme = make('span');
        salaTheme.setAttribute('data-appearance-control','');
        const previousTheme = document.querySelector('.pt-orientacao [data-appearance-control], .top [data-appearance-control]');
        panel.append(salaLabel,salaTheme,close);
        quiz.before(marker);
        dialog.append(panel,title,quiz);
        document.body.append(dialog);
        if(previousTheme) window.EPIAppearance?.mount(salaTheme);
        project.hidden = true;
        close.addEventListener('click', () => dialog.close());
        dialog.addEventListener('close', () => {
          marker.replaceWith(quiz);
          project.hidden = false;
          if(previousTheme) window.EPIAppearance?.mount(previousTheme);
          dialog.remove();
          project.focus({preventScroll:true});
        }, {once:true});
        dialog.showModal();
        if (!start.hidden) start.click();
        else (locked ? next : step).focus({preventScroll:true});
      });
    }
    status(); start.hidden = false;
  }
})();
