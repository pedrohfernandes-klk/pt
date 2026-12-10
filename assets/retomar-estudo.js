/* Os marcadores de visita e os marcos de realização são independentes. */
(() => {
  'use strict';
  const catalogo=document.querySelector('[data-retoma-catalogo]');
  if (!catalogo || document.documentElement.hasAttribute('data-retoma-instalada')) return;
  document.documentElement.setAttribute('data-retoma-instalada','');
  const unidades=JSON.parse(catalogo.textContent);
  const raiz=new URL('../',document.currentScript.src);
  const chaves=Object.keys(unidades);
  const modulo=document.body.dataset.module?.toLowerCase();
  const caderno=/^m[1-9]$/.test(modulo||'') && !!document.querySelector('.unit');
  const prefixo='pt-retoma-v1:';
  const memoria=new Map();
  const ordem=['ler','exemplos','pratica','desafios'];
  const rotulos={ler:'Ler o excerto',exemplos:'Trabalhar o exemplo',pratica:'Responder com uma prova',desafios:'Resolver o desafio'};
  const antigo={ler:'ler',exemplo:'exemplos',praticar:'pratica'};
  let indisponivel=false;
  let anteriores=null;
  function sala() {
    const url=new URL(location.href);
    const sinal='.projected,.aula-projetada,[data-mode="projection"],[data-modo="projecao"]';
    return url.searchParams.get('projetar')==='1' || /\/(?:projetar|diapositivos|aula)(?:\/|$)/.test(url.pathname) ||
      document.documentElement.matches(sinal) || document.body.matches(sinal);
  }
  function ler(chave) {
    if (sala()) return null;
    if (memoria.has(chave)) return memoria.get(chave);
    try {return localStorage.getItem(chave);}
    catch {indisponivel=true;return null;}
  }
  function json(chave) {
    const valor=ler(chave);
    if (!valor) return null;
    try {return JSON.parse(valor);} catch {return null;}
  }
  function escrever(chave,dados) {
    if (sala()) return;
    const valor=JSON.stringify(dados);
    try {localStorage.setItem(chave,valor);memoria.delete(chave);}
    catch {indisponivel=true;memoria.set(chave,valor);}
  }
  function destinoSeguro(valor,unidade) {
    if (typeof valor!=='string' || !valor || valor.length>450) return null;
    const pg=new URL(unidade.split('-')[0]+'/estudo/',raiz);
    try {
      const resultado=new URL(valor,pg);
      if (resultado.origin!==raiz.origin || !resultado.pathname.startsWith(raiz.pathname) ||
          !['http:','https:','file:'].includes(resultado.protocol) || resultado.searchParams.has('projetar')) return null;
      return resultado.pathname+resultado.search+resultado.hash;
    } catch {return null;}
  }
  function texto(valor,limite=140) {
    return typeof valor==='string'?valor.replace(/\s+/g,' ').trim().slice(0,limite):'';
  }
  function etapa(id,tipo) {
    const [m,u]=id.split('-');
    const ancoras={ler:u+'-excerto',exemplos:id+'-transferencia',pratica:id+'-estudo-breve',desafios:id+'-desafios'};
    const recurso=ancoras[tipo];
    const alternativa={ler:u+'-ler',exemplos:u+'-exemplo',pratica:u+'-praticar',desafios:u+'-praticar'};
    const ancora=caderno && m===modulo && !document.getElementById(recurso)?alternativa[tipo]:recurso;
    return {titulo:rotulos[tipo],destino:destinoSeguro('#'+ancora,id)};
  }
  function valido(d,id) {
    return d && d.unidade===id && typeof d.titulo==='string' && Number.isFinite(d.quando) &&
      destinoSeguro(d.destino,id);
  }
  function legado() {
    if (anteriores) return anteriores;
    anteriores=new Map();
    const ultima=json('epi-ultima');
    const nomes=new Map((window.EPI_ANOS?.mods||[]).flatMap(m=>m.licoes.map(l=>[l.id,l.t])));
    for (const [id,u] of Object.entries(unidades)) {
      const m=id.split('-')[0];
      if (caderno && m!==modulo) continue;
      let feita=null,visitada=null;
      for (const ficha of u.licoes) {
        const licao=Array.isArray(ficha)?ficha[0]:ficha;
        const registo=json('licao-'+licao);
        const titulo=nomes.get(licao)||(Array.isArray(ficha)?ficha[1]:null)||'Lição '+Number(licao.split('-f')[1]);
        const destino=new URL(m+'/licao-'+licao+'/',raiz).pathname;
        if (registo?.lida===true && Number.isFinite(registo.t) && (!feita || registo.t>feita.quando)) {
          feita={unidade:id,atividade:'licao',titulo,destino,quando:registo.t};
        }
        if (ultima?.id===licao) visitada={unidade:id,atividade:'licao',titulo,destino,quando:Number(ultima.t)||0};
      }
      if (!visitada) {
        const mAntigo=/^(u[1-9])-(ler|exemplo|praticar)$/.exec(ler('pt-caderno-etapa-'+m)||'');
        if (mAntigo && m+'-'+mAntigo[1]===id) visitada={unidade:id,atividade:antigo[mAntigo[2]],titulo:rotulos[antigo[mAntigo[2]]],
          destino:destinoSeguro('#'+mAntigo[0],id),quando:0};
      }
      anteriores.set(id,{feita,visitada});
    }
    return anteriores;
  }
  function maisRecente(a,b) {return a&&(!b || a.quando>=b.quando)?a:b;}
  function progresso(id) {
    const heranca=legado().get(id)||{};
    const feitaPorTipo={};
    let feita=heranca.feita;
    for (const tipo of [...ordem,'outra']) {
      const valor=json(prefixo+id+':feito:'+tipo);
      if (valido(valor,id)) {feitaPorTipo[tipo]=valor;feita=maisRecente(valor,feita);}
    }
    const v=json(prefixo+id+':visita');
    const visita=maisRecente(valido(v,id)?v:null,heranca.visitada);
    return {id,feitaPorTipo,feita,visita};
  }
  function recomendar(p) {
    const {feita,id}=p;
    if (!feita) return etapa(id,'ler');
    const proposta=feita.seguinte;
    if (proposta?.titulo && destinoSeguro(proposta.destino,id)) {
      const tipo=ordem.find(t=>etapa(id,t).destino===proposta.destino);
      if (!tipo || !p.feitaPorTipo[tipo]?.etapaConcluida) return proposta;
    }
    if (feita.atividade==='licao') return etapa(id,'pratica');
    const pos=ordem.indexOf(feita.atividade);
    for (let passo=1;passo<=ordem.length;passo++) {
      const tipo=ordem[(pos+passo)%ordem.length];
      if (!p.feitaPorTipo[tipo]?.etapaConcluida) return etapa(id,tipo);
    }
    const outra=chaves[chaves.indexOf(id)+1];
    return outra?{titulo:'Começar '+unidades[outra].titulo,destino:etapa(outra,'ler').destino}:
      {titulo:'Praticar no exame',destino:new URL('exame/',raiz).pathname};
  }
  function registo(p) {
    const data=reg=>reg?.quando && Number.isFinite(new Date(reg.quando).valueOf())?
      ' · '+new Intl.DateTimeFormat('pt-PT',{day:'numeric',month:'short',year:'numeric'}).format(reg.quando):'';
    const limite=indisponivel?' O navegador só conserva esta retoma enquanto a página está aberta.':'';
    const registos=[];
    if (p.visita) registos.push('Última visita · '+tituloDaVisita(p.visita,p.id)+data(p.visita));
    if (p.feita) registos.push('Última tarefa concluída · '+p.feita.titulo+data(p.feita));
    if (registos.length) return registos.join('. ')+'.'+limite;
    return 'Ainda não registaste uma conclusão nesta unidade.'+limite;
  }
  function ajustarLink(a,href) {
    const url=new URL(href,location.href);
    a.href=url.pathname===location.pathname && url.search===location.search && url.hash?url.hash:url.href;
  }
  function tituloDaVisita(ponto,id) {
    if(!ponto?.destino?.endsWith('#'+id+'-segundo-excerto')) return ponto?.titulo;
    const passagem=document.getElementById(id+'-segundo-excerto');
    const autoria=texto(passagem?.querySelector('figcaption')?.textContent?.split(',')[0]);
    if(autoria) return 'Segundo excerto · '+autoria;
    return ponto.titulo.startsWith('Segundo excerto')?ponto.titulo:'Segundo excerto';
  }
  function marcarPercurso(p,lista) {
    for(const li of lista.querySelectorAll('[data-retoma-passo]')) {
      const tipo=li.dataset.retomaPasso;
      const feito=p.feitaPorTipo[tipo],visitado=p.visita?.atividade===tipo;
      const estado=feito?.etapaConcluida?'Concluído':feito?'Em curso':visitado?'Visitado':'';
      li.dataset.estado=estado;
      li.querySelector('.retoma-marca').textContent=estado;
      ajustarLink(li.querySelector('a'),etapa(p.id,tipo).destino);
    }
  }
  function atualizarUnidade(el,p) {
    marcarPercurso(p,el);
    const linha=el.querySelector('.retoma-registo');
    linha.textContent=registo(p);linha.hidden=false;
    const prox=recomendar(p),link=el.querySelector('.retoma-seguinte');
    ajustarLink(link,prox.destino);link.textContent='Próximo passo · '+prox.titulo;
  }
  function recomendadoDaPagina(todos) {
    let unidade=null, instante=-1, semData=0;
    for(const p of todos){
      const ponto=maisRecente(p.visita,p.feita);
      if(!ponto)continue;
      if(!ponto.quando)semData++;
      if(ponto.quando>instante){unidade=p;instante=ponto.quando;}
    }
    // Vários marcadores antigos sem data não identificam a última unidade visitada.
    return instante===0 && semData>1?null:unidade;
  }
  function atualizarInicio(el,p) {
    if (!p) {el.hidden=true;el.replaceChildren();return;}
    const h=document.createElement('h2'), linha=document.createElement('p');
    const retomar=document.createElement('a'), prox=document.createElement('a');
    const percurso=document.createElement('details'), resumo=document.createElement('summary');
    const [m,u]=p.id.split('-');
    h.textContent='Módulo '+m.slice(1)+' · Unidade '+u.slice(1)+' · '+unidades[p.id].titulo;
    const ponto=maisRecente(p.visita,p.feita);
    retomar.className='retoma-leitura';
    retomar.textContent=(ponto===p.visita?'Retomar a leitura · ':'Voltar à tarefa · ')+tituloDaVisita(ponto,p.id);
    ajustarLink(retomar,ponto.destino);
    linha.className='retoma-registo';linha.textContent=registo(p);
    const caminho=document.createElement('ol');caminho.className='retoma-passos';caminho.setAttribute('aria-label','Percurso da unidade');
    for(const tipo of ordem){
      const li=document.createElement('li'),a=document.createElement('a'),tag=document.createElement('span');
      li.dataset.retomaPasso=tipo;a.textContent=rotulos[tipo];tag.className='retoma-marca';li.append(a,tag);caminho.append(li);
    }
    marcarPercurso(p,caminho);
    const proxima=recomendar(p);prox.className='retoma-seguinte';ajustarLink(prox,proxima.destino);prox.textContent='Próximo passo · '+proxima.titulo;
    resumo.textContent='Ver percurso da unidade';
    percurso.className='retoma-percurso';
    percurso.open=!!el.querySelector('.retoma-percurso[open]');
    percurso.append(resumo,linha,caminho,prox);
    el.replaceChildren(h,retomar,percurso);el.hidden=false;
  }
  function limparPessoal() {
    anteriores=null;
    document.documentElement.classList.remove('com-retoma-pessoal','retoma-com-topo');
    document.querySelectorAll('[data-retoma-inicio],[data-retoma-caderno]').forEach(el=>{el.hidden=true;el.replaceChildren();});
    document.querySelectorAll('[data-retoma-unidade]').forEach(el=>{
      el.querySelector('.retoma-registo').textContent='';el.querySelector('.retoma-registo').hidden=true;
      el.querySelectorAll('[data-retoma-passo]').forEach(li=>{li.dataset.estado='';li.querySelector('.retoma-marca').textContent='';});
      const id=el.dataset.retomaUnidade,a=el.querySelector('.retoma-seguinte');
      ajustarLink(a,etapa(id,'ler').destino);a.textContent='Começar pelo excerto';
    });
    document.querySelectorAll('[data-retoma-concluir]').forEach(b=>{b.hidden=true;b.disabled=false;b.textContent=b.dataset.texto;});
  }
  function render() {
    if(sala()){limparPessoal();return;}
    const ids=caderno?chaves.filter(id=>id.startsWith(modulo+'-')):chaves;
    const percursos=ids.map(progresso), porId=new Map(percursos.map(p=>[p.id,p]));
    document.querySelectorAll('[data-retoma-unidade]').forEach(el=>{
      const p=porId.get(el.dataset.retomaUnidade);if(p)atualizarUnidade(el,p);
    });
    const atual=recomendadoDaPagina(percursos);
    const topo=document.querySelector('[data-retoma-inicio],[data-retoma-caderno]');
    if(topo)atualizarInicio(topo,caderno && location.hash?null:atual);
    document.documentElement.classList.toggle('retoma-com-topo',!!(caderno && topo && !topo.hidden));
    document.documentElement.classList.toggle('com-retoma-pessoal',!!atual);
    document.querySelectorAll('[data-retoma-concluir]').forEach(b=>{
      const guardado=porId.get(b.dataset.unidade)?.feitaPorTipo[b.dataset.retomaConcluir];
      b.hidden=false;b.disabled=!!guardado?.etapaConcluida;
      b.textContent=b.disabled?'Conclusão registada':b.dataset.texto;
    });
  }
  function alvoAtual() {
    let id;
    try {id=decodeURIComponent(location.hash.slice(1));} catch {return null;}
    return id?document.getElementById(id):null;
  }
  function registarVisita(el=alvoAtual()) {
    if (!caderno || sala()) return;
    const u=el?.closest('section.unit[id]')?.id;
    if(!u) return;
    const unidade=modulo+'-'+u;
    if (!unidades[unidade]) return;
    let atividade='ler';
    if(el.closest('[id$="-desafios"]'))atividade='desafios';
    else if(el.closest('[id$="-transferencia"],[data-etapa="exemplo"]'))atividade='exemplos';
    else if(el.closest('[id$="-estudo-breve"],[data-etapa="praticar"]'))atividade='pratica';
    const titulo=el.id===u+'-excerto'?rotulos.ler:
      texto(el.matches('h1,h2,h3,h4,h5,summary')?el.textContent:el.querySelector('h2,h3,h4,h5,summary')?.textContent)||rotulos[atividade];
    const visita={unidade,atividade,titulo,destino:destinoSeguro('#'+encodeURIComponent(el.id),unidade),quando:Date.now()};
    visita.titulo=tituloDaVisita(visita,unidade);
    escrever(prefixo+unidade+':visita',visita);
  }
  function concluir(d) {
    if (sala() || !d || typeof d.unidade!=='string' || !Object.hasOwn(unidades,d.unidade)) return;
    const id=d.unidade,atividade=ordem.includes(d.atividade)?d.atividade:'outra';
    const destino=destinoSeguro(d.destino,id),titulo=texto(d.titulo);
    if(!destino || !titulo) return;
    const chave=prefixo+id+':feito:'+atividade;
    const anterior=json(chave);
    const feita={unidade:id,atividade,passo:texto(d.passo||d.etapa,70),titulo,destino,quando:Date.now(),
      etapaConcluida:d.etapaConcluida!==false || anterior?.etapaConcluida===true};
    const seguinte=d.seguinte && destinoSeguro(d.seguinte.destino,id), rotulo=texto(d.seguinte?.titulo);
    if(seguinte && rotulo)feita.seguinte={titulo:rotulo,destino:seguinte};
    escrever(chave,feita);render();
  }
  function controlosManuais() {
    for (const unit of document.querySelectorAll('section.unit[id]')) {
      const id=modulo+'-'+unit.id;if(!unidades[id])continue;
      const alvos=[
        ['ler',unit.querySelector('[id$="-excerto"]'),'Concluí a leitura do excerto','Leitura do excerto'],
        ['pratica',unit.querySelector('[data-breve] .pt-breve-corpo'),'Concluí a resposta com uma prova','Resposta com uma prova do texto']
      ];
      for(const [tipo,alvo,rotulo,titulo] of alvos){
        if(!alvo || alvo.querySelector('[data-retoma-concluir]'))continue;
        const b=document.createElement('button');b.type='button';b.className='retoma-concluir';
        b.dataset.unidade=id;b.dataset.retomaConcluir=tipo;b.dataset.texto=rotulo;b.textContent=rotulo;
        if (sala()) b.hidden=true;
        b.addEventListener('click',()=>concluir({unidade:id,atividade:tipo,titulo,destino:etapa(id,tipo).destino}));
        alvo.append(b);
      }
    }
  }
  if(caderno) {
    // Aceita marcadores partilhados com um caderno que ainda tenha a estrutura anterior.
    const entrada=/^#(m[1-9])-(u[1-9])-(transferencia|desafios)$/.exec(location.hash);
    if(entrada && entrada[1]===modulo && !alvoAtual()){
      const equivalente=entrada[2]+(entrada[3]==='transferencia'?'-exemplo':'-praticar');
      if(document.getElementById(equivalente)) location.replace('#'+equivalente);
    }
    const marcador=document.querySelector('[data-retomar-estudo]');
    if(marcador && !document.querySelector('[data-retoma-caderno]')){
      const topo=document.createElement('section');topo.className='retoma-estudo retoma-inicio';topo.dataset.retomaCaderno='';topo.hidden=true;
      topo.setAttribute('aria-label','Retomar o estudo deste módulo');
      const indice=marcador.closest('#sumario');
      if(indice) indice.prepend(topo); else marcador.after(topo);
    }
    controlosManuais();
    document.addEventListener('click',e=>{
      const resumo=e.target.closest?.('details.pt-estudo-texto[id] > summary');
      if(!resumo || resumo.parentElement.open || e.defaultPrevented)return;
      registarVisita(resumo.parentElement);
      render();
    });
  }
  document.addEventListener('pt:atividade-concluida',e=>concluir(e.detail));
  window.addEventListener('hashchange',()=>{registarVisita();render();});
  window.addEventListener('storage',e=>{
    if(!sala() && (e.key===null || /^(pt-retoma-v1:|licao-|epi-ultima|pt-caderno-etapa-)/.test(e.key))){
      if(e.key)memoria.delete(e.key);anteriores=null;render();
    }
  });
  let coletivo=sala();
  function modo(){const atual=sala();if(atual!==coletivo){coletivo=atual;render();}}
  const observador=new MutationObserver(modo);
  for(const el of [document.documentElement,document.body]) observador.observe(el,{attributes:true,attributeFilter:['class','data-mode','data-modo']});
  window.addEventListener('pageshow',e=>{if(e.persisted){anteriores=null;render();}});
  registarVisita();render();
})();
