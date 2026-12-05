/* Uma das pintas dos dois-pontos ganha, por um instante, a leveza do papel. */
(() => {
  'use strict';
  const script = document.currentScript;
  if (!script || document.querySelector('[data-folha-tempo-vinheta]')) return;
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = new URL('tempo-vinheta.css', script.src).href;
  css.dataset.folhaTempoVinheta = '';
  document.head.append(css);

  const ns = 'http://www.w3.org/2000/svg';
  const context = document.createElement('canvas').getContext('2d');
  let current = null, expiry = 0;
  function remove() {
    clearTimeout(expiry);
    current?.remove();
    current = null;
  }
  function addPath(svg, d, fill) {
    const shape = document.createElementNS(ns,'path');
    shape.setAttribute('d',d);
    shape.setAttribute('fill',fill);
    svg.append(shape);
  }
  function animate(dialog, mark) {
    remove();
    if (!dialog.open || document.hidden) return;
    const face = dialog.querySelector('.pt-tempo-face');
    const digits = face?.querySelector('.pt-tempo-digitos');
    const text = digits?.firstChild;
    const index = text?.nodeType === Node.TEXT_NODE ? text.data.indexOf(':') : -1;
    if (index < 0 || !context) return;
    // O dois-pontos pode mudar de posição quando entram as horas ou muda o tipo.
    const range = document.createRange();
    range.setStart(text,index); range.setEnd(text,index+1);
    const bounds = range.getBoundingClientRect(), panel = face.getBoundingClientRect();
    if (!bounds.width || !panel.height) return;
    const font = getComputedStyle(digits);
    context.font = font.fontWeight + ' ' + font.fontSize + ' ' + font.fontFamily;
    const glyph = context.measureText(':');
    const px = parseFloat(font.fontSize);
    const ink = glyph.actualBoundingBoxRight + glyph.actualBoundingBoxLeft || px*.11;
    const ascent = glyph.fontBoundingBoxAscent ?? px*.9;
    const descent = glyph.fontBoundingBoxDescent ?? px*.22;
    const baseline = bounds.top + (bounds.height-ascent-descent)/2 + ascent;
    const x = bounds.left + (glyph.actualBoundingBoxRight-glyph.actualBoundingBoxLeft)/2;
    const y = baseline - glyph.actualBoundingBoxAscent + ink/2;
    const dot = document.createElement('span');
    dot.className = 'pt-tempo-vinheta';
    dot.dataset.marco = mark;
    dot.setAttribute('aria-hidden','true');
    dot.style.left = (x-panel.left)+'px';
    dot.style.top = (y-panel.top)+'px';
    dot.style.fontSize = Math.max(6,Math.min(ink,px*.16))+'px';
    const shape = document.createElementNS(ns,'svg');
    shape.setAttribute('viewBox','0 0 24 24');
    shape.setAttribute('focusable','false');
    // O canto dobrado só se revela quando a pinta roda.
    addPath(shape,'M3 3h13l5 5v13H3z','currentColor');
    addPath(shape,'M16 3v5h5z','var(--tempo-dobra)');
    dot.append(shape); face.append(dot); current = dot;
    expiry = setTimeout(remove,1500);
  }
  document.addEventListener('pt:marco-tempo',e => {
    const mark = e.detail?.marco;
    if (!['inicio','meio','fim'].includes(mark)) return;
    if (e.target.matches?.('dialog.pt-tempo-palco')) animate(e.target,mark);
  });
  document.addEventListener('close',e => { if (e.target.matches?.('.pt-tempo-palco')) remove(); },true);
  document.addEventListener('visibilitychange',() => { if (document.hidden) remove(); });
  window.addEventListener('pagehide',remove);
})();
