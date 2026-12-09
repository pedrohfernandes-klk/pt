/* Escuta de passagens literárias. O áudio só arranca por ação do leitor. */
(() => {
  'use strict';
  const script = document.currentScript;
  if (!script || document.querySelector('[data-folha-ouvir]')) return;
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = new URL('ouvir-leitura.css', script.src).href;
  css.dataset.folhaOuvir = '';
  document.head.append(css);

  const guidedBook = /\/obras\/ler\/.+/.test(location.pathname);
  let guidedFailed = false;
  if (guidedBook && !document.querySelector('script[data-leitura-voz]')) {
    const reader = document.createElement('script');
    reader.src = new URL('leitura-voz.js', script.src).href;
    reader.dataset.leituraVoz = '';
    reader.onerror = () => { guidedFailed = true; scan(document); };
    document.head.append(reader);
  }
  const speech = window.speechSynthesis;
  const hosts = new WeakMap();
  const sources = {
    cesario: ['De Tarde · Luís Gaspar, Estúdio Raposa', 'https://www.estudioraposa.com/poetas/cesario_verde_tarde.mp3', 'https://www.estudioraposa.com/2012/01/14/cesario-verde-de-tarde/'],
    gama: ['Estâncias 88–89 · André Gago lê, Frederico Lourenço comenta, Antena 2', 'https://cdn-ondemand.rtp.pt/nas2.share/wavrss/at2/2504/PGM2500208201301_538579-8047-2504200112.mp3', 'https://www.rtp.pt/play/p14510/e844726/por-mares-nunca-de-antes-navegados'],
    mensagem: ['Mensagem · audiolivro integral, Luísa Fidalgo, Imprensa Nacional', 'https://d3ctxlq1ktw2nl.cloudfront.net/staging/2022-1-14/1a21ae4d-d13a-508c-dbe4-68682c973b9d.mp3', 'https://imprensanacional.pt/ja-disponivel-o-primeiro-audiolivro-da-imprensa-nacional-mensagem-de-fernando-pessoa/'],
    perdicao: ['Amor de Perdição · audiolivro integral, António Fonseca, Imprensa Nacional', 'https://d3ctxlq1ktw2nl.cloudfront.net/staging/2022-1-14/cde4ec95-4038-ed55-e44b-0b4b123c9f48.mp3', 'https://imprensanacional.pt/ja-disponivel-amor-de-perdicao-em-formato-audiolivro/']
  };
  const passages = [
    '.pagina-livro .texto-obra', '.source .pass-verso', '.source .pass-prosa', '.source > blockquote',
    'figure.excerto-foco > blockquote', 'blockquote.excerto-verso', 'blockquote.excerto-prosa',
    '.ler blockquote', '.ler .versos-fonte', '.ler .poema', '.ler .prosa', '.momento .materia blockquote', '[data-ouvir-texto]'
  ].join(',');
  const excluded = 'nav,details:not([open]) > :not(summary),summary,button,input,textarea,select,script,style,svg,.numero,.vn,.pn,.pt-lapis,.pt-ouvir,.pt-voz,sup,.notas,.of-so-leitor,[contenteditable=true],[hidden],[aria-hidden="true"],[data-gravacao-literaria],[data-rtp-leitura]';
  let playing = null, serial = 0;
  function voice() {
    try {
      const local = speech?.getVoices().filter(v => v.localService && /^pt[-_]pt$/i.test(v.lang)) || [];
      return local.find(v => /natural|neural|premium|enhanced|aprimorad|melhorad/i.test(v.name)) ||
        local.find(v => v.default) || local[0];
    } catch { return null; }
  }
  function el(tag, text) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    return node;
  }
  function reset() {
    serial++;
    const row = playing;
    playing = null;
    if (!row) return;
    if (row.audio) {
      row.audio.pause();
      try { row.audio.currentTime = 0; } catch {}
    } else if (speech) speech.cancel();
    row.state = 'ready';
    row.play.textContent = row.record ? 'Reproduzir' : 'Ler em voz alta';
    row.stop.hidden = true;
  }
  function textFor(node) {
    const copy = node.cloneNode(true);
    copy.querySelectorAll(excluded).forEach(n => n.remove());
    copy.querySelectorAll('p,br,h2,h3,h4,.vl,.v,li').forEach(n => n.after('\n'));
    return copy.textContent.trim();
  }
  // Mantém cada fala curta, para os motores que interrompem parágrafos compridos.
  function chunks(text) {
    const out = [];
    for (const line of text.split(/\n+|(?<=[.!?…])\s+/u)) {
      let phrase = '';
      for (const word of line.trim().split(/\s+/)) {
        if (phrase && phrase.length + word.length > 180) { out.push(phrase); phrase = ''; }
        phrase += (phrase ? ' ' : '') + word;
      }
      if (phrase) out.push(phrase);
    }
    return out;
  }
  function begin(row) {
    reset();
    row.notice.textContent = '';
    document.dispatchEvent(new CustomEvent('pt:inicio-escuta', {detail:{origem:'ouvir-leitura'}}));
    for (const media of document.querySelectorAll('audio,video')) if (!media.paused) media.pause();
    const token = serial;
    playing = row;
    row.state = 'playing';
    row.play.textContent = 'Pausar';
    row.stop.hidden = false;
    function fail() {
      if (token !== serial) return;
      reset();
      row.notice.textContent = row.record ? 'Não foi possível reproduzir. A gravação também está na fonte.' : 'A leitura não está disponível neste dispositivo.';
    }
    if (row.record) {
      if (!row.audio) {
        row.audio = new Audio();
        row.audio.preload = 'none';
        row.audio.src = row.record[1];
      }
      row.audio.onended = () => { if (token === serial) reset(); };
      row.audio.onerror = fail;
      row.audio.play().catch(fail);
      return;
    }
    const speaker = voice();
    if (!speaker || !window.SpeechSynthesisUtterance) { fail(); return; }
    const lines = chunks(textFor(row.target));
    let index = 0;
    function next() {
      if (token !== serial) return;
      if (index >= lines.length) { reset(); return; }
      const utterance = new SpeechSynthesisUtterance(lines[index++]);
      utterance.lang = 'pt-PT';
      utterance.voice = speaker;
      utterance.onend = next;
      utterance.onerror = fail;
      row.utterance = utterance;
      speech.speak(utterance);
    }
    next();
  }
  function mount(target, record, before = target) {
    if (hosts.has(target) || !target.parentElement || target.closest('nav,form,footer,.pt-ouvir')) return;
    if (!record && !guidedFailed && (
      (target.matches('[data-voz-passagem]') && document.querySelector('script[data-leitura-voz]')) ||
      (guidedBook && target.matches('.texto-obra') && (!window.PTLeituraVoz || window.PTLeituraVoz.contem(target)))
    )) return;
    if (!record && (!voice() || !window.SpeechSynthesisUtterance)) return;
    if (target.closest('.jogo .cartao')?.querySelector('[data-rtp-leitura]')) return;
    const block = target.closest('article.passagem,.source,figure,.ler,.materia,.pagina-livro') || target.parentElement;
    if (!target.matches('.texto-obra') && block.querySelector('[data-rtp-leitura],audio,video')) return;
    if (target.textContent.trim().length < 25 && !record) return;
    const box = el('details'), summary = el('summary',record ? 'Ouvir gravação' : 'Ouvir o texto');
    const source = el('span',record ? record[0] : 'Voz do dispositivo · português de Portugal');
    const play = el('button',record ? 'Reproduzir' : 'Ler em voz alta'), stop = el('button','Parar'), notice = el('span');
    play.type = stop.type = 'button'; stop.hidden = true;
    box.className = 'pt-ouvir'; source.className = 'pt-ouvir-fonte';
    const panel = el('div'); panel.className = 'pt-ouvir-painel';
    const row = {target,record,play,stop,notice,box,state:'ready',audio:null};
    hosts.set(target,row);
    notice.setAttribute('role','status');
    panel.append(source,play,stop);
    if (record) {
      const link = el('a','Página da gravação'); link.href = record[2]; panel.append(link);
    }
    panel.append(notice); box.append(summary,panel); before.before(box);
    play.onclick = () => {
      if (row !== playing) { begin(row); return; }
      if (row.state === 'playing') {
        if (row.audio) row.audio.pause(); else speech.pause();
        row.state = 'paused'; play.textContent = 'Continuar';
      } else {
        row.state = 'playing'; play.textContent = 'Pausar';
        if (row.audio) row.audio.play().catch(() => { if (playing === row) { reset(); notice.textContent = 'Abre a ligação para ouvir a gravação.'; } });
        else speech.resume();
      }
    };
    stop.onclick = () => { if (playing === row) reset(); };
    box.addEventListener('toggle',() => { if (!box.open && row === playing) reset(); });
  }
  function recorded(node) {
    const head = node.textContent.trim().slice(0,320);
    if (/pic[\s-]*nic.{0,30}burg[u]?e[sz]as|piquenique.{0,30}burguesas/i.test(head)) return sources.cesario;
    if (/a europa jaz.{0,16}posta nos coto[vb]e[l]+os/i.test(head)) return sources.mensagem;
    return null;
  }
  function scan(root) {
    const page = location.pathname;
    if (root === document) {
      const fixed = [
        ['obras/ler/cesario/parte-2.html','#t52',sources.cesario],
        ['obras/ler/lusiadas/canto-5.html','#e88',sources.gama],
        ['obras/ler/mensagem/parte-1.html','#poema-1',sources.mensagem],
        ['obras/ler/perdicao/abertura.html','.texto-obra',sources.perdicao]
      ];
      for (const [path,selector,source] of fixed) {
        const node = page.endsWith('/'+path) && document.querySelector(selector);
        if (node) mount(node,source);
      }
    }
    const targets = root.matches?.(passages) ? [root] : [];
    targets.push(...root.querySelectorAll(passages));
    for (const node of targets) {
      if (node.parentElement.closest(passages) || hosts.has(node)) continue;
      // Na antologia a voz pode ler o capítulo inteiro; a gravação, apenas um poema.
      mount(node,recorded(node));
    }
  }
  function checkActive() {
    if (playing && (!playing.box.isConnected || !playing.box.getClientRects().length)) reset();
  }
  function ready() {
    document.addEventListener('pt:leitura-voz-pronta', () => scan(document), {once:true});
    scan(document);
    speech?.addEventListener('voiceschanged',() => scan(document));
    new MutationObserver(changes => {
      for (const change of changes) for (const n of change.addedNodes) {
        if (n.nodeType === 1 && !n.closest('.pt-ouvir,.pt-lapis,.pt-qr-mini,.pt-qr-dialog,svg')) scan(n);
      }
      checkActive();
    }).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','open']});
    document.addEventListener('play',e=>{ if (playing && e.target !== playing.audio) reset(); },true);
    document.addEventListener('pt:inicio-escuta',e=>{ if (e.detail?.origem !== 'ouvir-leitura') reset(); });
    document.addEventListener('visibilitychange',()=>{ if (document.hidden) reset(); });
    window.addEventListener('hashchange',reset);
    window.addEventListener('pagehide',reset);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',ready,{once:true});
  else ready();
})();
