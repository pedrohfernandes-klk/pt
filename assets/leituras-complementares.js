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
