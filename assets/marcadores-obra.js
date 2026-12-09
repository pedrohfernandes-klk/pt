(() => {
  'use strict';
  const nav = document.querySelector('[data-marcadores-obra]');
  if (!nav) return;
  const feedback = nav.querySelector('[role=status]');
  const manual = nav.querySelector('[data-ligacao-manual]');
  let latest = 0;
  for (const link of nav.querySelectorAll('li > a[href^="#"]')) {
    if (!document.getElementById(decodeURIComponent(link.hash.slice(1)))) continue;
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'Copiar ligação';
    button.setAttribute('aria-label', 'Copiar ligação para «' + link.textContent.trim() + '»');
    button.addEventListener('click', async () => {
      const request = ++latest;
      const url = new URL(location.pathname, location.origin);
      url.hash = link.hash;
      manual.hidden = true;
      try {
        await navigator.clipboard.writeText(url.href);
        if (request === latest) feedback.textContent = 'Ligação copiada para «' + link.textContent.trim() + '».';
      } catch {
        if (request !== latest) return;
        const field = manual.querySelector('input');
        field.value = url.href;
        manual.hidden = false;
        field.focus();
        field.select();
        feedback.textContent = 'A ligação está selecionada para copiares.';
      }
    });
    link.after(button);
  }
})();
