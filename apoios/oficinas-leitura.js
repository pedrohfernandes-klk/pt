// Atividades comuns às oficinas de leitura, executadas depois do conteúdo.
(function () {
  'use strict';

  function loadActivity(slot, url, title) {
    if (slot.firstElementChild) return;
    const frame = document.createElement('iframe');
    frame.title = title;
    frame.src = url;
    slot.appendChild(frame);
  }

  const launcher = document.getElementById('pt-lancar-game');
  const game = document.getElementById('pt-game');
  launcher.addEventListener('click', () => {
    const opening = game.hidden;
    if (opening) loadActivity(game, game.dataset.src, 'APAGÃO · Conceitos desta oficina');
    game.hidden = !opening;
    launcher.setAttribute('aria-expanded', String(opening));
    launcher.textContent = opening ? 'Recolher APAGÃO' : 'Mostrar APAGÃO';
  });

  for (const activity of document.querySelectorAll('details.pt-sala')) {
    activity.addEventListener('toggle', () => {
      const slot = activity.querySelector('[data-corte-src]');
      if (activity.open) loadActivity(slot, slot.dataset.corteSrc, 'Sala de Corte · Experiência com o texto');
    });
  }

  const panel = document.getElementById('pt-sintese');
  const openSummary = document.querySelector('.pt-abrir-sintese');
  const table = panel.querySelector('table');
  const step = panel.querySelector('#pt-passo');
  const message = panel.querySelector('#pt-percurso');
  const initialMessage = message.textContent;
  const initialStep = step.textContent;
  const rows = Array.from(table.tBodies[0].rows);
  let currentRow = -1;

  openSummary.addEventListener('click', () => panel.showModal());
  step.addEventListener('click', () => {
    currentRow = (currentRow + 1) % rows.length;
    const row = rows[currentRow];
    rows.forEach((candidate, index) => candidate.toggleAttribute('data-ativo', index === currentRow));
    message.textContent = (currentRow + 1) + ' de ' + rows.length + ' · ' + row.cells[0].textContent.trim() + ' — ' + row.cells[1].querySelector('strong').textContent;
    step.textContent = currentRow === rows.length - 1 ? 'Recomeçar o percurso' : 'Próxima ideia';
  });

  const memory = document.createElement('button');
  memory.type = 'button';
  memory.className = 'pt-ensaio';
  table.before(memory);
  const answers = rows.map((row, index) => {
    const cell = row.cells[1];
    const label = row.cells[0].textContent.trim();
    const answer = document.createElement('div');
    answer.className = 'pt-resposta-linha';
    answer.id = 'pt-resposta-sintese-' + index;
    while (cell.firstChild) answer.appendChild(cell.firstChild);
    const reveal = document.createElement('button');
    reveal.type = 'button';
    reveal.className = 'pt-revelar';
    reveal.setAttribute('aria-controls', answer.id);
    function toggleAnswer(visible) {
      answer.hidden = !visible;
      reveal.textContent = visible ? 'Tapar ideia' : 'Revelar ideia';
      reveal.setAttribute('aria-label', reveal.textContent + ' da linha «' + label + '»');
      reveal.setAttribute('aria-expanded', String(visible));
    }
    reveal.addEventListener('click', () => toggleAnswer(answer.hidden));
    cell.append(reveal, answer);
    return {row, reveal, toggleAnswer};
  });
  function setMemory(active) {
    currentRow = -1;
    memory.textContent = active ? 'Voltar ao quadro completo' : 'Testar a memória';
    memory.setAttribute('aria-pressed', String(active));
    step.hidden = active;
    step.textContent = initialStep;
    message.textContent = active ? 'Lê a primeira coluna. Tenta completar cada ideia antes de a revelares.' : initialMessage;
    for (const {row, reveal, toggleAnswer} of answers) {
      row.removeAttribute('data-ativo');
      reveal.hidden = !active;
      toggleAnswer(!active);
    }
  }
  setMemory(false);
  memory.addEventListener('click', () => setMemory(memory.getAttribute('aria-pressed') !== 'true'));
  panel.addEventListener('close', () => setMemory(false));

  const plan = document.querySelector('[data-pt-rascunho]');
  const draft = document.getElementById(plan.dataset.ptRascunho);
  const review = document.getElementById('pt-revisao-rascunho');
  const copy = document.getElementById('pt-copia-inicial');
  const again = document.getElementById('pt-frase-revista');
  const notice = document.getElementById('pt-aviso-escrita');
  const fields = [draft, again, ...document.querySelectorAll('.pt-plano input, .pt-micro textarea')];
  const key = 'pt.caderno.escrita.2.' + draft.id;
  let state = {};
  try {
    const previous = JSON.parse(sessionStorage.getItem(key) || '{}');
    if (previous && typeof previous === 'object' && !Array.isArray(previous)) state = previous;
  } catch { /* A escrita também funciona quando o navegador bloqueia a gravação local. */ }
  for (const field of fields) {
    if (typeof state[field.id] === 'string') field.value = state[field.id];
  }
  if (state.primeira) {
    copy.textContent = state.primeira;
    review.hidden = false;
  }
  function save() {
    for (const field of fields) state[field.id] = field.value;
    try {
      sessionStorage.setItem(key, JSON.stringify(state));
      notice.textContent = 'Notas e rascunhos guardados neste separador.';
    } catch {
      notice.textContent = 'Podes escrever e rever nesta página. Copia o texto antes de a fechares.';
    }
  }
  for (const field of fields) field.addEventListener('input', save);
  document.getElementById('pt-fixar-rascunho').addEventListener('click', () => {
    if (!draft.value.trim()) {
      notice.textContent = 'Escreve uma primeira frase na caixa da resposta para a poderes comparar.';
      draft.focus();
      return;
    }
    if (!state.primeira) {
      state.primeira = draft.value.trim();
      copy.textContent = state.primeira;
      save();
    }
    review.hidden = false;
    again.focus();
  });
}());
