(() => {
  'use strict';
  const bank = window.PTForca;
  const get = id => document.getElementById(id);
  const alphabet = Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ');
  const fold = word => word.toLocaleUpperCase('pt-PT').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const requested = new URLSearchParams(location.search).get('leitura');
  const linked = bank.some(c=>c.unit===requested);
  const options = [['todos','Todos os módulos']];
  for (let n=1;n<=9;n++) options.push(['m'+n,'Módulo '+n]);
  if (linked) options.unshift([requested,'Esta leitura']);
  for (const [value,name] of options) get('banco').add(new Option(name,value));
  get('banco').value = linked ? requested : 'todos';
  let card, guessed, end, used, deck, key;
  function save() {
    try { localStorage.setItem(key,JSON.stringify({id:card.id,guessed,used})); } catch {}
  }
  function loadBank() {
    const filter=get('banco').value;
    key='pt-forca-v1-'+filter;
    deck=bank.filter(c=>filter==='todos'||c.unit===filter||c.unit.startsWith(filter+'/'));
    let prior;
    try { prior=JSON.parse(localStorage.getItem(key)); } catch {}
    used=Array.isArray(prior?.used)?prior.used.filter(id=>deck.some(c=>c.id===id)):[];
    const current=deck.find(c=>c.id===prior?.id);
    if(current && Array.isArray(prior.guessed)){
      card=current;
      guessed=[...new Set(prior.guessed.filter(x=>alphabet.includes(x)))];
      prepare();
    } else choose();
  }
  function choose() {
    let choices=deck.filter(c=>!used.includes(c.id));
    if(!choices.length){used=[];choices=deck.filter(c=>c.id!==card?.id);if(!choices.length)choices=deck;}
    card=choices[Math.floor(Math.random()*choices.length)];
    used.push(card.id);guessed=[];prepare();save();
  }
  function prepare(){
    const titles = {
      'Pausa':'O que acontece quando Manuel deixa de falar?',
      'objeção':'Quem levantaria a mão para discordar?',
      'exclamação':'Como se ouvem estes dezoito anos?',
      'tigela':'Que objeto guardarias depois de partido?',
      'digressão':'Quando se afasta o viajante do caminho?'
    };
    get('obra').textContent=titles[card.word] || card.title;
    get('modulo').textContent='Módulo '+card.unit[1]+' · '+card.topic;
    const [before,after]=card.clue;
    const blank=document.createElement('b');
    blank.setAttribute('aria-label','palavra em falta');blank.textContent='_____';
    get('pista').replaceChildren(before,blank,after);
    get('excerto').textContent=card.passage;
    get('ajuda').open=false;
    const url='../../'+card.unit.replace('#','/#');
    get('origem').href=url;get('reler').href=url;
    get('teclas').replaceChildren();
    for(const letter of alphabet){
      const button=document.createElement('button');button.type='button';button.textContent=letter;
      button.dataset.key=letter;get('teclas').append(button);
    }
    get('estado').textContent='Escolhe uma letra.';draw();
  }
  function draw(latest){
    const word=fold(card.word);
    const errors=guessed.filter(l=>!word.includes(l)).length;
    const won=Array.from(word).every(l=>!alphabet.includes(l)||guessed.includes(l));
    end=won||errors>=6;
    get('falhas').textContent=errors+' / 6 falhas';
    document.querySelector('.desenho').setAttribute('aria-label','Desenho da forca, '+errors+' falhas em seis possíveis.');
    document.querySelectorAll('.parte').forEach((part,i)=>part.hidden=i>=errors);
    const tiles=get('palavra');tiles.replaceChildren();tiles.setAttribute('aria-hidden','true');
    const vocal=[];
    for(const part of card.word.toLocaleUpperCase('pt-PT').split(' ')){
      const group=document.createElement('span');group.className='grupo';
      for(const printed of part){
        const l=fold(printed),show=guessed.includes(l)||!alphabet.includes(l);
        const tile=document.createElement('span');tile.className='letra';tile.textContent=show||end?printed:' ';
        if(l===latest)tile.classList.add('nova');
        if(end&&!show)tile.classList.add('perdida');
        vocal.push(show||end?printed:'espaço');group.append(tile);
      }
      tiles.append(group);vocal.push(' / ');
    }
    get('leitura-letras').textContent='Letras da palavra. '+vocal.join(' ');
    for(const button of get('teclas').children){
      const l=button.dataset.key,chosen=guessed.includes(l);
      button.disabled=end||chosen;
      const hit=word.includes(l);
      button.className=chosen?(hit?'certa':'errada'):'';
      button.setAttribute('aria-label',l+(chosen?(hit?', presente':', ausente'):''));
    }
    get('final').hidden=!end;
    if(end){
      get('solucao').textContent=card.word;
      get('retoma').textContent=card.task;
      get('estado').textContent=(won?'Palavra descoberta':'A palavra era')+' · '+card.word+'.';
      if(latest)get('seguinte').focus({preventScroll:true});
    } else if(latest){
      const count=Array.from(word).filter(l=>l===latest).length;
      get('estado').textContent=latest+(count?' aparece '+count+(count===1?' vez.':' vezes.'):' não aparece. Restam '+(6-errors)+(errors===5?' falha.':' falhas.'));
    }
  }
  function play(l){
    if(end||guessed.includes(l)||!alphabet.includes(l))return;
    guessed.push(l);draw(l);save();
  }
  get('teclas').addEventListener('click',e=>{const b=e.target.closest('button');if(b)play(b.dataset.key);});
  document.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||e.repeat||e.target.closest('select,input,textarea')||e.key.length!==1)return;
    const l=fold(e.key);if(alphabet.includes(l)){e.preventDefault();play(l);}
  });
  get('seguinte').addEventListener('click',()=>{choose();get('teclas').querySelector('button').focus({preventScroll:true});});
  get('banco').addEventListener('change',loadBank);
  loadBank();
})();
