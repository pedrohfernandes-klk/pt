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
  const defaultVolume = 25;
  // Corte passa-alto, passa-baixo, ganho de base, ondulação, frequência e panorâmica.
  const beds = {
    rain: [[160,1850,.43,.045,.080,-.18],[780,3100,.18,.027,.063,.20]],
    sea:  [[105,1050,.46,.25,.083,-.22],[310,1780,.25,.11,.119,.23]],
    wind: [[135,850,.33,.13,.057,-.22],[490,2200,.19,.085,.097,.22]],
    forest: [[130,940,.32,.095,.055,-.22],[460,2040,.21,.057,.091,.22],[850,4100,.40,0,0,.05]],
    stream: [[240,1750,.31,.033,.077,-.19],[650,2700,.19,.021,.101,.21]],
    hearth: [[85,870,.38,.032,.038,-.16],[530,1800,.13,.025,.063,.17]],
    brown: [[42,580,.47,0,0,-.08],[70,780,.20,0,0,.08]]
  };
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
                <button type="button" class="pt-tempo-sinais" aria-pressed="true" title="Sons suaves ao iniciar, a dez segundos do fim e ao terminar">Sinais</button>
                <label>Ambiente<select><option value="off">Sem ambiente</option><optgroup label="Natureza"><option value="rain">Chuva miúda</option><option value="sea">Mar calmo</option><option value="wind">Vento nas folhas</option><option value="forest">Floresta calma</option><option value="stream">Ribeiro suave</option></optgroup><optgroup label="Concentração"><option value="hearth">Lareira branda</option><option value="brown">Ruído castanho contínuo</option></optgroup></select></label>
                <label class="pt-tempo-volume"><span>Volume <output aria-hidden="true">${defaultVolume}%</output></span><input aria-label="Volume do som" type="range" min="0" max="100" step="1" value="${defaultVolume}"></label>
                <button type="button" class="pt-tempo-mudo" aria-pressed="false" title="Silenciar ambientes e sinais sem perder o volume escolhido">Silenciar tudo</button>
                <button type="button" class="pt-tempo-amostra" hidden>Ouvir 5 s</button>
              </div>
            </fieldset>
          </div>
        </div>
      </div>`;
    const toolbar=document.querySelector('.projection-toolbar, .aula-projetada .barra-aula > nav');
    if(toolbar) toolbar.insertBefore(mini,toolbar.querySelector('#fullscreen, #ampliar-aula'));
    else document.body.append(mini);
    document.body.append(dialog);
    const atmosfera=document.createElement('script');
    atmosfera.src=new URL('tempo-atmosfera.js',script.src).href;
    document.head.append(atmosfera);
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
    const signals = $('.pt-tempo-sinais'), ambience = $('.pt-tempo-audio select');
    const volume = $('.pt-tempo-volume input'), volumeText = $('.pt-tempo-volume output');
    const mute = $('.pt-tempo-mudo');
    const preview = $('.pt-tempo-amostra');
    const storage = 'pt-tempo-projecao-v1';
    let total = 300000, remaining = total, end = 0, mode = 'ready', warned = false, midway = false, interval = 0, clearSignal = 0;
    let useSignals = true, muted = false, scene = 'off', level = defaultVolume, audio = null, master = null, signalBus = null, bed = null;
    const buffers = new Map();
    let previewTimer=0;
    function save() {
      try { sessionStorage.setItem(storage, JSON.stringify({total,remaining,end,mode,warned,midway,useSignals,scene,level,muted})); } catch {}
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
        // Uma contagem recuperada após navegação espera um novo gesto antes de voltar a soar.
        muted=state.muted===true || mode==='running';
        scene=Object.hasOwn(beds,state.scene)?state.scene:'off';
        level=Number.isFinite(state.level)?Math.max(0,Math.min(100,state.level)):defaultVolume;
      }
    } catch {}
    ambience.value=scene; volume.value=level;
    function showLevel() {
      mute.setAttribute('aria-pressed',String(muted));
      volumeText.textContent=level+'%';
      volume.setAttribute('aria-valuetext',level+(muted?' por cento, som silenciado':' por cento'));
      preview.hidden=scene==='off' || mode==='running';
      preview.disabled=muted || !level;
      preview.textContent=previewTimer?'Parar amostra':'Ouvir 5 s';
    }
    showLevel();

    // O contexto é criado num gesto do professor. Fontes de ambiente são locais e distintas dos sinais.
    function unlock() {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio || muted || level===0 || (!useSignals && scene==='off')) return;
      try {
        if (!audio) {
          audio=new Audio();
          master=audio.createGain();master.gain.value=level/100;master.connect(audio.destination);
          signalBus=audio.createGain();signalBus.gain.value=useSignals?1:0;signalBus.connect(master);
        }
        if (audio.state==='suspended') audio.resume().catch(()=>{});
      } catch { audio=null; master=null; signalBus=null; }
    }
    function cue(kind, silent=false) {
      clearTimeout(clearSignal);
      mini.dataset.sinal=dialog.dataset.sinal=kind;
      const marco={start:'inicio',half:'meio',near:'final',end:'fim'}[kind];
      dialog.dispatchEvent(new CustomEvent('pt:marco-tempo',{bubbles:true,detail:{marco}}));
      clearSignal=setTimeout(()=>{delete dialog.dataset.sinal;delete mini.dataset.sinal;},800);
      if (silent || kind==='half' || muted || level===0 || !useSignals || !audio || audio.state==='closed' || !signalBus) return;

      // Tons com entrada lenta, sem pancadas ou bipes. O último dá tempo para voltar à aula.
      const voices={
        start:[[0,329.63,.19,.72,.10],[.12,440,.24,.78,.045]],
        near:[[0,392,.15,.58,.11]],
        end:[[0,293.66,.19,1.35,.15],[.085,440,.28,1.47,.085],[.14,587.33,.32,1.24,.036]]
      };
      const onset=audio.currentTime+.02;
      for (const [delay,hz,attack,length,peak] of voices[kind]) {
        const t=onset+delay;
        const tone=audio.createOscillator(), envelope=audio.createGain();
        tone.type='sine';tone.frequency.value=hz;
        envelope.gain.setValueAtTime(0,t);
        envelope.gain.linearRampToValueAtTime(peak,t+attack);
        envelope.gain.exponentialRampToValueAtTime(peak*.26,t+length*.70);
        envelope.gain.linearRampToValueAtTime(0,t+length);
        tone.connect(envelope).connect(signalBus);
        tone.onended=()=>{tone.disconnect();envelope.disconnect();};
        tone.start(t);tone.stop(t+length+.005);
      }
    }
    function fadeBed() {
      if (!bed || !audio) return;
      const old=bed;bed=null;
      const t=audio.currentTime;
      const gain=old.bus.gain;
      if (gain.cancelAndHoldAtTime) gain.cancelAndHoldAtTime(t);
      else gain.cancelScheduledValues(t);
      gain.setTargetAtTime(0,t,.17);
      old.sources[0].addEventListener('ended',()=>old.nodes.forEach(node=>node.disconnect()),{once:true});
      for (const source of old.sources) source.stop(t+1.05);
    }
    function keepBuffer(key,buffer) {
      // As texturas repetem-se localmente. Limita a memória se a turma experimentar todas.
      if (buffers.size>=7) buffers.delete(buffers.keys().next().value);
      buffers.set(key,buffer);
      return buffer;
    }
    function texture(name,layer) {
      const key=name+layer;
      if (buffers.has(key)) return buffers.get(key);
      const rate=audio.sampleRate;
      const frames=Math.floor(rate*(layer?17.3:13.7));
      const overlap=Math.floor(rate*.22);
      const buffer=audio.createBuffer(1,frames,rate);
      const data=buffer.getChannelData(0);
      let body=0,air=0,drops=0,low=0,glow=0,bubble=0,phase=0,pitch=0;
      // Pré-aquece os filtros e usa uma extensão da textura para fechar a costura do loop.
      for (let i=-overlap;i<frames+overlap;i++) {
        const white=Math.random()*2-1;
        body+=(white-body)*.035;
        air+=(white-air)*.19;
        if (name==='rain' && Math.random()<.0011) drops+=.23*(1-drops);
        drops*=.997;
        if (i<0) continue;
        let sample=body*1.12+air*(layer?.43:.19);
        if (name==='rain') sample=air*.71+body*.23+white*(.045+drops);
        if (name==='sea') sample=body*1.65+air*.24;
        if (name==='brown') {
          low=low*.9994+white*.017;
          sample=low*1.7;
        }
        if (name==='hearth') {
          low+=(white-low)*.012;
          if (Math.random()<2.6/rate) glow=.26+Math.random()*.32;
          glow*=.9987;
          sample=low*2.7+air*(.21+glow*1.8);
        }
        if (name==='stream') {
          if (Math.random()<9/rate) { bubble=.32; pitch=(layer?710:390)+Math.random()*180; }
          bubble*=.9991;
          pitch*=.99985;
          phase=(phase+2*Math.PI*pitch/rate)%(2*Math.PI);
          sample=air*.6+body*.52+bubble*Math.sin(phase)*.36;
        }
        if (i<frames) data[i]=sample;
        else {
          const n=i-frames;
          const weight=.5-.5*Math.cos(Math.PI*n/(overlap-1));
          data[n]=data[n]*weight+sample*(1-weight);
        }
      }
      return keepBuffer(key,buffer);
    }
    function forestBirds() {
      if (buffers.has('forestBirds')) return buffers.get('forestBirds');
      const rate=audio.sampleRate;
      const buffer=audio.createBuffer(1,Math.floor(rate*58.4),rate);
      const data=buffer.getChannelData(0), tau=2*Math.PI;
      // Pequenos grupos de chamadas, separados por intervalos largos e irregulares.
      // Cada grupo tem uma distância e um contorno melódico próprios.
      const phrases=[
        [2.4,1840,.095,[0,.23,.55]],
        [10.8,2250,.065,[0,.28]],
        [19.9,1570,.078,[0,.19,.49]],
        [33.7,2100,.091,[0,.33,.64]],
        [42.6,2380,.050,[0,.24]],
        [53.1,1720,.070,[0,.27,.68]]
      ];
      phrases.forEach(([at,pitch,level,notes],group)=>notes.forEach((offset,note)=>{
        const start=Math.floor((at+offset)*rate);
        const length=Math.floor(rate*(.095+((group+note*2)%4)*.022));
        const reflection=Math.floor(rate*(.051+(group%3)*.008));
        const contour=(group+note)%3;
        let phase=0;
        for (let i=0;i<length;i++) {
          const u=i/length;
          const bend=contour===0 ? 240*u-620*u*u
            : contour===1 ? 390*Math.sin(Math.PI*u)-195*u : -395*u+160*u*u;
          const freq=pitch+note*72+bend+21*Math.sin(tau*(3.3*u));
          phase+=tau*freq/rate;
          const attack=Math.min(1,u/.18), release=Math.min(1,(1-u)/.44);
          const gain=level*(1-.13*note)*attack*attack*release*release;
          const sample=gain*(.88*Math.sin(phase)+.10*Math.sin(2*phase+.3*Math.sin(tau*u)));
          data[start+i]+=sample;
          data[start+i+reflection]+=sample*.14;
        }
      }));
      return keepBuffer('forestBirds',buffer);
    }
    function playBed(audition=false) {
      fadeBed();
      if (!audio || !master || muted || level===0 || scene==='off' || (!audition && mode!=='running')) return;
      const layers=beds[scene];
      const textures=layers.map((_,layer)=>layer===2?forestBirds():texture(scene,layer));
      const bus=audio.createGain();
      bus.gain.value=0;bus.connect(master);
      const sources=[],modulators=[],nodes=[bus], t=audio.currentTime+.015;
      layers.forEach(([low,high,base,depth,rate,balance],layer)=>{
        const source=audio.createBufferSource(), body=audio.createBiquadFilter(), air=audio.createBiquadFilter();
        const swell=audio.createGain();
        source.buffer=textures[layer];source.loop=true;
        body.type='highpass';body.frequency.value=low;body.Q.value=.55;
        air.type='lowpass';air.frequency.value=high;air.Q.value=.55;
        swell.gain.value=base;
        if (depth) {
          const lfo=audio.createOscillator(), amount=audio.createGain();
          lfo.frequency.value=rate;amount.gain.value=depth;
          lfo.connect(amount).connect(swell.gain);
          lfo.start(t);modulators.push(lfo);nodes.push(lfo,amount);
        }
        source.connect(body).connect(air).connect(swell);
        const pan=audio.createStereoPanner?.();
        if (pan) {pan.pan.value=balance;swell.connect(pan).connect(bus);nodes.push(pan);} else swell.connect(bus);
        source.start(t,layer===2?0:layer*4.3);
        sources.push(source);nodes.push(source,body,air,swell);
      });
      bus.gain.setTargetAtTime(.74,t,.58);
      bed={bus,nodes,sources:sources.concat(modulators)};
    }
    function stopPreview() {
      if (!previewTimer) return;
      clearTimeout(previewTimer);
      previewTimer=0;
      fadeBed();
      showLevel();
    }
    preview.onclick=()=>{
      if (previewTimer) {stopPreview();return;}
      unlock();
      if (!audio || preview.disabled) return;
      playBed(true);
      previewTimer=setTimeout(stopPreview,5000);
      showLevel();
    };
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
      preview.hidden=scene==='off' || mode==='running';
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
      stopPreview();
      clearInterval(interval);interval=0;fadeBed();
      total=remaining=ms;end=0;mode='ready';warned=false;midway=false;
      clearTimeout(clearSignal);delete dialog.dataset.sinal;delete mini.dataset.sinal;
      render();save();
    }
    primary.onclick=()=>{
      stopPreview();
      if (mode==='running') {
        tick();if (mode==='done') return;
        mode='paused';clearInterval(interval);interval=0;fadeBed();
      } else {
        const resuming=mode==='paused';
        unlock();if (mode==='done') {remaining=total;midway=false;}
        warned=remaining<=10000 || (mode==='paused' && warned);
        mode='running';end=Date.now()+remaining;
        form.hidden=true;personal.setAttribute('aria-expanded','false');
        cue('start',resuming);playBed();interval=setInterval(tick,200);
      }
      showLevel();render();save();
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
    signals.onclick=()=>{
      useSignals=!useSignals;
      if (mode==='running' && useSignals) unlock();
      if (signalBus) signalBus.gain.setTargetAtTime(useSignals?1:0,audio.currentTime,.04);
      render();save();
    };
    ambience.onchange=()=>{stopPreview();scene=ambience.value;if(mode==='running'){unlock();playBed();}showLevel();save();};
    function applyLevel() {
      showLevel();
      const audible=!muted && level>0;
      if (audible && mode==='running') unlock();
      if (master) {
        const t=audio.currentTime;
        const gain=master.gain;
        if (gain.cancelAndHoldAtTime) gain.cancelAndHoldAtTime(t);
        else { const value=gain.value;gain.cancelScheduledValues(t);gain.setValueAtTime(value,t); }
        gain.linearRampToValueAtTime(audible?level/100:0,t+.035);
      }
      if (!audible) {stopPreview();fadeBed();}
      else if (!bed && mode==='running' && scene!=='off') playBed();
      save();
    }
    volume.oninput=()=>{level=Number(volume.value);applyLevel();};
    mute.onclick=()=>{muted=!muted;applyLevel();};
    mini.onclick=()=>{
      const host=document.fullscreenElement || document.body;
      if (!host.contains(dialog)) host.append(dialog);
      tick();dialog.showModal();primary.focus();
    };
    $('.pt-tempo-voltar').onclick=()=>dialog.close();
    dialog.addEventListener('close',()=>{stopPreview();mini.focus({preventScroll:true});scheduleMini();});
    dialog.addEventListener('keydown',e=>{ if (e.key!=='Escape') e.stopPropagation(); });
    document.addEventListener('fullscreenchange',()=>{
      const host=document.fullscreenElement || document.body;
      if (!host.contains(mini)) host.append(mini);
    });
    window.addEventListener('pagehide',()=>{
      stopPreview();tick();save();clearInterval(interval);interval=0;fadeBed();
      if(audio){audio.close().catch(()=>{});audio=null;master=null;signalBus=null;buffers.clear();}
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
