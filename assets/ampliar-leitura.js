/* Ampliação de documentos e imagens editoriais. */
(() => {
  'use strict';
  const script = document.currentScript;
  if (!script || !('HTMLDialogElement' in window) || !HTMLDialogElement.prototype.showModal ||
      document.querySelector('[data-folha-ampliar-leitura]')) return;

  const style = document.createElement('link');
  if (!document.querySelector('script[src*="anotar-imagem.js"]')) {
    const notas = document.createElement('script');
    notas.src = new URL('anotar-imagem.js',script.src).href;
    document.head.append(notas);
  }
  const css = new URL('ampliar-leitura.css', script.src);
  css.search = new URL(script.src).search;
  style.rel = 'stylesheet';
  style.href = css.href;
  style.dataset.folhaAmpliarLeitura = '';
  document.head.append(style);

  const editorial = 'figure, .galeria, .gallery, [data-galeria], [data-gallery], [class^="galeria-"], [class*=" galeria-"], [class^="gallery-"], [class*=" gallery-"], [data-ampliar-leitura]';
  const interactive = [
    'dialog', '[role="dialog"]', 'button', '[role="button"]', 'summary', '[role="toolbar"]',
    '[data-sem-ampliacao]', '[data-lightbox]', '[data-fancybox]', '[data-pswp-width]',
    '[data-bs-toggle="modal"]', '[data-toggle="lightbox"]', '[data-lity]', '.lightbox', '.glightbox',
    'a[aria-haspopup="dialog"]:not(.ampliar-leitura-alvo)', '[data-pswp-gallery]',
    'a[rel*="lightbox"]', '[data-qr]', '[id*="qrcode"]', '[class*="qrcode"]',
    '[class^="qr-"]', '[class*=" qr-"]', '.jogo', '.quiz', '.task-quiz', '.exercicio', '.exercicios',
    '[class^="jogo-"]', '[class*=" jogo-"]', '[class^="exercicio-"]', '[class*=" exercicio-"]',
    '[data-exercicio]', '[data-jogo]', '[data-quiz]'
  ].join(',');
  const triggers = new WeakMap();
  const prepared = new WeakMap();
  const isImageURL = url => /\.(?:avif|gif|jpe?g|png|svg|webp)(?:$|[?#])/i.test(url);

  function imageSource(img) {
    const big = img.closest('img[data-ampliar-leitura],picture[data-ampliar-leitura],figure[data-ampliar-leitura]')?.getAttribute('data-ampliar-leitura');
    return big && big !== 'true' && big !== '1' ? big : img.currentSrc || img.getAttribute('src');
  }

  function prepare(img) {
    if (!img.closest(editorial) || img.closest(interactive)) return;
    const marker = img.closest('[data-ampliar-leitura]');
    const source = imageSource(img);
    if (!source || (!marker && (
      img.matches('[alt=""], [aria-hidden="true"], [role="presentation"]') ||
      /(?:^|[-_ /])(?:qr|qr-code|icone|icon|logo)(?:[-_ /.]|$)/i.test(img.className + ' ' + source) ||
      (+img.getAttribute('width') > 0 && +img.getAttribute('width') <= 40 &&
       +img.getAttribute('height') > 0 && +img.getAttribute('height') <= 40)
    ))) return;
    const previous = prepared.get(img);
    if (previous && previous.isConnected) {
      if (triggers.get(previous)?.auto) previous.setAttribute('href', source);
      return;
    }

    const linked = img.closest('a');
    if (linked?.hasAttribute('onclick') || linked?.hasAttribute('download')) return;
    const imageLink = linked && (linked.matches('[data-ampliar-leitura]') ||
      (linked.origin === location.origin && isImageURL(linked.href) &&
       !linked.pathname.includes('/wiki/') && linked.textContent.trim() === ''));
    let trigger = imageLink ? linked : document.createElement('a');
    if (!imageLink) {
      trigger.setAttribute('href', source);
      if (linked) {
        // Preserva o destino e o nome acessível de uma imagem que liga a uma fonte.
        trigger.className = 'ampliar-leitura-separado';
        trigger.textContent = 'Ampliar imagem';
        linked.after(trigger);
      } else {
        const content = img.closest('picture') || img;
        trigger.className = 'ampliar-leitura-envolvente';
        content.before(trigger);
        trigger.append(content);
      }
    }
    if (!trigger.hasAttribute('aria-label')) {
      trigger.setAttribute('aria-label', img.alt ? 'Ampliar imagem: ' + img.alt : 'Ampliar imagem');
    }
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.classList.add('ampliar-leitura-alvo');
    prepared.set(img, trigger);
    triggers.set(trigger, { img, auto: !imageLink });
  }

  function scan(node) {
    if (node.nodeType !== Node.ELEMENT_NODE || node.closest('.ampliar-leitura-dialogo')) return;
    if (node.matches('img')) prepare(node);
    else node.querySelectorAll('img').forEach(prepare);
  }

  const dialog = document.createElement('dialog');
  dialog.className = 'ampliar-leitura-dialogo';
  dialog.setAttribute('aria-label', 'Imagem ampliada');
  dialog.innerHTML = `
    <div class="ampliar-leitura-barra">
      <button type="button" data-acao="menos" aria-label="Reduzir imagem" title="Reduzir (−)">−</button>
      <output aria-live="polite" aria-label="Escala da imagem"></output>
      <button type="button" data-acao="mais" aria-label="Ampliar imagem" title="Ampliar (+)">+</button>
      <button type="button" data-acao="ajustar" title="Ajustar ao ecrã (0)">Ajustar</button>
      <button type="button" data-acao="fechar" autofocus>Fechar</button>
    </div>
    <div class="ampliar-leitura-vista" tabindex="0" role="region" aria-label="Área da imagem">
      <div class="ampliar-leitura-folha"></div>
    </div>
    <p class="ampliar-leitura-aviso" role="status" hidden></p>
    <p class="ampliar-leitura-legenda" hidden></p>`;
  const viewport = dialog.querySelector('.ampliar-leitura-vista');
  const sheet = dialog.querySelector('.ampliar-leitura-folha');
  const caption = dialog.querySelector('.ampliar-leitura-legenda');
  const notice = dialog.querySelector('.ampliar-leitura-aviso');
  const size = dialog.querySelector('output');
  const buttons = Object.fromEntries([...dialog.querySelectorAll('button')].map(b => [b.dataset.acao, b]));
  const MAX_SCALE = 8;
  let activeImage = null;
  let lastTrigger;
  let scale = 1;
  let fitted = true;
  let drag = null;

  function fit() {
    return Math.min(1, viewport.clientWidth / activeImage.naturalWidth,
      viewport.clientHeight / activeImage.naturalHeight);
  }

  function resize(wanted, point) {
    if (!activeImage?.naturalWidth || !viewport.clientWidth) return;
    const floor = fit();
    const view = viewport.getBoundingClientRect();
    const anchor = point || { x: view.left + viewport.clientWidth / 2, y: view.top + viewport.clientHeight / 2 };
    const old = activeImage.getBoundingClientRect();
    const fraction = (offset, length) => length ? Math.max(0, Math.min(1, offset / length)) : 0.5;
    const px = fraction(anchor.x - old.left, old.width);
    const py = fraction(anchor.y - old.top, old.height);
    scale = Math.max(floor, Math.min(MAX_SCALE, wanted ?? floor));
    fitted = scale <= floor + 0.00001;
    activeImage.style.width = Math.max(1, Math.round(activeImage.naturalWidth * scale)) + 'px';
    activeImage.style.height = Math.max(1, Math.round(activeImage.naturalHeight * scale)) + 'px';
    const current = activeImage.getBoundingClientRect();
    viewport.scrollLeft += current.left + current.width * px - anchor.x;
    viewport.scrollTop += current.top + current.height * py - anchor.y;
    viewport.classList.toggle('com-ampliacao', !fitted);
    size.value = Math.max(1, Math.round(scale * 100)) + '%';
    buttons.menos.disabled = fitted;
    buttons.mais.disabled = scale >= MAX_SCALE;
    buttons.ajustar.disabled = fitted;
  }

  function open(trigger, img) {
    lastTrigger = trigger;
    const image = new Image();
    activeImage = image;
    image.alt = img.alt;
    image.draggable = false;
    const figure = img.closest('figure');
    caption.textContent = (figure?.querySelector('figcaption')?.textContent || img.alt || '').trim();
    caption.hidden = !caption.textContent;
    notice.hidden = true;
    size.value = '…';
    buttons.menos.disabled = buttons.mais.disabled = buttons.ajustar.disabled = true;
    viewport.classList.remove('com-ampliacao');
    fitted = true;
    sheet.replaceChildren(image);
    const host = document.fullscreenElement || document.body;
    if (dialog.parentElement !== host) host.append(dialog);
    trigger.focus({ preventScroll: true });
    dialog.showModal();
    const ligarAnotacao=()=>{if(dialog.open && activeImage===image) window.PTAnotarImagem?.ampliada(dialog,img,()=>dialog.close());};
    if(window.PTAnotarImagem) ligarAnotacao();
    else document.addEventListener('pt:anotador-pronto',ligarAnotacao,{once:true});
    buttons.fechar.focus({ preventScroll: true });
    image.onload = () => { if (activeImage === image) resize(null); };
    const preview = img.currentSrc || img.src;
    image.onerror = () => {
      if (activeImage !== image) return;
      if (preview && image.src !== preview) {
        notice.textContent = 'A mostrar a versão disponível na página.';
        notice.hidden = false;
        image.src = preview;
      } else {
        size.value = '—';
        notice.textContent = 'Não foi possível carregar a imagem.';
        notice.hidden = false;
      }
    };
    image.src = trigger.href;
  }

  function action(name) {
    if (name === 'fechar') dialog.close();
    if (!activeImage?.naturalWidth) return;
    if (name === 'mais') resize(scale * 1.5);
    if (name === 'menos') resize(scale / 1.5);
    if (name === 'ajustar') resize(null);
  }

  dialog.addEventListener('click', event => {
    const control = event.target.closest('button[data-acao]');
    if (control) action(control.dataset.acao);
    else if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    activeImage = null;
    drag = null;
    sheet.replaceChildren();
    const focus = document.activeElement;
    if (lastTrigger?.isConnected && (!focus || focus === document.body || dialog.contains(focus))) {
      lastTrigger.focus({ preventScroll: true });
    }
  });
  dialog.addEventListener('keydown', event => {
    // Impede que os atalhos da aula mudem de diapositivo por trás do documento.
    event.stopPropagation();
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const shortcuts = { '+': 'mais', '=': 'mais', '-': 'menos', '0': 'ajustar' };
    if (shortcuts[event.key]) {
      event.preventDefault();
      action(shortcuts[event.key]);
    } else if (event.key.startsWith('Arrow')) {
      const direction = { ArrowLeft: [-70, 0], ArrowRight: [70, 0], ArrowUp: [0, -70], ArrowDown: [0, 70] }[event.key];
      if (direction) {
        event.preventDefault();
        viewport.scrollBy(...direction);
      }
    }
  });

  viewport.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse' || event.button !== 0 || fitted || event.target === viewport) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY,
      left: viewport.scrollLeft, top: viewport.scrollTop };
    viewport.setPointerCapture(event.pointerId);
    viewport.classList.add('a-arrastar');
  });
  viewport.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    viewport.scrollLeft = drag.left + drag.x - event.clientX;
    viewport.scrollTop = drag.top + drag.y - event.clientY;
  });
  viewport.addEventListener('lostpointercapture', () => {
    drag = null;
    viewport.classList.remove('a-arrastar');
  });
  function refit() { if (dialog.open && activeImage?.naturalWidth) resize(fitted ? null : scale); }
  if (window.ResizeObserver) new ResizeObserver(refit).observe(viewport);
  else window.addEventListener('resize', refit);

  // A projeção trata ligações na captura do documento. Reserva primeiro só a ampliação.
  window.addEventListener('click', event => {
    if (window.ptDesenhoEmCurso?.() && event.target instanceof HTMLImageElement) return;
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
        event.shiftKey || event.altKey || !(event.target instanceof Element)) return;
    const trigger = event.target.closest('a');
    const record = triggers.get(trigger);
    if (!record || record.img.closest(interactive) || dialog.open) return;
    event.preventDefault();
    open(trigger, record.img);
  }, true);
  function start() {
    scan(document.body);
    // As imagens projetadas podem chegar depois da unidade que as contém.
    new MutationObserver(records => records.forEach(record => {
      if (record.type === 'attributes') scan(record.target);
      else record.addedNodes.forEach(scan);
    })).observe(document.body, { childList: true, subtree: true, attributes: true,
      attributeFilter: ['src', 'srcset', 'data-ampliar-leitura'] });
    document.addEventListener('load', event => {
      if (event.target instanceof HTMLImageElement && prepared.has(event.target)) prepare(event.target);
    }, true);
  }
  if (document.body) start();
  else document.addEventListener('DOMContentLoaded', start, { once: true });
})();
