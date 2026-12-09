/* Os intervalos apontam para o texto da edição. Nenhum verso é reescrito no documento. */
(() => {
  'use strict';
  if (window.PTLeituraVoz) return;
  const script = document.currentScript;
  const recordingsURL = script && new URL('leitura-gravacoes.json', script.src);
  let recordings;
  if (script && !document.querySelector('[data-leitura-voz-css]')) {
    const sheet = document.createElement('link');
    sheet.rel = 'stylesheet';
    sheet.href = new URL('leitura-voz.css', script.src).href;
    sheet.dataset.leituraVozCss = '';
    document.head.append(sheet);
  }
  const sourceSelector = '.pt-intro-unidade .pt-intro-excerto > blockquote,[data-voz-passagem]';
  const bookSelector = '.pagina-livro .texto-obra';
  const canonicalBook = /\/obras\/ler\/.+/.test(location.pathname);
  const skip = 'nav,aside,details,summary,form,figure:not(.pt-intro-excerto),figcaption,header,footer,button,input,textarea,select,script,style,svg,iframe,object,audio,video,sup,[hidden],[aria-hidden=true],[contenteditable=true],.rubrica,.fonte,.numero,.vn,.pn,.notas,.of-so-leitor,.pt-lapis,.pt-ouvir,.pt-voz,[data-gravacao-literaria],[data-rtp-leitura],h1,h2,h3,h4,h5,h6';
  const verseSelector = '.verso,.linha-poema,.vl,.v,.estrofe,.versos-camoes,.versos-fonte,pre';
  const blockSelector = 'p,div,section,blockquote,pre,li,.verso,.linha-poema,.vl,.v';
  const hosts = new WeakMap();
  const readers = new Set();
  let active = null;
  let highlightOwner = null;
  let generation = 0;
  let returnButton = null;

  function element(tag, text, cls) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  }
  function canonReadable(target) {
    if (!canonicalBook || !target.matches(bookSelector)) return false;
    if (target.querySelector('.verso,.linha-poema,.estrofe,.versos-camoes,blockquote,p[id^=p]')) return true;
    if (target.querySelector('iframe,object,.documento-prova,.edicao-exterior')) return false;
    if (/\/contemporaneos\/|\/vindel\.html$/.test(location.pathname)) return false;
    return [...target.querySelectorAll('p')].some(p =>
      !p.closest(skip) && p.textContent.trim().length > 45 && !p.querySelector('a:only-child'));
  }
  function belongs(target) {
    return target.matches(sourceSelector) || canonReadable(target);
  }
  const prefKey = 'pt-leitura-preferencias-v1';
  const defaults = {voice:'', rate:'1', phrasing:'natural'};
  const projection = /\/aula\/$/.test(location.pathname) || new URLSearchParams(location.search).get('projetar') === '1';
  function inClass() {
    return projection || document.documentElement.classList.contains('epi-projection') ||
      document.body.classList.contains('aula-projetada') || document.body.classList.contains('projected');
  }
  function preferences() {
    if (inClass()) return {...defaults};
    try {
      const saved = JSON.parse(localStorage.getItem(prefKey));
      if (!saved) return {...defaults};
      return {voice:typeof saved.voice === 'string' ? saved.voice : '',
        rate:['0.8','0.9','1','1.1','1.2'].includes(saved.rate) ? saved.rate : '1',
        phrasing:saved.phrasing === 'separate' ? 'separate' : 'natural'};
    }
    catch { return {...defaults}; }
  }
  function listVoices() {
    if (!window.speechSynthesis || typeof window.SpeechSynthesisUtterance !== 'function') return [];
    try { return speechSynthesis.getVoices().filter(v => /^pt(?:[-_]|$)/i.test(v.lang)).sort((a,b) =>
      voiceScore(b) - voiceScore(a) || a.name.localeCompare(b.name, 'pt')); }
    catch { return []; }
  }
  function voiceId(v) { return v.lang + '|' + (v.voiceURI || v.name); }
  function europe(v) { return /^pt[-_]pt(?:[-_]|$)/i.test(v.lang); }
  function enhanced(v) { return /natural|neural|premium|enhanced|aprimorad|melhorad/i.test(v.name); }
  function voiceScore(v) {
    return (v.localService ? 100 : 0) + (europe(v) ? 40 : 0) + (enhanced(v) ? 12 : 0) + (v.default ? 4 : 0);
  }
  function selectedVoice(row, voices = listVoices()) {
    const saved = voices.find(v => voiceId(v) === row.prefs.voice && (v.localService || row.remoteChoice === voiceId(v)));
    return saved || voices.find(v => v.localService) || null;
  }
  function voiceLabel(speaker, voices = []) {
    if (!speaker && voices.length) return 'Só há vozes em linha. Para ouvir, escolhe uma em «Voz e ritmo». O serviço dessa voz recebe o texto lido.';
    if (!speaker) return 'Sem voz portuguesa disponível neste navegador. Podes percorrer o texto e marcar as tuas pausas.';
    const tag = speaker.lang.toLowerCase().replace(/_/g, '-');
    const lang = tag.startsWith('pt-pt') ? 'português de Portugal' :
      tag.startsWith('pt-br') ? 'português do Brasil' : tag === 'pt' ? 'português' : speaker.lang;
    const missing = !europe(speaker) && !voices.some(europe) ? ' A voz de Portugal não está disponível.' : '';
    return 'Voz sintetizada · ' + lang + (speaker.name ? ' · ' + speaker.name : '') +
      (speaker.localService ? ' · no dispositivo.' : ' · em linha. O serviço da voz recebe o trecho que pedires para ouvir.') + missing;
  }
  function sentenceEnds(text) {
    const ends = [];
    for (const match of text.matchAll(/[.!?…]+[»”’"')\]]*(?=\s|$)/gu)) {
      const end = match.index + match[0].length;
      if (/(?:^|\s)(?:D|Dr|Dra|Sr|Sra|S|Sto|St|n|p|pp|art|cap)\.$/i.test(text.slice(0, end))) continue;
      ends.push(end);
    }
    if (ends.at(-1) !== text.length) ends.push(text.length);
    return ends;
  }
  function segments(target) {
    const result = [];
    let raw = '', pieces = [], verse = false, stanza = 0;
    function flush() {
      if (!pieces.length) return;
      let start = 0;
      for (const end of verse ? [raw.length] : sentenceEnds(raw)) {
        const slice = raw.slice(start, end);
        const trimmed = slice.trim();
        if (trimmed) {
          const a = start + slice.indexOf(trimmed);
          const b = a + trimmed.length;
          const first = pieces.find(part => part.start + part.node.length > a);
          const last = pieces.find(part => part.start < b && part.start + part.node.length >= b);
          if (first && last) {
            const range = document.createRange();
            range.setStart(first.node, a - first.start);
            range.setEnd(last.node, b - last.start);
            const parent = first.node.parentElement;
            const group = verse && (parent.closest('.estrofe,blockquote,.versos-camoes,.versos-fonte,pre') ||
              parent.closest('.verso,.v,.linha-poema,.vl')?.parentElement || parent);
            result.push({text:trimmed.replace(/\s+/gu, ' '), range, group, stanza});
          }
        }
        start = end;
      }
      raw = ''; pieces = []; verse = false;
    }
    function visit(node, inVerse) {
      if (node.nodeType === Node.TEXT_NODE) {
        if (node.length) {
          pieces.push({node, start:raw.length});
          raw += node.data;
          verse ||= inVerse;
        }
        return;
      }
      if (node.nodeType !== Node.ELEMENT_NODE || (node !== target && node.matches(skip))) return;
      if (node.tagName === 'BR') { if (!raw.trim()) stanza++; flush(); return; }
      const block = node !== target && node.matches(blockSelector);
      if (block) flush();
      const lines = inVerse || node.matches(verseSelector) ||
        (node.matches('blockquote,p') && !!node.querySelector(':scope > br'));
      for (const child of node.childNodes) visit(child, lines);
      if (block) flush();
    }
    visit(target, false);
    flush();
    return result;
  }
  function spokenText(text) {
    return text.replace(/\[(?:[.…\s]+)\]/gu, '…').replace(/[«»“”„"\[\]{}]/gu, '')
      .replace(/(^|\s)[—–]\s*/gu, '$1').replace(/\u00ad/gu, '').replace(/\s+/gu, ' ').trim();
  }
  // Mantém a oração inteira quando cabe no motor e prefere a pontuação nas restantes divisões.
  function utteranceParts(text) {
    const list = [];
    let offset = 0;
    while (text.length-offset > 205) {
      const sample = text.slice(offset,offset+205);
      const punctuation = [...sample.matchAll(/[,;:.!?…](?=\s)/gu)].map(m=>m.index+1);
      const cut = punctuation.filter(i=>i >= 65).at(-1) || sample.lastIndexOf(' ') || sample.length;
      const limit = cut > 0 ? cut : sample.length;
      list.push({offset, text:text.slice(offset,offset+limit)});
      offset += limit;
      while (text[offset] === ' ') offset++;
    }
    if (offset < text.length) list.push({offset,text:text.slice(offset)});
    return list;
  }
  function phrase(row, first, repeat) {
    const spans = [];
    let text = '', last = first;
    for (let i=first;i<row.lines.length;i++) {
      const line = row.lines[i];
      if (i !== first) {
        const prev = row.lines[i-1];
        if (repeat || row.prefs.phrasing !== 'natural' || row.afterMarks.has(i-1) || row.beforeMarks.has(i) ||
            !line.group || line.group !== prev.group || line.stanza !== prev.stanza ||
            /[.!?…][»"'’)]*$/u.test(prev.text) || text.length + line.text.length > 200) break;
      }
      const spoken = spokenText(line.text);
      if (text && spoken) text += ' ';
      spans.push({index:i,offset:text.length});
      text += spoken;
      last = i;
    }
    return {text, spans, last};
  }
  function clearHighlight() {
    window.CSS?.highlights?.delete('pt-voz-atual');
    highlightOwner?.fallback?.removeAttribute('data-voz-realce');
    if (highlightOwner) highlightOwner.fallback = null;
    highlightOwner = null;
  }
  function removeReturn() { returnButton?.remove(); returnButton = null; }
  function viewInBook(row) {
    if (!row.lines.length) return;
    highlight(row);
    const bounds = row.lines[row.index].range.getBoundingClientRect();
    window.scrollBy({top:bounds.top - window.innerHeight * .35, behavior:'instant'});
    removeReturn();
    returnButton = element('button', 'Voltar ao leitor', 'pt-voz-voltar');
    returnButton.type = 'button';
    returnButton.onclick = () => {
      removeReturn();
      row.box.scrollIntoView({block:'center', behavior:'instant'});
      row.main.disabled ? row.select.focus({preventScroll:true}) : row.main.focus({preventScroll:true});
    };
    document.body.append(returnButton);
    returnButton.focus({preventScroll:true});
  }
  function highlight(row, end = row.index) {
    clearHighlight();
    const line = row.lines[row.index];
    if (!line || !row.box.open) return;
    highlightOwner = row;
    if (window.CSS?.highlights && typeof window.Highlight === 'function') {
      const ranges = row.lines.slice(row.index,end+1).map(l=>l.range);
      CSS.highlights.set('pt-voz-atual', new Highlight(...ranges));
    } else {
      const node = line.range.startContainer.parentElement;
      row.fallback = node.closest('blockquote,.verso,.linha-poema,.vl,p') || row.target;
      row.fallback.setAttribute('data-voz-realce', '');
    }
  }
  function stop(message = '') {
    generation++;
    const row = active;
    active = null;
    if (!row) return;
    row.state = 'ready';
    row.utterance = null;
    row.next = null;
    if (window.speechSynthesis) {
      try { speechSynthesis.cancel(); } catch {}
    }
    row.notice.textContent = message;
    render(row);
  }
  function render(row) {
    if (!row.lines.length) return;
    const voices = listVoices();
    const speaker = selectedVoice(row, voices);
    const signature = voices.map(voiceId).join('\n');
    if (signature !== row.voiceSignature) {
      row.voiceSignature = signature;
      const placeholder = new Option(voices.some(v=>v.localService) ? 'Escolha automática no dispositivo' :
        voices.length ? 'Escolher uma voz em linha' : 'Sem voz portuguesa', '');
      row.voices.replaceChildren(placeholder);
      for (const v of voices) {
        const label = v.name + ' · ' + v.lang + (v.localService ? ' · local' : ' · em linha');
        row.voices.append(new Option(label, voiceId(v)));
      }
    }
    row.voices.value = row.prefs.voice && speaker && voiceId(speaker) === row.prefs.voice ? row.prefs.voice : '';
    row.voices.disabled = !voices.length;
    row.sample.disabled = !speaker;
    row.sample.textContent = row.state === 'sample' ? 'Parar amostra' : 'Ouvir amostra';
    row.rate.value = row.prefs.rate;
    row.phrasing.value = row.prefs.phrasing;
    const n = row.index;
    row.select.value = String(n);
    row.current.textContent = row.lines[n].text;
    row.before.checked = row.beforeMarks.has(n);
    row.after.checked = row.afterMarks.has(n);
    row.prev.disabled = n === 0;
    row.nextButton.disabled = n === row.lines.length - 1;
    row.main.disabled = row.again.disabled = !speaker;
    row.end.disabled = row !== active;
    row.main.textContent = {speaking:'Pausar', manual:'Continuar', marked:'Continuar', done:'Ler de novo'}[row.state] || 'Ler em voz alta';
    row.credit.textContent = voiceLabel(speaker, voices);
  }
  function show(row, index) {
    if (row.lines.length && !row.lines[index]?.range.startContainer.isConnected) build(row);
    index = Math.min(index, row.lines.length - 1);
    row.index = index;
    render(row);
    highlight(row);
  }
  function notifyStart() {
    document.dispatchEvent(new CustomEvent('pt:inicio-escuta', {detail:{origem:'leitura-voz'}}));
    for (const node of document.querySelectorAll('audio,video')) if (!node.paused) node.pause();
  }
  function example(row) {
    if (active === row && row.state === 'sample') { stop('Amostra terminada.'); return; }
    const speaker = selectedVoice(row);
    if (!speaker) return;
    stop(); notifyStart();
    const token = ++generation;
    active = row; row.state = 'sample';
    const utterance = new SpeechSynthesisUtterance('A quem se dirige esta voz? Ouve a pergunta e repara na última palavra.');
    row.utterance = utterance;
    utterance.voice = speaker; utterance.lang = speaker.lang; utterance.rate = Number(row.prefs.rate);
    utterance.onend = () => { if (token === generation) stop('Amostra terminada.'); };
    utterance.onerror = () => { if (token === generation) stop('A amostra não está disponível nesta voz. Escolhe outra voz.'); };
    row.notice.textContent = 'A ouvir a amostra.';
    render(row);
    try { if (speechSynthesis.paused) speechSynthesis.resume(); speechSynthesis.speak(utterance); }
    catch { stop('Não foi possível iniciar a amostra.'); }
  }
  function say(row, index, ignoreBefore, repeat) {
    const speaker = selectedVoice(row);
    if (!speaker) { stop(voiceLabel(null)); return; }
    const token = ++generation;
    active = row;
    show(row, index);
    if (!ignoreBefore && row.beforeMarks.has(index)) {
      row.state = 'marked'; row.next = index;
      row.notice.textContent = 'Pausa antes do trecho ' + (index + 1) + '.';
      render(row); return;
    }
    row.state = 'speaking'; row.next = null;
    row.notice.textContent = '';
    render(row);
    const spoken = phrase(row,index,repeat);
    const parts = utteranceParts(spoken.text);
    if (spoken.last !== index) {
      highlight(row,spoken.last);
      row.current.textContent = row.lines.slice(index,spoken.last+1).map(l=>l.text).join(' ');
    }
    let part = 0;
    function speakPart() {
      if (token !== generation || active !== row) return;
      if (part < parts.length) {
        const portion = parts[part++];
        const utterance = new SpeechSynthesisUtterance(portion.text);
        utterance.voice = speaker; utterance.lang = speaker.lang; utterance.rate = Number(row.prefs.rate);
        row.utterance = utterance;
        utterance.onboundary = event => {
          if (token !== generation || active !== row || event.name !== 'word') return;
          const current = spoken.spans.filter(s => s.offset <= portion.offset + event.charIndex).at(-1);
          if (current && (row.index !== current.index || row.current.textContent !== row.lines[current.index].text)) show(row,current.index);
        };
        utterance.onend = speakPart;
        utterance.onerror = () => {
          if (token === generation) stop('A voz foi interrompida. Podes voltar a ler este trecho.');
        };
        try { speechSynthesis.speak(utterance); }
        catch { stop('Não foi possível iniciar a voz neste dispositivo.'); }
        return;
      }
      row.utterance = null;
      if (row.index !== spoken.last) show(row,spoken.last);
      index = spoken.last;
      if (repeat || row.afterMarks.has(index)) {
        row.state = 'marked'; row.next = index + 1;
        row.notice.textContent = repeat ? 'Trecho repetido.' : 'Pausa depois do trecho ' + (index + 1) + '.';
        if (row.next === row.lines.length) { row.state = 'done'; active = null; }
        render(row);
      } else if (index + 1 < row.lines.length) say(row, index + 1, false, false);
      else {
        row.state = 'done'; active = null;
        row.notice.textContent = 'Chegaste ao fim da passagem.';
        render(row);
      }
    }
    speakPart();
  }
  function start(row, repeat = false) {
    if (active === row && !repeat && row.state === 'speaking') {
      try { speechSynthesis.pause(); row.state = 'manual'; row.notice.textContent = 'Leitura em pausa.'; }
      catch { stop('Leitura interrompida.'); }
      render(row); return;
    }
    if (active === row && !repeat && row.state === 'manual') {
      try { speechSynthesis.resume(); row.state = 'speaking'; row.notice.textContent = ''; }
      catch { stop('Podes recomeçar neste trecho.'); }
      render(row); return;
    }
    const from = !repeat && row.state === 'marked' ? row.next :
      (!repeat && row.state === 'done' ? 0 : row.index);
    const passed = repeat || row.state === 'marked';
    stop();
    notifyStart();
    // Cancelar uma leitura pausada pode deixar o motor global suspenso.
    if (window.speechSynthesis?.paused) speechSynthesis.resume();
    say(row, from, passed, repeat);
  }
  function navigate(row, index) {
    row.audio?.pause();
    stop();
    row.state = 'ready'; row.next = null; row.notice.textContent = '';
    show(row, index);
  }
  function optionLabel(row, index) {
    const text = row.lines[index].text;
    const before = row.beforeMarks.has(index), after = row.afterMarks.has(index);
    const pauses = before && after ? ' · pausa antes e depois' : before ? ' · pausa antes' : after ? ' · pausa depois' : '';
    return (index + 1) + pauses + ' · ' + (text.length > 64 ? text.slice(0, 61) + '…' : text);
  }
  function configure(row) {
    const prefs = row.prefs;
    const settings = element('details', '', 'pt-voz-opcoes');
    settings.append(element('summary', 'Voz e ritmo'));
    const fields = element('div','','pt-voz-parametros');
    function select(label, entries, key) {
      const field = element('label',label,'pt-voz-campo'), input = element('select');
      entries.forEach(([value,text])=>input.append(new Option(text,value)));
      input.addEventListener('change',() => {
        stop();
        prefs[key] = input.value;
        if (key === 'voice') row.remoteChoice = input.value;
        save(); render(row);
        row.notice.textContent = key === 'voice' ? 'Podes comparar esta voz com a amostra.' : 'Opção de leitura aplicada.';
      });
      field.append(input); fields.append(field); return input;
    }
    row.voices = select('Voz de leitura', [], 'voice');
    row.rate = select('Velocidade', [['0.8','0,8 ×'],['0.9','0,9 ×'],['1','1 ×'],['1.1','1,1 ×'],['1.2','1,2 ×']], 'rate');
    row.phrasing = select('Pausas na leitura', [
      ['natural','Seguir a frase, mesmo entre versos'], ['separate','Separar cada frase ou verso']
    ], 'phrasing');
    const control = element('div','','pt-voz-botoes');
    row.sample = element('button','Ouvir amostra'); row.sample.type = 'button'; row.sample.onclick = () => example(row);
    control.append(row.sample);
    let remember = null;
    function save() {
      if (inClass() || !remember?.checked) return;
      try {
        const v = listVoices().find(v=>voiceId(v) === prefs.voice);
        localStorage.setItem(prefKey, JSON.stringify({...prefs,voice:v?.localService ? prefs.voice : ''}));
      } catch {}
    }
    if (!inClass()) {
      const l = element('label','','pt-voz-lembrar');
      remember = element('input'); remember.type = 'checkbox';
      try { remember.checked = !!localStorage.getItem(prefKey); } catch {}
      l.append(remember,document.createTextNode('Lembrar neste dispositivo'));
      remember.onchange = () => {
        if (remember.checked) save();
        else { try { localStorage.removeItem(prefKey); } catch {} }
      };
      control.append(l);
    }
    const detail = element('p','A amostra usa sempre a mesma frase para poderes comparar as vozes. As paragens que marcaste têm prioridade.','pt-voz-ajuda');
    settings.append(fields,control,detail);
    return settings;
  }
  function recordingsFor(row) {
    if (row.recordingsLoaded || !recordingsURL) return;
    row.recordingsLoaded = true;
    recordings ||= fetch(recordingsURL).then(r=>r.ok ? r.json() : []).catch(()=>[]);
    recordings.then(all => {
      if (!Array.isArray(all) || !row.box.isConnected) return;
      const module = location.pathname.match(/\/(m[1-9])\/estudo\//)?.[1];
      const unit = row.target.closest('.pt-intro-unidade')?.id.match(/^(u\d+)/)?.[1];
      const projectedUnit = row.target.closest('.vista-aula')?.id.match(/^(u\d+)/)?.[1];
      const spoken = text => text.replace(/[«»“”"'.,!?;:()]/gu,'').replace(/\s+/gu,' ').trim().toLocaleLowerCase('pt');
      const excerpt = projectedUnit ? spoken(row.target.textContent) : '';
      const path = location.pathname.split('/obras/ler/')[1];
      const record = all.find(r =>
        (module && unit && r.unidades.includes(module+'-'+unit)) ||
        (module && projectedUnit && r.unidades.includes(module+'-'+projectedUnit) && r.chaves?.some(k=>excerpt.includes(spoken(k)))) ||
        (canonicalBook && r.livros.some(book => {
          if (book.endsWith('/')) return path?.startsWith(book);
          const [page,fragment] = book.split('#');
          return path === page && (!fragment || !!row.target.querySelector('#'+CSS.escape(fragment)));
        })));
      if (!record) return;
      const section = element('section','','pt-voz-gravacao');
      section.append(element('p','Gravação humana','pt-voz-tipo'),element('strong',record.titulo),
        element('p',record.credito,'pt-voz-credito'),element('p',record.escuta));
      const actions = element('div','','pt-voz-botoes');
      if (record.audio) {
        const start = element('button','Ouvir gravação'); start.type = 'button';
        start.onclick = () => {
          stop(); notifyStart();
          const player = element('audio'); player.controls = true; player.preload = 'none';
          player.setAttribute('aria-label',record.titulo+' · '+record.credito);
          player.src = record.audio; row.audio = player;
          player.onplay = () => {
            document.dispatchEvent(new CustomEvent('pt:inicio-escuta',{detail:{origem:'gravacao-leitura',player}}));
            for (const other of document.querySelectorAll('audio,video')) if (other !== player && !other.paused) other.pause();
          };
          player.onerror = () => { row.notice.textContent = 'A gravação também está disponível na página da edição.'; };
          start.replaceWith(player); player.focus();
          player.play().catch(()=>{ row.notice.textContent = 'Usa o leitor de áudio ou abre a página da gravação.'; });
        };
        actions.append(start);
      }
      const link = element('a',record.audio ? 'Página da gravação' : 'Ouvir na fonte');
      link.href = record.fonte;
      actions.append(link); section.append(actions);
      row.panel.prepend(section);
    });
  }
  function rememberBreaks(row) {
    if (!row.storageKey || inClass()) return;
    try {
      if (!row.beforeMarks.size && !row.afterMarks.size) sessionStorage.removeItem(row.storageKey);
      else sessionStorage.setItem(row.storageKey, JSON.stringify([[...row.beforeMarks],[...row.afterMarks]]));
    } catch {}
  }
  function restoreBreaks(row) {
    if (inClass() || row.target.hasAttribute('data-voz-passagem')) return;
    let fingerprint = 2166136261;
    for (const {text} of row.lines) {
      for (let i=0; i<text.length; i++) fingerprint = Math.imul(fingerprint ^ text.charCodeAt(i),16777619);
    }
    const section = row.target.closest('[id]')?.id || '';
    row.storageKey = 'pt-voz-pausas:' + location.pathname + ':' + section + ':' + (fingerprint >>> 0);
    try {
      const saved = JSON.parse(sessionStorage.getItem(row.storageKey));
      if (!Array.isArray(saved) || saved.length !== 2) return;
      const sets = [row.beforeMarks,row.afterMarks];
      saved.forEach((list,k) => {
        if (Array.isArray(list)) list.forEach(i => {
          if (Number.isInteger(i) && i>=0 && i<row.lines.length) sets[k].add(i);
        });
      });
    } catch {}
  }
  function build(row) {
    row.lines = segments(row.target);
    if (!row.lines.length) { row.box.hidden = true; return; }
    if (!row.initialized) restoreBreaks(row);
    const options = document.createDocumentFragment();
    row.lines.forEach((_, i) => {
      const op = element('option', optionLabel(row, i));
      op.value = String(i);
      options.append(op);
    });
    row.select.replaceChildren(options);
    row.index = Math.min(row.index, row.lines.length - 1);
    if (!row.initialized && canonicalBook) {
      let hash;
      try { hash = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch {}
      if (hash && row.target.contains(hash) && hash !== row.target) {
        const index = row.lines.findIndex(({range}) => hash.contains(range.startContainer) ||
          Boolean(hash.compareDocumentPosition(range.startContainer) & Node.DOCUMENT_POSITION_FOLLOWING));
        if (index >= 0) row.index = index;
      }
    }
    row.initialized = true;
    render(row);
  }
  function mount(target) {
    if (hosts.has(target) || !belongs(target)) return;
    const row = {target, lines:[], index:0, state:'ready', beforeMarks:new Set(), afterMarks:new Set(),prefs:preferences()};
    hosts.set(target, row); readers.add(row);
    const box = row.box = element('details', '', 'pt-voz');
    const summary = element('summary', 'Ouvir e acompanhar o texto');
    const panel = row.panel = element('div', '', 'pt-voz-painel');
    const top = element('div', '', 'pt-voz-topo');
    const label = element('label', 'Trecho', 'pt-voz-campo');
    row.select = element('select','','pt-voz-trechos'); label.append(row.select); top.append(label);
    row.credit = element('p', '', 'pt-voz-fonte');
    row.current = element('p', '', 'pt-voz-linha');
    const actions = element('div', '', 'pt-voz-botoes');
    function button(label, fn, cls) {
      const b = element('button', label, cls); b.type = 'button';
      b.addEventListener('click', fn); actions.append(b);
      return b;
    }
    row.main = button('Ler em voz alta', () => start(row), 'pt-voz-principal');
    row.again = button('Repetir trecho', () => start(row, true));
    row.end = button('Parar', () => stop('Leitura terminada.'));
    row.prev = button('Anterior', () => navigate(row, row.index - 1));
    row.nextButton = button('Seguinte', () => navigate(row, row.index + 1));
    if (target.matches(bookSelector)) button('Ver no texto', () => viewInBook(row));
    const stops = element('fieldset', '', 'pt-voz-paragens');
    stops.append(element('legend', 'Paragens neste trecho'));
    function mark(label, set) {
      const l = element('label'), c = element('input');
      c.type = 'checkbox'; l.append(c, document.createTextNode(label)); stops.append(l);
      c.addEventListener('change', () => {
        if (row === active && row.state === 'speaking') stop();
        if (c.checked) set.add(row.index); else set.delete(row.index);
        row.select.options[row.index].textContent = optionLabel(row, row.index);
        rememberBreaks(row);
        row.notice.textContent = (c.checked ? 'Pausa marcada ' : 'Pausa retirada ') +
          label.toLowerCase() + ' do trecho ' + (row.index + 1) + '.';
      });
      return c;
    }
    row.before = mark('Antes', row.beforeMarks); row.after = mark('Depois', row.afterMarks);
    row.notice = element('p', '', 'pt-voz-estado'); row.notice.setAttribute('role','status');
    row.settings = configure(row);
    panel.append(top, row.current, actions, stops, row.credit, row.settings, row.notice);
    box.append(summary, panel);
    const figure = target.closest('figure.pt-intro-excerto');
    if (figure) figure.after(box);
    else if (target.matches(bookSelector)) target.before(box);
    else (target.closest('figure') || target).after(box);
    box.addEventListener('toggle', () => {
      if (box.open) {
        if (!row.lines.length) build(row);
        else render(row);
        recordingsFor(row);
        if (active && active !== row) stop();
        for (const other of readers) if (other !== row) other.audio?.pause();
        if (row.lines.length) highlight(row);
      } else {
        if (active === row) stop();
        row.audio?.pause();
        if (highlightOwner === row) clearHighlight();
        removeReturn();
      }
    });
    row.select.addEventListener('change', () => navigate(row, Number(row.select.value)));
    if (canonicalBook && new URLSearchParams(location.search).get('ouvir') === '1') {
      box.open = true;
      const locate = () => requestAnimationFrame(() => { if (box.open) box.scrollIntoView({block:'start'}); });
      if (document.readyState === 'complete') locate();
      else window.addEventListener('load',locate,{once:true});
    }
  }
  function resetView(event) {
    const playing = event?.detail?.player || (event?.type === 'play' ? event.target : null);
    for (const reader of readers) if (reader.audio && reader.audio !== playing) reader.audio.pause();
    stop(); clearHighlight(); removeReturn();
  }
  function ready() {
    const selectors = sourceSelector + (canonicalBook ? ',' + bookSelector : '');
    document.querySelectorAll(selectors).forEach(mount);
    window.PTLeituraVoz = {contem:belongs};
    document.dispatchEvent(new Event('pt:leitura-voz-pronta'));
    window.speechSynthesis?.addEventListener?.('voiceschanged', () => {
      for (const row of readers) if (row.box.open) render(row);
    });
    document.addEventListener('pt:inicio-escuta', event => {
      if (event.detail?.origem !== 'leitura-voz') resetView(event);
    });
    document.addEventListener('play', resetView, true);
    document.addEventListener('click', event => {
      if (event.target.closest?.('[data-rtp-load],[data-yt-abrir],.pt-tempo-amostra,.pt-tempo-principal')) resetView();
    }, true);
    document.addEventListener('visibilitychange', () => { if (document.hidden) resetView(); });
    window.addEventListener('hashchange', resetView);
    window.addEventListener('pagehide', resetView);
    new MutationObserver(() => {
      if (active && (!active.target.isConnected || !active.target.getClientRects().length)) resetView();
      for (const row of readers) {
        if (row.audio && !row.audio.paused && (!row.target.isConnected || !row.target.getClientRects().length)) row.audio.pause();
      }
    }).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','open','class']});
  }
  window.PTLeituraVoz = {contem:belongs};
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready, {once:true});
  else ready();
})();
