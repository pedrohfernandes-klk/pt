/* Os traços acompanham as palavras mesmo quando o texto muda de linha. */
(() => {
  'use strict';
  const source = document.currentScript.src;
  // A capa apresenta excertos de entrada. As ferramentas abrem nas páginas de leitura.
  const raizDoSite = new URL('../', source).pathname.replace(/\/$/, '');
  if (location.pathname.replace(/\/(?:index\.html)?$/, '') === raizDoSite) return;
  const sala = () => window.self !== window.top || new URLSearchParams(location.search).get('projetar') === '1' ||
    /\/(?:projetar|diapositivos|painel-m\d+-f\d+)(?:\/|$)/.test(location.pathname) ||
    (/\/aula(?:\/|$)/.test(location.pathname) && new URLSearchParams(location.search).get('leitura') !== '1') ||
    Boolean(document.querySelector('html.po-em-leitura,body.projected,.aula-projetada,[data-mode="projection"],[data-modo="projecao"],dialog.po-tela[open]'));
  window.ptSalaDeAnotacao = sala;
  if (!document.querySelector('script[data-anotar-livre]')) {
    const livre = document.createElement('script');
    livre.dataset.anotarLivre = '';
    livre.src = new URL('anotar-livre.js', source).href;
    document.head.append(livre);
  }
  if (!window.Highlight || !window.CSS?.highlights) return;
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = new URL('sublinhar.css', document.currentScript.src);
  document.head.append(css);
  const colors = {ouro:'Amarelo', azul:'Azul', coral:'Coral'};
  const targets = '.source,.texto-obra,.etapa-caderno,.vista-aula,.jogo .ler,.task-reader-card,.momento,[data-apoio],#passo,[data-sublinhar]';
  const ignored = '[data-anotar-ui],.pt-lapis,.pt-ouvir,[data-gravacao-literaria],nav,footer,button,input,textarea,select,summary,[contenteditable="true"],[data-private],.palavras,.quiz,.task-quiz,.apagao,.opcoes,[role="button"],[role="status"],.pt-qr-dialog';
  const prose = 'p,blockquote,dd,li,td,.verso,.v,.pr,.fonte,.pass-verso,.pass-prosa,.passagem,.estrofe,.texto-obra';
  const pens = new Map(), pending = new Set();
  const paints = {};
  for (const color of Object.keys(colors)) {
    paints[color] = new Highlight();
    CSS.highlights.set('pt-lapis-' + color, paints[color]);
  }
  const preview = new Highlight();
  let active, drag, scheduled = false;
  function button(label) {
    const b = document.createElement('button');
    b.type = 'button';
    b.title = label;
    b.setAttribute('aria-label', label);
    return b;
  }
  function readable(element) {
    return element && !element.closest(ignored) && element.closest(prose);
  }
  function content(scope) {
    const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT, {
      acceptNode(n) { return n.parentElement.closest(ignored + ',script,style') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; }
    });
    const nodes = [];
    let node, size = 0;
    while ((node = walker.nextNode())) {
      nodes.push({node, start:size, end:size + node.length});
      size += node.length;
    }
    return {nodes, text:nodes.map(n => n.node.data).join('')};
  }
  function rangeFor(nodes, start, end) {
    const a = nodes.find(n => n.end > start), b = nodes.find(n => n.end >= end);
    if (!a || !b || start >= end) return null;
    const r = new Range();
    r.setStart(a.node, start - a.start);
    r.setEnd(b.node, end - b.start);
    return r;
  }
  function key(scope) {
    const session = location.hash.match(/^#s\d+\b/);
    const scopeType = scope.id || scope.getAttribute('data-apoio') || [...scope.classList].filter(x => x !== 'pt-lapis-activo')[0] || scope.tagName;
    const group = scope.closest('[id]')?.id || '';
    return ['pt-sublinhar:1', location.pathname, new URLSearchParams(location.search).get('licao') || '', session?.[0] || '', group, scopeType].join('|');
  }
  const marcasDaSala = new Map();
  let salaAnterior = sala();
  function load(k) {
    if (sala()) return (marcasDaSala.get(k) || []).slice();
    try { const a = JSON.parse(sessionStorage.getItem(k)); return Array.isArray(a) ? a : []; } catch { return []; }
  }
  function save(pen) {
    if (sala()) { marcasDaSala.set(pen.key, pen.notes.slice()); return; }
    try { if (pen.notes.length) sessionStorage.setItem(pen.key, JSON.stringify(pen.notes)); else sessionStorage.removeItem(pen.key); } catch {}
  }
  function erasePaint(pen) {
    for (const [color,r] of pen.ranges) paints[color].delete(r);
    pen.ranges = [];
  }
  function refresh(pen) {
    erasePaint(pen);
    pen.undo.hidden = true;
    if (!pen.notes.length) return;
    const {nodes,text} = content(pen.scope);
    let filled = [];
    for (const mark of pen.notes) {
      if (!mark || !paints[mark.color] || !mark.quote) continue;
      let a = mark.start;
      if (text.slice(a, a + mark.quote.length) !== mark.quote) {
        a = text.indexOf(mark.quote);
        if (a < 0 || text.indexOf(mark.quote, a + 1) >= 0) continue;
      }
      const b = a + mark.quote.length;
      filled = filled.flatMap(item => {
        if (item.b <= a || item.a >= b) return [item];
        const parts = [];
        if (item.a < a) parts.push({...item,b:a});
        if (item.b > b) parts.push({...item,a:b});
        return parts;
      });
      filled.push({a,b,color:mark.color});
      pen.last = mark;
    }
    for (const {a,b,color} of filled) {
      const r = rangeFor(nodes,a,b);
      if (r) { paints[color].add(r); pen.ranges.push([color,r]); }
    }
    pen.undo.hidden = !pen.ranges.length;
  }
  function mark(pen,color,r) {
    if (!r || r.collapsed || !pen.scope.contains(r.commonAncestorContainer) || !r.toString().trim()) return false;
    const {nodes,text} = content(pen.scope);
    const a = nodes.find(n => n.node === r.startContainer), b = nodes.find(n => n.node === r.endContainer);
    if (!a || !b) return false;
    const start = a.start + r.startOffset, quote = text.slice(start,b.start + r.endOffset);
    if (!quote.trim() || quote !== r.toString()) return false;
    pen.notes.push({start,quote,color});
    save(pen); refresh(pen);
    return true;
  }
  function stop() {
    if (active) {
      active.pen.scope.classList.remove('pt-lapis-activo');
      active.pen.bar.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed','false');
    }
    preview.clear(); drag = null; active = null;
  }
  function mount(scope, before) {
    if (scope.closest(ignored) || pens.has(scope)) return;
    const bar = document.createElement('div'), label = document.createElement('span');
    bar.className = 'pt-lapis';
    bar.setAttribute('role','group'); bar.setAttribute('aria-label','Sublinhar texto');
    label.textContent = 'Sublinhar'; bar.append(label);
    const undo = button('Desfazer o último sublinhado');
    undo.textContent = 'Desfazer'; undo.hidden = true;
    const k = key(scope);
    const pen = {scope,bar,undo,key:k,notes:load(k),ranges:[]};
    for (const [color,name] of Object.entries(colors)) {
      const b = button(name + ' · arrasta sobre as palavras');
      b.dataset.cor = color; b.setAttribute('aria-pressed','false');
      b.addEventListener('mousedown', e => e.preventDefault());
      b.onclick = () => {
        const sel = getSelection(), wasActive = active?.pen === pen && active.color === color;
        const applied = sel.rangeCount && mark(pen,color,sel.getRangeAt(0));
        if (applied) sel.removeAllRanges();
        stop();
        if (wasActive || applied) return;
        active = {pen,color}; scope.classList.add('pt-lapis-activo');
        b.setAttribute('aria-pressed','true');
      };
      bar.append(b);
    }
    undo.onclick = () => {
      const i = pen.notes.indexOf(pen.last);
      if (i >= 0) pen.notes.splice(i,1);
      save(pen); refresh(pen);
    };
    bar.append(undo);
    // Cada etapa mantém o excerto, o exemplo ou o treino no lugar definido pelo caderno.
    const host = scope.matches('.etapa-caderno') && scope.querySelector(
      ':scope > .passagem > figure, :scope > .exemplo-lido, :scope > .treino-autonomo'
    ) || scope;
    const heading = host.firstElementChild;
    if (before) before.before(bar);
    else if (heading?.matches('h1,h2,h3,h4')) heading.after(bar);
    else host.prepend(bar);
    pens.set(scope,pen); refresh(pen);
  }
  function inspect(root) {
    if (!root.isConnected || root.closest(ignored)) return;
    const scopes = root.matches(targets) ? [root] : [];
    scopes.push(...root.querySelectorAll(targets));
    for (const scope of scopes) {
      if (scope.parentElement.closest(targets) || !scope.querySelector(prose) && !scope.matches(prose)) continue;
      mount(scope);
    }
    const quotes = root.matches('blockquote') ? [root] : root.querySelectorAll('blockquote');
    for (const q of quotes) if (!q.closest(targets) && q.closest('main,article')) mount(q,q);
  }
  function flush() {
    scheduled = false;
    for (const [scope,p] of pens) {
      if (!scope.isConnected || !p.bar.isConnected) {
        if (active?.pen === p) stop();
        erasePaint(p); p.bar.remove(); pens.delete(scope);
        if (scope.isConnected) pending.add(scope);
      } else if (p.notes.length && [...pending].some(n => scope.contains(n) || n.contains(scope))) refresh(p);
    }
    for (const n of pending) inspect(n);
    pending.clear();
  }
  function start() {
    function sincronizarSala() {
      const agora = sala();
      if (agora === salaAnterior) return;
      salaAnterior = agora;
      if (!agora) marcasDaSala.clear();
      stop();
      for (const pen of pens.values()) { pen.notes = load(pen.key); refresh(pen); }
    }
    const estadoSala = new MutationObserver(sincronizarSala);
    estadoSala.observe(document.documentElement, {subtree:true,attributes:true,attributeFilter:['class','open','data-mode','data-modo']});
    window.addEventListener('popstate',sincronizarSala);
    window.addEventListener('hashchange',sincronizarSala);
    inspect(document.body);
    new MutationObserver(changes => {
      for (const change of changes) {
        if (change.target.closest?.(ignored)) continue;
        for (const node of change.addedNodes) {
          if (node.nodeType === 1 && !node.matches('.pt-lapis,.pt-qr-mini,.pt-qr-dialog,svg,svg *')) {
            pending.add(node.closest(targets) || node);
          }
        }
        if (change.removedNodes.length && !pending.size) pending.add(change.target);
      }
      if (pending.size && !scheduled) { scheduled = true; requestAnimationFrame(flush); }
    }).observe(document.body,{subtree:true,childList:true});
  }
  // A seleção nativa também permite marcar prosa fora dos leitores especializados.
  document.addEventListener('selectionchange', () => {
    if (drag) return;
    const sel = getSelection();
    if (!sel.rangeCount || sel.isCollapsed) return;
    const node = sel.getRangeAt(0).commonAncestorContainer;
    const element = node.nodeType === 1 ? node : node.parentElement;
    const block = readable(element);
    if (!block || block.closest(targets) || !block.closest('main,article') || block.closest('blockquote')) return;
    mount(block,block);
  });
  function point(e, scope) {
    const pos = document.caretPositionFromPoint?.(e.clientX,e.clientY);
    const fallback = pos ? null : document.caretRangeFromPoint?.(e.clientX,e.clientY);
    const node = pos?.offsetNode || fallback?.startContainer, offset = pos?.offset ?? fallback?.startOffset;
    if (node?.nodeType !== 3 || !scope.contains(node) || !readable(node.parentElement)) return null;
    const r = new Range(); r.setStart(node,offset); r.collapse(true); return r;
  }
  document.addEventListener('pointerdown', e => {
    if (!active || !e.isPrimary || e.button !== 0 || !active.pen.scope.contains(e.target) || !readable(e.target) || e.target.closest('a')) return;
    const origin = point(e,active.pen.scope);
    if (!origin) return;
    e.preventDefault();
    active.pen.scope.setPointerCapture(e.pointerId);
    drag = {id:e.pointerId,origin,range:null};
    CSS.highlights.set('pt-lapis-preview-' + active.color,preview);
  });
  function track(e) {
    if (!drag || drag.id !== e.pointerId) return;
    const end = point(e,active.pen.scope);
    if (!end) return;
    const backwards = drag.origin.compareBoundaryPoints(Range.START_TO_START,end) > 0;
    const first = backwards ? end : drag.origin, last = backwards ? drag.origin : end;
    const r = first.cloneRange(); r.setEnd(last.startContainer,last.startOffset);
    drag.range = r; preview.clear(); preview.add(r);
  }
  function release() {
    preview.clear();
    for (const color of Object.keys(colors)) CSS.highlights.delete('pt-lapis-preview-' + color);
    drag = null;
  }
  document.addEventListener('pointermove',track);
  document.addEventListener('pointerup',e => {
    if (drag?.id !== e.pointerId) return;
    track(e); mark(active.pen,active.color,drag.range); release();
  });
  document.addEventListener('pointercancel',release);
  document.addEventListener('lostpointercapture',release);
  document.addEventListener('keydown',e => { if (e.key === 'Escape') { release(); stop(); } });
  if (document.body) start(); else document.addEventListener('DOMContentLoaded',start,{once:true});
})();

