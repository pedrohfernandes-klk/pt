document.querySelectorAll('.treino').forEach(form => {
  const box = form.querySelector('.resposta');
  const result = box.querySelector('.resultado');
  const replies = box.querySelectorAll('[data-reply]');

  function clearFeedback() {
    result.textContent = '';
    box.classList.remove('ativa');
    delete box.dataset.estado;
    replies.forEach(reply => { reply.hidden = true; });
  }

  form.addEventListener('change', clearFeedback);
  form.addEventListener('submit', event => {
    event.preventDefault();
    clearFeedback();
    box.classList.add('ativa');
    const chosen = form.querySelector('input:checked');
    if (!chosen) {
      result.textContent = 'Escolhe uma leitura para a confrontares com o texto.';
      form.querySelector('input').focus();
      return;
    }

    const correct = chosen.value === form.dataset.answer;
    box.dataset.estado = correct ? 'confirmada' : 'reler';
    result.textContent = correct ? 'Leitura confirmada.' : 'Volta ao texto.';
    replies.forEach(reply => {
      reply.hidden = reply.dataset.reply !== chosen.value;
    });
  });
});

// O quadro usa a síntese da própria leitura. Em papel e sem JavaScript,
// a lista continua disponível junto da proposta de escrita.
function montarQuadro(sintese) {
  const atalhos = document.querySelector('.topo nav.atalhos');
  const lista = sintese.querySelector('ul, ol');
  if (!atalhos || !lista || typeof window.HTMLDialogElement?.prototype.showModal !== 'function') return;

  const quadro = document.createElement('dialog');
  quadro.className = 'quadro-leitura';
  quadro.setAttribute('aria-labelledby', 'quadro-titulo');
  quadro.innerHTML = '<header><h2 id="quadro-titulo"></h2><form method="dialog"><button>Fechar</button></form></header>' +
    '<div class="quadro-ideias" aria-live="polite"></div><button type="button" class="quadro-passo"></button>';
  quadro.querySelector('h2').textContent = sintese.querySelector('summary').textContent;
  const ideias = lista.cloneNode(true);
  quadro.querySelector('.quadro-ideias').append(ideias);
  const passo = quadro.querySelector('.quadro-passo');
  const itens = Array.from(ideias.children);
  if (!itens.length) return;
  let visiveis = itens.length;

  function mostrar(total) {
    visiveis = total;
    itens.forEach((item, indice) => { item.hidden = indice >= total; });
    passo.textContent = total === itens.length ? 'Tapar as ideias' :
      'Revelar ideia ' + (total + 1) + ' de ' + itens.length;
  }
  passo.addEventListener('click', () => mostrar(visiveis === itens.length ? 0 : visiveis + 1));
  const abrir = document.createElement('button');
  abrir.type = 'button';
  abrir.className = 'abrir-quadro';
  abrir.textContent = 'Quadro-síntese';
  abrir.setAttribute('aria-haspopup', 'dialog');
  abrir.addEventListener('click', () => {
    mostrar(itens.length);
    quadro.showModal();
  });
  document.querySelector('main.folha').append(quadro);
  atalhos.append(abrir);
}

const sintese = document.querySelector('details[data-sintese]');
if (sintese) montarQuadro(sintese);
