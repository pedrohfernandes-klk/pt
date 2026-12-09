/* Uma marca por imagem e unidade. A sala projetada usa apenas a memória desta página. */
(() => {
  'use strict';
  if (window.PTAnotarImagem || !window.HTMLDialogElement || !HTMLDialogElement.prototype.showModal) return;
  const script = document.currentScript;
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = new URL('anotar-imagem.css', script.src).href;
  document.head.append(css);

  const prefixo = 'pt-imagem-frase:v1:';
  const turma = new Map();
  const porGuardar = new Map();
  const preparados = new WeakMap();
  const modulo = location.pathname.match(/\/m([1-9])\//i)?.[1];
  function projetado() {
    const urlAtual=new URL(location.href);
    const salaNaRota=/\/(?:projetar|diapositivos|painel-m\d+-f\d+)(?:\/|$)/.test(urlAtual.pathname) ||
      (/\/aula(?:\/|$)/.test(urlAtual.pathname) && urlAtual.searchParams.get('leitura')!=='1') ||
      urlAtual.searchParams.get('projetar')==='1';
    const seletor = '.projected,.aula-projetada,[data-mode="projection"],[data-modo="projecao"]';
    return salaNaRota || document.body.matches(seletor) || document.documentElement.matches(seletor);
  }

  function itemDaImagem(img) {
    const figura = img.closest('figure');
    if (!figura || !img.alt.trim() || img.closest('dialog,[role="dialog"],[aria-hidden="true"],[data-sem-anotar]') ||
        img.matches('[role="presentation"]') || figura.querySelector(':scope > figcaption')?.textContent.trim().length < 8) return;
    const legenda = figura.querySelector(':scope > figcaption');
    if (!legenda || /(?:^|[-_ /])(?:qr|qr-code|icone|icon|logo)(?:[-_ /.]|$)/i.test(img.className+' '+img.src)) return;
    const explicita = figura.closest('[data-anotar-unidade]')?.dataset.anotarUnidade;
    const documentada = figura.matches('.oficina-imagem,.documento,[data-documento]') ||
      figura.closest('.ml-documento,[data-acervo],.acervo') || legenda.querySelector('.pergunta-documento,a[href]') ||
      /[?]|\b(observa|localiza|compara|identifica|manuscrito|primeira edição)\b/i.test(legenda.textContent);
    if (!explicita && (!documentada || figura.closest('header,nav,.hero,.capa,[role="banner"]'))) return;
    const numero = (figura.closest('[id^="u"]')?.id || '').match(/^u([1-9])(?:-|$)/)?.[1] ||
      figura.closest('[data-unit-number]')?.dataset.unitNumber;
    const unidade = explicita || (modulo && numero ? 'm'+modulo+'-u'+numero : '');
    if (!/^m[1-9]-u[1-9]$/.test(unidade)) return;
    const link = img.closest('a');
    const destino = link && /\.(?:png|webp|jpe?g|gif|avif)(?:[?#]|$)/i.test(link.href) ? link.href : '';
    const src = destino || img.getAttribute('data-ampliar-leitura') || img.currentSrc || img.src;
    if (!src) return;
    const url = new URL(src, location.href);
    if (!['https:', 'http:', 'file:'].includes(url.protocol)) return;
    // O catálogo fornece prévias JPEG e ampliações WebP do mesmo documento.
    const acervo = url.pathname.match(/\/(?:img\/fontes|assets\/iconografia(?:\/previas)?)\/([^/]+)\.(?:webp|png|jpe?g)$/i);
    const local = url.origin === location.origin || url.hostname === 'pedrohfernandes-klk.github.io';
    const identidade = local && acervo ? 'iconografia/'+acervo[1].replace(/-ampliada$/,'') :
      (local ? '' : url.origin)+url.pathname;
    return {unidade, chave:prefixo+unidade+':'+identidade, src:url.href, previa:img.currentSrc||img.src,
      alt:img.alt, figura, legenda, titulo:(legenda.querySelector('.pergunta-documento')?.textContent || '').trim()};
  }

  const dialogo = document.createElement('dialog');
  dialogo.className = 'an-img-dialogo';
  dialogo.setAttribute('aria-labelledby','an-img-titulo');
  dialogo.innerHTML = `
    <header><h2 id="an-img-titulo">Ligar um pormenor à obra</h2><button type="button" class="an-img-fechar">Fechar</button></header>
    <p class="an-img-tarefa"></p>
    <div class="an-img-grelha"><div class="an-img-visual">
      <div class="an-img-janela"><div class="an-img-plano" role="button" tabindex="0" aria-label="Marcar um pormenor na imagem" aria-describedby="an-img-instrucao an-img-posicao">
        <img alt="" draggable="false"><span class="an-img-ponto" hidden aria-hidden="true"></span>
      </div></div><button type="button" class="an-img-zoom" aria-pressed="false">Lupa 2×</button>
      <p id="an-img-instrucao">Toca ou clica no pormenor. Com o teclado, usa as setas para mover a marca ou Enter para a centrar.</p>
      <p id="an-img-posicao" aria-live="polite"></p>
    </div><div class="an-img-ficha">
      <label for="an-img-frase">Que frase da obra explica o pormenor?</label>
      <textarea id="an-img-frase" rows="5" spellcheck="true"></textarea>
      <p class="an-img-modo"></p><p class="an-img-estado" role="status"></p>
      <button type="button" class="an-img-apagar">Apagar anotação</button>
    </div></div>`;
  const campo = dialogo.querySelector('textarea');
  const plano = dialogo.querySelector('.an-img-plano');
  const foto = plano.querySelector('img');
  const ponto = plano.querySelector('span');
  const posicao = dialogo.querySelector('#an-img-posicao');
  const estado = dialogo.querySelector('.an-img-estado');
  const apagar = dialogo.querySelector('.an-img-apagar');
  const lupa = dialogo.querySelector('.an-img-zoom');
  const janela = plano.parentElement;
  let ativo = null, marca = null, publico = false, regressar = null;
  const vazio = () => ({x:null,y:null,frase:''});
  const coordenada = n => Number.isFinite(n) && n>=0 && n<=100;
  function validar(v) {
    if (!v || typeof v.frase !== 'string') return vazio();
    const pontoValido = coordenada(v.x) && coordenada(v.y);
    return {x:pontoValido?v.x:null,y:pontoValido?v.y:null,frase:v.frase};
  }
  function mostrar() {
    campo.value = marca.frase;
    const marcado = coordenada(marca.x) && coordenada(marca.y);
    ponto.hidden = !marcado;
    if (marcado) { ponto.style.left=marca.x+'%'; ponto.style.top=marca.y+'%'; }
    posicao.textContent = marcado ? 'Marca a '+Math.round(marca.x)+'% da esquerda e '+Math.round(marca.y)+'% do topo.' : 'Imagem sem marca.';
    apagar.disabled = !marcado && !marca.frase;
  }
  function mensagem(texto) { if (estado.textContent!==texto) estado.textContent=texto; }
  function recuperar() {
    if (publico) return validar(turma.get(ativo.chave));
    if (porGuardar.has(ativo.chave)) return validar(porGuardar.get(ativo.chave));
    try { return validar(JSON.parse(localStorage.getItem(ativo.chave))); }
    catch { return vazio(); }
  }
  function guardar() {
    if (!ativo || projetado()!==publico) { sincronizarSala();return; }
    const apagarDados = marca.x===null && !marca.frase;
    if (publico) {
      if (apagarDados) turma.delete(ativo.chave); else turma.set(ativo.chave,{...marca});
      mensagem(apagarDados?'Anotação apagada.':'Marca desta projeção.');
    } else {
      try {
        if (apagarDados) localStorage.removeItem(ativo.chave); else localStorage.setItem(ativo.chave,JSON.stringify(marca));
        porGuardar.delete(ativo.chave);
        mensagem(apagarDados?'Anotação apagada.':'Guardado neste dispositivo.');
      } catch {
        porGuardar.set(ativo.chave,{...marca});
        mensagem('Disponível apenas nesta página. Copia a frase antes de sair.');
      }
    }
    apagar.disabled = apagarDados;
  }
  function marcar(x,y) {
    if (!ativo || projetado()!==publico) { sincronizarSala();return; }
    marca.x=Math.max(0,Math.min(100,Math.round(x*100)/100));
    marca.y=Math.max(0,Math.min(100,Math.round(y*100)/100));
    mostrar();guardar();
  }
  function abrir(item, origem) {
    if (!item || dialogo.open) return;
    ativo=item; regressar=origem; publico=projetado(); marca=recuperar();
    dialogo.dataset.sala=String(publico);
    dialogo.querySelector('.an-img-modo').textContent=publico?'A anotação fica apenas nesta projeção.':'A anotação fica guardada neste navegador.';
    const tarefa=dialogo.querySelector('.an-img-tarefa');
    tarefa.hidden=!item.titulo;tarefa.textContent=item.titulo;
    foto.alt=item.alt;
    lupa.setAttribute('aria-pressed','false');
    foto.style.removeProperty('width');janela.classList.remove('an-img-ampliada');
    janela.scrollTop=janela.scrollLeft=0;
    foto.onerror=()=>{ if (foto.src!==item.previa && item.previa) foto.src=item.previa; };
    foto.src=item.src;
    mensagem('');mostrar();
    const alojamento=document.fullscreenElement || document.body;
    alojamento.append(dialogo);dialogo.showModal();plano.focus();
  }
  lupa.addEventListener('click',()=>{
    if(!foto.naturalWidth) return;
    const ampliar=!janela.classList.contains('an-img-ampliada');
    const largura=foto.getBoundingClientRect().width;
    janela.classList.toggle('an-img-ampliada',ampliar);
    if(ampliar)foto.style.width=(largura*2)+'px';else foto.style.removeProperty('width');
    lupa.setAttribute('aria-pressed',String(ampliar));
    if(ampliar && marca.x!==null) ponto.scrollIntoView({block:'nearest',inline:'nearest'});
  });
  plano.addEventListener('click',e=>{
    if (!foto.naturalWidth) return;
    const r=foto.getBoundingClientRect();
    if (r.width && r.height) marcar(100*(e.clientX-r.left)/r.width,100*(e.clientY-r.top)/r.height);
  });
  plano.addEventListener('keydown',e=>{
    const delta=e.shiftKey?10:2;
    const direcoes={ArrowLeft:[-delta,0],ArrowRight:[delta,0],ArrowUp:[0,-delta],ArrowDown:[0,delta]};
    if (direcoes[e.key]) {
      e.preventDefault();e.stopPropagation();
      const [x,y]=direcoes[e.key];marcar((marca?.x??50)+x,(marca?.y??50)+y);
    } else if (e.key==='Enter'||e.key===' ') {
      e.preventDefault();e.stopPropagation();marcar(50,50);
    }
  });
  campo.addEventListener('input',()=>{
    if (!ativo || projetado()!==publico) {sincronizarSala();return;}
    marca.frase=campo.value;guardar();
  });
  apagar.addEventListener('click',()=>{marca=vazio();mostrar();guardar();plano.focus();});
  dialogo.querySelector('.an-img-fechar').addEventListener('click',()=>dialogo.close());
  function limpar() {
    ativo=null;marca=null;campo.value='';ponto.hidden=true;posicao.textContent='';estado.textContent='';
    if (regressar?.isConnected) regressar.focus({preventScroll:true});
    regressar=null;
  }
  dialogo.addEventListener('close',()=>{if (!dialogo.open) limpar();});
  dialogo.addEventListener('keydown',e=>e.stopPropagation());
  function sincronizarSala() {
    if (ativo && projetado()!==publico) {dialogo.close();limpar();}
    if (!projetado()) turma.clear();
  }
  function ligar(img) {
    if (preparados.has(img)) return;
    const item=itemDaImagem(img);
    if (!item) return;
    const botao=document.createElement('button');botao.type='button';botao.className='an-img-abrir';
    botao.textContent='Anotar um pormenor';botao.setAttribute('aria-label','Anotar um pormenor. '+img.alt);
    botao.addEventListener('click',()=>abrir(itemDaImagem(img),botao));
    item.figura.append(botao);preparados.set(img,botao);
  }
  function ampliada(painel,img,fechar) {
    painel.querySelector('.an-img-da-lupa')?.remove();
    const item=itemDaImagem(img);
    if (!item) return;
    const barra=painel.querySelector('.ampliar-leitura-barra,.amp-tools');
    if (!barra) return;
    const botao=document.createElement('button');botao.type='button';botao.className='an-img-da-lupa';botao.textContent='Anotar um pormenor';
    botao.addEventListener('click',()=>{fechar();abrir(item,preparados.get(img)||img);});
    barra.append(botao);
  }
  window.PTAnotarImagem={ampliada};
  function iniciar() {
    if (!dialogo.showModal) return;
    document.querySelectorAll('figure img').forEach(ligar);
    new MutationObserver(lote=>{for(const r of lote)for(const no of r.addedNodes){
      if (!(no instanceof Element)||no===dialogo||no.closest('dialog,[role="dialog"]')) continue;
      if(no.matches('img'))ligar(no);
      else if(no.matches('figcaption'))no.closest('figure')?.querySelectorAll('img').forEach(ligar);
      else no.querySelectorAll('figure img').forEach(ligar);
    }}).observe(document.body,{childList:true,subtree:true});
    const estados=new MutationObserver(sincronizarSala);
    for (const el of [document.documentElement,document.body]) estados.observe(el,{attributes:true,attributeFilter:['class','data-mode','data-modo']});
    window.addEventListener('pageshow',sincronizarSala);
    window.addEventListener('popstate',sincronizarSala);
    window.addEventListener('hashchange',sincronizarSala);
    window.addEventListener('storage',e=>{
      if (!ativo || publico || projetado() || (e.key!==ativo.chave && e.key!==null)) return;
      marca=recuperar();mostrar();mensagem('Anotação atualizada neste navegador.');
    });
    window.addEventListener('pagehide',()=>{if(dialogo.open){dialogo.close();limpar();}turma.clear();});
    document.dispatchEvent(new Event('pt:anotador-pronto'));
  }
  if(document.body)iniciar();else document.addEventListener('DOMContentLoaded',iniciar,{once:true});
})();
