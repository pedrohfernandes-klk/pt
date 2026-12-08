// Mantém a rota da unidade quando uma expressão abre as suas próprias notas.
document.addEventListener("click", (evento) => {
  if (evento.defaultPrevented || evento.button !== 0 || evento.ctrlKey ||
      evento.metaKey || evento.shiftKey || evento.altKey) return;
  const termo = evento.target.closest?.("a.pt-lente-termo");
  if (!termo) return;
  const painel = document.getElementById(termo.getAttribute("aria-controls"));
  const inicio = document.getElementById(termo.hash.slice(1));
  if (!painel || !inicio) return;
  evento.preventDefault();
  painel.open = true;
  inicio.focus();
});
