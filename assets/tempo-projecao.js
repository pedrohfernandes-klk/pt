/* Relógio da sala. O instante de fim mantém a contagem certa em separadores suspensos. */
(() => {
  'use strict';
  const script = document.currentScript;
  const url = new URL(location.href);
  const lab=/\/exame\/laboratorio\/(?:index\.html)?$/.test(url.pathname);
  const learnerView=/\/aula\/(?:index\.html)?$/.test(url.pathname) && url.searchParams.get('leitura')==='1';
  const classroom=/\/(?:projetar|aula|diapositivos|painel-m[1-9]-f\d+)\/(?:index\.html)?$/.test(url.pathname);
  const projection=!lab && (url.searchParams.get('projetar')==='1' || (classroom && !learnerView));
  if (self !== top || !script) return;
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = new URL('tempo-projecao.css', script.src);
  let configure;

  function install() {
    if (document.querySelector('.pt-tempo-atalho')) return;
    document.head.append(css);
    const vignette=document.createElement('script');
    vignette.src=new URL('tempo-vinheta.js',script.src);
    document.head.append(vignette);
    const mini = document.createElement('button');
    mini.type = 'button';
    mini.className = 'pt-tempo-atalho';
    mini.title = 'Abrir o relógio de projeção';
    mini.setAttribute('aria-haspopup', 'dialog');
    mini.innerHTML = '<span class="pt-tempo-icone" aria-hidden="true"></span><span>Tempo</span><strong hidden></strong>';
    const dialog = document.createElement('dialog');
    dialog.className = 'pt-tempo-palco';
    dialog.setAttribute('aria-labelledby','pt-tempo-titulo');
    dialog.innerHTML = `
      <div class="pt-tempo-superficie">
        <header><h2 id="pt-tempo-titulo">Tempo de trabalho</h2><button type="button" class="pt-tempo-voltar">Voltar à aula</button></header>
        <div class="pt-tempo-face">
          <p class="pt-tempo-estado" role="status"></p>
          <div class="pt-tempo-digitos" role="timer" aria-live="off">05:00</div>
          <div class="pt-tempo-linha" aria-hidden="true"><i></i></div>
        </div>
        <div class="pt-tempo-comandos">
          <div class="pt-tempo-transporte">
            <button type="button" class="pt-tempo-principal">Iniciar</button>
            <button type="button" class="pt-tempo-repor" hidden>Recomeçar</button>
          </div>
          <div class="pt-tempo-ajustes">
            <fieldset class="pt-tempo-duracao"><legend>Duração</legend>
              <div class="pt-tempo-lote">
                <button type="button" data-minutos="3">3 min</button><button type="button" data-minutos="5">5 min</button><button type="button" data-minutos="10">10 min</button>
                <button type="button" class="pt-tempo-personalizar" aria-expanded="false">Outra</button>
              </div>
              <form class="pt-tempo-form" hidden>
                <label>Min<input type="number" min="0" max="180" step="1" value="5" required></label>
                <label>Seg<input type="number" min="0" max="59" step="1" value="0" required></label>
                <button type="submit">Aplicar</button>
              </form>
            </fieldset>
            <fieldset class="pt-tempo-audio"><legend>Som</legend>
              <div class="pt-tempo-lote">
                <button type="button" class="pt-tempo-sinais" aria-pressed="true" title="Sinais ao iniciar, a dez segundos do fim e ao terminar">Sinais</button>
                <label>Ambiente<select><option value="off">Desligado</option><option value="rain">Chuva</option><option value="sea">Mar</option></select></label>
                <label class="pt-tempo-volume">Volume<input type="range" min="0" max="100" step="5" value="35"></label>
              </div>
            </fieldset>
          </div>
        </div>
      </div>`;
    const toolbar=document.querySelector('.projection-toolbar');
    if(toolbar) toolbar.insertBefore(mini,toolbar.querySelector('#fullscreen'));
    else document.body.append(mini);
    document.body.append(dialog);
    // Nas lições projetadas, o atalho fica acima dos comandos de navegação do cartão.
    let positionFrame=0;
    function placeMini() {
      positionFrame=0;
      if(toolbar || mini.hidden || dialog.open)return;
      let overlap=0;
      for (const footer of document.querySelectorAll('.casca-acoes,.passos-aula,.phase-actions')) {
        const rect=footer.getBoundingClientRect();
        if(rect.height && rect.top>innerHeight*.55 && rect.top<innerHeight && rect.bottom>=innerHeight-2)
          overlap=Math.max(overlap,innerHeight-rect.top);
      }
      mini.style.setProperty('--tempo-rodape',overlap+'px');
    }
    function scheduleMini() { if(!positionFrame)positionFrame=requestAnimationFrame(placeMini); }
    if (!toolbar) {
      window.addEventListener('resize',scheduleMini);
      window.addEventListener('hashchange',scheduleMini);
      document.addEventListener('click',scheduleMini,true);
      document.addEventListener('scroll',scheduleMini,{capture:true,passive:true});
      window.addEventListener('load',scheduleMini);
      scheduleMini();
    }
    const $ = sel => dialog.querySelector(sel);
    const form = $('.pt-tempo-form');
    const [minutes,seconds] = form.querySelectorAll('input');
    const personal = $('.pt-tempo-personalizar');
    const presetButtons = [...dialog.querySelectorAll('[data-minutos]')];
    const primary = $('.pt-tempo-principal'), reset = $('.pt-tempo-repor');
    const elapsed = $('.pt-tempo-digitos'), bar = $('.pt-tempo-linha i');
    const signals = $('.pt-tempo-sinais'), ambience = $('select'), volume = $('input[type=range]');
    const storage = 'pt-tempo-projecao-v1';
    let total = 300000, remaining = total, end = 0, mode = 'ready', warned = false, midway = false, interval = 0, clearSignal = 0;
    let useSignals = true, scene = 'off', level = 35, audio = null, master = null, bed = null;
    function save() {
      try { sessionStorage.setItem(storage, JSON.stringify({total,remaining,end,mode,warned,midway,useSignals,scene,level})); } catch {}
    }
    try {
      const state = JSON.parse(sessionStorage.getItem(storage));
      if (state && Number.isFinite(state.total) && state.total >= 1000 && state.total <= 10800000) {
        total=state.total;
        mode=['running','paused','done'].includes(state.mode) ? state.mode : 'ready';
        end=Number(state.end)||0;
        remaining=Math.max(0,Math.min(total,Number(state.remaining)||0));
        if (mode==='running') remaining=Math.max(0,Math.min(total,end-Date.now()));
        if (mode==='running' && !remaining) mode='done';
        if (mode==='ready') remaining=total;
        warned=state.warned===true || (mode==='running' && remaining<=10000);
        midway=state.midway===true || (mode==='running' && remaining<=total/2);
        useSignals=state.useSignals!==false;
        scene=['rain','sea'].includes(state.scene)?state.scene:'off';
        level=Number.isFinite(state.level)?Math.max(0,Math.min(100,state.level)):35;
      }
    } catch {}
    ambience.value=scene; volume.value=level;

    // O contexto é criado num gesto do professor. Fontes de ambiente são locais e distintas dos sinais.
    function unlock() {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio || (!useSignals && scene==='off')) return;
      try {
        if (!audio) {
          audio=new Audio(); master=audio.createGain(); master.gain.value=level/100; master.connect(audio.destination);
        }
        if (audio.state==='suspended') audio.resume().catch(()=>{});
      } catch { audio=null; master=null; }
    }
    function cue(kind) {
      clearTimeout(clearSignal);
      mini.dataset.sinal=dialog.dataset.sinal=kind;
      const marco={start:'inicio',half:'meio',near:'final',end:'fim'}[kind];
      dialog.dispatchEvent(new CustomEvent('pt:marco-tempo',{bubbles:true,detail:{marco}}));
      clearSignal=setTimeout(()=>{delete dialog.dataset.sinal;delete mini.dataset.sinal;},800);
      if (!useSignals || !audio || audio.state==='closed' || !master) return;
      const notes = kind==='end' ? [523.25,659.25,783.99] : kind==='near' ? [659.25,523.25] : kind==='half' ? [493.88] : [392,523.25];
      notes.forEach((hz,index)=>{
        const t=audio.currentTime+.02+index*(kind==='end'?.20:.13);
        const tone=audio.createOscillator(), envelope=audio.createGain();
        tone.type='sine'; tone.frequency.value=hz;
        envelope.gain.setValueAtTime(.0001,t); envelope.gain.exponentialRampToValueAtTime(.24,t+.018);
        envelope.gain.exponentialRampToValueAtTime(.0001,t+.48);
        tone.connect(envelope).connect(master); tone.start(t); tone.stop(t+.5);
        tone.onended=()=>{tone.disconnect();envelope.disconnect();};
      });
    }
    function fadeBed() {
      if (!bed || !audio) return;
      const old=bed; bed=null;
      const t=audio.currentTime;
      old.bus.gain.cancelScheduledValues(t);
      old.bus.gain.setTargetAtTime(0,t,.10);
      for (const source of old.sources) source.stop(t+.55);
      old.sources[0].addEventListener('ended',()=>old.nodes.forEach(node=>node.disconnect()),{once:true});
    }
    function playBed() {
      fadeBed();
      if (!audio || !master || scene==='off' || mode!=='running') return;
      const bus=audio.createGain();
      bus.gain.value=0;bus.connect(master);
      const sources=[],nodes=[bus];
      const ocean=scene==='sea';
      for (let layer=0;layer<2;layer++) {
        const sampleRate=audio.sampleRate;
        const frames=Math.floor(sampleRate*(5.3+layer*2.7));
        const data=audio.createBuffer(1,frames,sampleRate);
        const channel=data.getChannelData(0);
        let brown=0,drop=0;
        for (let i=0;i<frames;i++) {
          const white=Math.random()*2-1;
          brown=(brown+.025*white)/1.025;
          if (!ocean && Math.random()<.00033) drop=.55+Math.random()*.45;
          drop*=.996;
          channel[i]=ocean ? brown*3.2+white*.12 : white*(.21+drop*.52)+brown*.58;
        }
        const source=audio.createBufferSource(), filter=audio.createBiquadFilter(), swell=audio.createGain();
        source.buffer=data;source.loop=true;
        filter.type=ocean?'lowpass':layer?'highpass':'lowpass';
        filter.frequency.value=ocean?900+layer*800:layer?2150:3400;
        filter.Q.value=.5;
        swell.gain.value=ocean?.47:.52;
        const lfo=audio.createOscillator(), amount=audio.createGain();
        lfo.frequency.value=ocean?.091+layer*.061:.17+layer*.10;
        amount.gain.value=ocean?.42:.13;
        lfo.connect(amount).connect(swell.gain);
        const pan=audio.createStereoPanner?.();
        source.connect(filter).connect(swell);
        if (pan) {pan.pan.value=layer?.43:-.43;swell.connect(pan).connect(bus);nodes.push(pan);} else swell.connect(bus);
        lfo.start();source.start(0,layer*.7);
        sources.push(source,lfo);nodes.push(source,lfo,amount,filter,swell);
      }
      bus.gain.setTargetAtTime(ocean?.72:.42,audio.currentTime,.32);
      bed={bus,nodes,sources};
    }
    const clockText = ms => {
      const s=Math.ceil(ms/1000);
      return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
    };
    function render() {
      const display=clockText(remaining), near=mode==='running' && remaining<=10000;
      if (elapsed.textContent!==display) elapsed.textContent=display;
      const badge=mini.querySelector('strong');
      if (badge.textContent!==display) badge.textContent=display;
      badge.hidden=mode==='ready';
      mini.dataset.estado=dialog.dataset.estado=near?'near':mode;
      bar.style.transform='scaleX('+remaining/total+')';
      const state = {ready:'Preparado',running:near?'Últimos segundos':'A contar',paused:'Em pausa',done:'Tempo terminado'}[mode];
      if ($('.pt-tempo-estado').textContent!==state) $('.pt-tempo-estado').textContent=state;
      const action={ready:'Iniciar',running:'Pausa',paused:'Retomar',done:'Iniciar de novo'}[mode];
      if (primary.textContent!==action) primary.textContent=action;
      reset.hidden=mode==='ready' || mode==='done';
      signals.setAttribute('aria-pressed',String(useSignals));
      $('.pt-tempo-duracao').disabled=mode==='running';
      presetButtons.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.minutos*60000===total)));
    }
    function tick() {
      if (mode!=='running') return;
      remaining=Math.max(0,end-Date.now());
      if (!remaining) {
        mode='done';clearInterval(interval);interval=0;fadeBed();cue('end');save();
      } else if (!warned && remaining<=10000) {
        warned=true;cue('near');save();
      } else if (!midway && total>=180000 && remaining<=total/2 && remaining>10000) {
        midway=true;cue('half');save();
      }
      render();
    }
    function prepare(ms) {
      clearInterval(interval);interval=0;fadeBed();
      total=remaining=ms;end=0;mode='ready';warned=false;midway=false;
      clearTimeout(clearSignal);delete dialog.dataset.sinal;delete mini.dataset.sinal;
      render();save();
    }
    primary.onclick=()=>{
      if (mode==='running') {
        tick();if (mode==='done') return;
        mode='paused';clearInterval(interval);interval=0;fadeBed();
      } else {
        unlock();if (mode==='done') {remaining=total;midway=false;}
        warned=remaining<=10000 || (mode==='paused' && warned);
        mode='running';end=Date.now()+remaining;
        form.hidden=true;personal.setAttribute('aria-expanded','false');
        cue('start');playBed();interval=setInterval(tick,200);
      }
      render();save();
    };
    reset.onclick=()=>{prepare(total);primary.focus();};
    personal.onclick=()=>{
      form.hidden=!form.hidden;personal.setAttribute('aria-expanded',String(!form.hidden));
      if (!form.hidden) {
        minutes.value=Math.floor(total/60000);seconds.value=Math.floor(total/1000)%60;
        seconds.setCustomValidity('');minutes.focus();
      }
    };
    form.oninput=()=>seconds.setCustomValidity('');
    form.onsubmit=e=>{
      e.preventDefault();
      const ms=(+minutes.value*60 + +seconds.value)*1000;
      if (ms<1000 || ms>10800000) {seconds.setCustomValidity('Escolhe entre um segundo e 180 minutos.');seconds.reportValidity();return;}
      prepare(ms);form.hidden=true;personal.setAttribute('aria-expanded','false');primary.focus();
    };
    for (const b of presetButtons) b.onclick=()=>{
      prepare(+b.dataset.minutos*60000); form.hidden=true;personal.setAttribute('aria-expanded','false');
    };
    signals.onclick=()=>{useSignals=!useSignals;if(mode==='running' && useSignals)unlock();render();save();};
    ambience.onchange=()=>{scene=ambience.value;if(mode==='running'){unlock();playBed();}save();};
    volume.oninput=()=>{level=+volume.value;if(master)master.gain.setTargetAtTime(level/100,audio.currentTime,.04);save();};
    mini.onclick=()=>{
      const host=document.fullscreenElement || document.body;
      if (!host.contains(dialog)) host.append(dialog);
      tick();dialog.showModal();primary.focus();
      if (mode==='running' && !bed && scene!=='off') {unlock();playBed();}
    };
    $('.pt-tempo-voltar').onclick=()=>dialog.close();
    dialog.addEventListener('close',()=>{mini.focus({preventScroll:true});scheduleMini();});
    dialog.addEventListener('keydown',e=>{ if (e.key!=='Escape') e.stopPropagation(); });
    document.addEventListener('fullscreenchange',()=>{
      const host=document.fullscreenElement || document.body;
      if (!host.contains(mini)) host.append(mini);
    });
    window.addEventListener('pagehide',()=>{
      tick();save();clearInterval(interval);interval=0;fadeBed();
      if(audio){audio.close().catch(()=>{});audio=null;master=null;}
    });
    window.addEventListener('pageshow',()=>{
      if(mode==='running' && !interval){tick();if(mode==='running')interval=setInterval(tick,200);}
    });
    configure=on=>{
      if (!on) {
        if (dialog.open) dialog.close();
        prepare(total);
      }
      mini.hidden=!on;
    };
    render();if(mode==='running')interval=setInterval(tick,200);
  }
  function watch() {
    let previous;
    function syncMode() {
      const on=projection || document.body.classList.contains('projected');
      if (on===previous) return;
      previous=on;
      if (on && !configure) install();
      if (configure) configure(on);
    }
    syncMode();
    if (!projection) new MutationObserver(syncMode).observe(document.body,{attributes:true,attributeFilter:['class']});
  }
  if (document.body) watch(); else document.addEventListener('DOMContentLoaded',watch,{once:true});
})();
