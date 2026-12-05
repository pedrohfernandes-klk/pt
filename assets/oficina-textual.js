// O rascunho pertence à unidade. Em projeção não existe campo de escrita.
for (const painel of window.self === window.top ? document.querySelectorAll('details[data-rascunho]') : []) {
  const campo = painel.querySelector('textarea');
  const estado = painel.querySelector('small');
  const chave = 'pt-oficina-textual-' + painel.dataset.rascunho;
  painel.hidden = false;

  try {
    campo.value = localStorage.getItem(chave) || '';
    estado.textContent = campo.value ? 'Rascunho recuperado neste dispositivo.' : 'O rascunho fica neste navegador.';
  } catch {
    estado.textContent = 'Podes escrever aqui enquanto esta página estiver aberta.';
  }
  campo.addEventListener('input', () => {
    let aviso;
    try {
      if (campo.value) localStorage.setItem(chave, campo.value);
      else localStorage.removeItem(chave);
      aviso = campo.value ? 'Rascunho guardado neste dispositivo.' : 'Rascunho apagado.';
    } catch {
      aviso = 'Guarda uma cópia antes de fechar a página.';
    }
    if (estado.textContent !== aviso) estado.textContent = aviso;
  });
}
