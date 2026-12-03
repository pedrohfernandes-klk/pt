(() => {
  'use strict';
  const cards = JSON.parse(document.querySelector('#banco').textContent);
  const el = id => document.getElementById(id);
  const normal = value => value.toLocaleUpperCase('pt-PT').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const labels = {certo:'no lugar', troca:'noutro lugar', fora:'ausente ou já usada'};
  const signs = {certo:'✓', troca:'↔', fora:'×'};
  const idOf = row => row[0] + '#u' + row[1];
  const query = new URLSearchParams(location.search);
  const now = new Date();
  const day = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000;
  const requested = cards.find(row => idOf(row) === query.get('leitura'));
  const daily = !requested;
  const card = requested || cards[day % cards.length];
  const target = normal(card[2]);
  const key = 'pt-cinco-v1-' + (daily ? day : idOf(card));
  let guesses = [];
  try {
    const saved = JSON.parse(localStorage.getItem(key) || '[]');
    if (Array.isArray(saved)) guesses = saved.filter(word => typeof word === 'string' && /^[A-Z]{5}$/.test(word)).slice(0,6);
  } catch {}
  function score(word) {
    const result = Array(5).fill('fora');
    const spare = {};
    for (let i=0; i<5; i++) {
      if (word[i] === target[i]) result[i] = 'certo';
      else spare[target[i]] = (spare[target[i]] || 0) + 1;
    }
    for (let i=0; i<5; i++) {
      if (result[i] === 'fora' && spare[word[i]] > 0) {
        result[i] = 'troca';
        spare[word[i]]--;
      }
    }
    return result;
  }
  function draw(animate = false) {
    const grid = el('grelha');
    grid.replaceChildren();
    for (let n=0; n<6; n++) {
      const row = document.createElement('div');
      row.className = 'linha';
      row.setAttribute('role','listitem');
      const word = guesses[n];
      const result = word ? score(word) : [];
      row.setAttribute('aria-label', word ? 'Tentativa '+(n+1)+'. '+[...word].map((c,i)=>c+', '+labels[result[i]]).join('. ') : 'Tentativa '+(n+1)+' em branco');
      if (animate && n===guesses.length-1) row.classList.add('revelada');
      if (!word && n===guesses.length && !guesses.includes(target)) row.classList.add('atual');
      for (let i=0; i<5; i++) {
        const tile = document.createElement('span');
        tile.setAttribute('aria-hidden','true');
        if (word) {
          tile.className = result[i];
          tile.textContent = word[i];
          tile.dataset.sinal = signs[result[i]];
          tile.style.setProperty('--pos',i);
        }
        row.append(tile);
      }
      grid.append(row);
    }
    const won = guesses.includes(target);
    const ended = won || guesses.length === 6;
    document.querySelector('form').hidden = ended;
    el('desfecho').hidden = !ended;
    el('turno').textContent = ended ? 'Ronda concluída' : 'Tentativa '+(guesses.length+1)+' de 6';
    if (ended) {
      el('solucao').textContent = card[2];
      el('pergunta').textContent = card[4];
      el('voltar').href = '../../'+card[0]+'/#u'+card[1];
      el('aviso').textContent = (won ? 'Descobriste a palavra' : 'A palavra era')+' «'+card[2].toLocaleLowerCase('pt-PT')+'».';
      if (animate) el('voltar').focus({preventScroll:true});
    }
  }
  el('modo').textContent = daily ? 'Desafio do dia · '+ now.toLocaleDateString('pt-PT',{day:'numeric',month:'long'}) : 'Treino individual · Módulo '+card[0][1];
  el('diario').hidden = daily;
  el('pista').textContent = card[3];
  el('outra').addEventListener('click', () => {
    const next = cards.filter(item => item!==card);
    const picked = next[Math.floor(Math.random()*next.length)];
    location.assign('?leitura='+encodeURIComponent(idOf(picked)));
  });
  document.querySelector('form').addEventListener('submit', event => {
    event.preventDefault();
    const word = normal(el('palpite').value.trim());
    if (!/^[A-Z]{5}$/.test(word)) { el('aviso').textContent='Escreve cinco letras, sem espaços.'; el('palpite').focus(); return; }
    if (guesses.includes(word)) { el('aviso').textContent='Já experimentaste essas cinco letras. Usa as marcas da grelha para mudar a tentativa.'; el('palpite').select(); return; }
    if (guesses.length >= 6 || guesses.includes(target)) return;
    guesses.push(word);
    try { localStorage.setItem(key,JSON.stringify(guesses)); } catch {}
    el('aviso').textContent = [...word].map((c,i)=>c+' · '+labels[score(word)[i]]).join(' / ');
    el('palpite').value='';
    draw(true);
    if (!document.querySelector('form').hidden) el('palpite').focus();
  });
  draw();
})();
