document.querySelectorAll('.treino').forEach(form => {
 const result = form.querySelector('.resultado');
 const box = form.querySelector('.resposta');
 const replies = [...box.querySelectorAll('[data-reply]')];
 function clear() {result.textContent = ''; box.classList.remove('ativa'); replies.forEach(node => node.hidden = true);}
 form.addEventListener('change', clear);
 form.addEventListener('submit', event => {
   event.preventDefault();
   const chosen = form.querySelector('input:checked');
   clear(); box.classList.add('ativa');
   if (!chosen) {result.textContent = 'Escolhe uma leitura para a confrontares com o texto.'; form.querySelector('input').focus(); return;}
   const correct = chosen.value === form.dataset.answer;
   result.textContent = correct ? 'Leitura confirmada.' : 'Volta ao texto.';
   replies.find(node => node.dataset.reply === chosen.value).hidden = false;
 });
});
