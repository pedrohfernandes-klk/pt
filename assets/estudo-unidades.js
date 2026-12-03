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
    const cards = Array.from(section.querySelectorAll('[data-cloze]'));
    const controls = quiz.querySelector('.controls');
    const start = quiz.querySelector('[data-start]');
    const step = quiz.querySelector('[data-step]');
    const prompt = quiz.querySelector('[data-prompt]');
    const reveal = quiz.querySelector('[data-reveal]');
    const ratings = quiz.querySelector('[data-rate]');
    const feedback = quiz.querySelector('[data-feedback]');
    const state = quiz.querySelector('[data-state]');
    const unit = section.id;
    let order = [], cursor = 0, misses = [];
    const track = document.createElement('div');
    track.className = 'rasto';
    track.setAttribute('aria-hidden', 'true');
    step.after(track);
    function drawTrack() {
      track.replaceChildren();
      order.forEach((cardIndex, pos) => {
        const part = document.createElement('span');
        if (pos < cursor) {
          const missed = misses.includes(cardIndex);
          part.className = missed ? 'rever' : 'sim';
          part.textContent = missed ? '↻' : '✓';
        } else {
          part.className = pos === cursor ? 'atual' : '';
          part.textContent = String(pos + 1);
        }
        track.append(part);
      });
    }
    function status() {
      const entry = readProgress()[unit];
      if (!entry || !entry.due) return;
      const date = new Date(entry.due + 'T12:00:00').toLocaleDateString('pt-PT', {day:'numeric', month:'long'});
      state.textContent = (entry.due <= dateIn(0) ? 'Já podes retomar esta unidade.' : 'Próxima revisão sugerida a ' + date + '.') +
        (entry.misses?.length ? ' Começa pelas palavras que quiseste rever.' : '');
    }
    function showCard() {
      const item = cards[order[cursor]].cloneNode(true);
      const gap = document.createElement('span');
      gap.className = 'lacuna';
      gap.setAttribute('role','img');
      gap.setAttribute('aria-label','palavra em falta');
      item.querySelector('b').replaceWith(gap);
      prompt.replaceChildren(...item.childNodes);
      drawTrack();
      step.textContent = 'Palavra ' + (cursor + 1) + ' de ' + order.length;
      feedback.textContent = '';
      ratings.hidden = true;
      reveal.hidden = false;
      reveal.focus({preventScroll:true});
    }
    start.addEventListener('click', () => {
      const entry = readProgress()[unit] || {};
      const prior = Array.isArray(entry.misses) ? entry.misses.filter(i => Number.isInteger(i) && i >= 0 && i < cards.length) : [];
      const offset = (Number(entry.rounds) || 0) % cards.length;
      const rotated = cards.map((_, i) => (i + offset) % cards.length);
      order = [...new Set([...prior, ...rotated])];
      cursor = 0; misses = [];
      quiz.querySelector('details').open = false;
      start.hidden = true; controls.hidden = false;
      showCard();
    });
    reveal.addEventListener('click', () => {
      const item = cards[order[cursor]].cloneNode(true);
      prompt.replaceChildren(...item.childNodes);
      reveal.hidden = true; ratings.hidden = false;
      ratings.querySelector('button').focus({preventScroll:true});
    });
    ratings.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (!button || ratings.hidden) return;
      if (button.hasAttribute('data-miss')) misses.push(order[cursor]);
      cursor++;
      if (cursor < order.length) { showCard(); return; }
      const previous = readProgress()[unit] || {};
      const today = dateIn(0);
      const later = !misses.length && previous.last && previous.last < today;
      const days = later ? 7 : 1;
      const repeatToday = !misses.length && previous.last === today && previous.due > today;
      const due = repeatToday ? previous.due : dateIn(days);
      const saved = saveProgress(unit, {last:today, due, misses, rounds:(Number(previous.rounds) || 0) + 1});
      feedback.textContent = misses.length ? 'Relê as palavras que assinalaste: ' + misses.map(i => cards[i].querySelector('b').textContent).join(', ') + '.' :
        'Recordaste as três palavras. Experimenta agora a proposta de escrita.';
      state.textContent = saved ? '' : (days === 1 ? 'Retoma amanhã.' : 'Retoma daqui a uma semana.');
      if (saved) status();
      controls.hidden = true; start.hidden = false; start.textContent = 'Repetir Apagão';
      start.focus({preventScroll:true});
    });
    if (typeof window.HTMLDialogElement?.prototype.showModal === 'function') {
      const project = document.createElement('button');
      project.type = 'button';
      project.textContent = 'Projetar Apagão';
      project.setAttribute('aria-haspopup', 'dialog');
      start.after(project);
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
        quiz.before(marker);
        dialog.append(close, title, quiz);
        document.body.append(dialog);
        project.hidden = true;
        close.addEventListener('click', () => dialog.close());
        dialog.addEventListener('close', () => {
          marker.replaceWith(quiz);
          project.hidden = false;
          dialog.remove();
          project.focus({preventScroll:true});
        }, {once:true});
        dialog.showModal();
        if (!start.hidden) start.click();
        else (ratings.hidden ? reveal : ratings.querySelector('button')).focus();
      });
    }
    status(); start.hidden = false;
  }
})();
