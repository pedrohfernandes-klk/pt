(function(){'use strict';
const asset=document.currentScript.src,root=new URL('../../',asset),app=document.getElementById('app'),D=window.PTExameDossier;
const projected=new URL(location.href).searchParams.get('projetar')==='1';document.body.classList.toggle('projected',projected);
const phaseKeys=['aquecer','ler','escrever','corrigir','fechar'],phaseNames=['Aquecer','Ler','Escrever','Corrigir','Fechar'];
let data,session=null,entry=null,phase=0,viewToken=0,saveTask=Promise.resolve(),saveTimeout=null,objectURLs=[],revealed=false,filters={text:'',group:''};
const e=v=>String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// 01/11/2026: itálico nos títulos dos dados, mantendo o escape de HTML.
const f=v=>e(v).replace(/_([^_<>]+)_/g,'<i>$1</i>');
const url=v=>{try{const u=new URL(typeof v==='string'&&v.startsWith('/pt/')?root.pathname+v.slice(4):v,root);return /^https?:$/.test(u.protocol)?u.href:'#';}catch(_){return '#';}};
const list=a=>'<ul class="instruction-list">'+(Array.isArray(a)?a:[]).map(x=>'<li>'+f(x)+'</li>').join('')+'</ul>';
const link=x=>'<a href="'+e(url(x.url))+'" target="_blank" rel="noopener">'+e(x.label)+'</a>';
function message(text,error){const n=document.getElementById('notice');n.textContent=text;n.hidden=false;n.classList.toggle('error',!!error);clearTimeout(message.timeout);message.timeout=setTimeout(()=>n.hidden=true,error?15000:6500);}
function error(err){message(err&&err.message||'Não foi possível concluir esta ação.',true);}
function phaseLabel(i,s=session){return s&&s.video&&i===1?'Ver e aplicar':phaseNames[i];}
function lugarNoExercicio(i){
 if(i===0)return 'Aquecimento facultativo';
 if(i===4)return 'Fim do exercício';
 return 'Passo '+i+' de 3';
}
function duration(s,p){return [10,8,s.writing.minutes,27-s.writing.minutes,5][p]*60;}
function random(a){const b=a.slice();for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]];}return b;}
function warmupURL(restart){const u=new URL('exame/aquecimentos/'+session.id+'/',root);if(projected)u.searchParams.set('projetar','1');if(restart)u.searchParams.set('recomecar','1');return u.href;}
function currentQuestions(){if(phase===1&&session.video)return session.video.questions;return phase===0?[]:[session.correction.check];}
function blank(s){return {sessionId:s.id,title:s.title,session:s,notes:'',revisedText:'',answers:{},checklist:{},updatedAt:new Date().toISOString()};}
function queueSave(){if(!entry||projected)return Promise.resolve();clearTimeout(saveTimeout);const snapshot=structuredClone(entry);delete snapshot.photos;snapshot.updatedAt=new Date().toISOString();
 saveTask=saveTask.catch(()=>{}).then(()=>D.saveEntry(snapshot));saveTask.then(saved=>{if(entry&&entry.sessionId===saved.sessionId){entry.updatedAt=saved.updatedAt;const st=document.querySelector('[data-save-status]');if(st)st.textContent='Guardado neste dispositivo.';}}).catch(error);return saveTask;}
async function flush(){if(saveTimeout){clearTimeout(saveTimeout);saveTimeout=null;await queueSave();}else await saveTask.catch(()=>{});}
function scheduleSave(){const st=document.querySelector('[data-save-status]');if(st)st.textContent='Alterações por guardar…';clearTimeout(saveTimeout);saveTimeout=setTimeout(()=>{saveTimeout=null;queueSave();},400);}
function revoke(){objectURLs.forEach(u=>URL.revokeObjectURL(u));objectURLs=[];}
/* Textos compostos como no exame (27/10/2026): versos e estrofes, parágrafos numerados, falas de teatro, notas numeradas e crédito. Marcação dos dados: {termo|glosa} e _itálico_. */
function inline(t,notes){let h=e(t).replace(/_([^_]+)_/g,'<i>$1</i>');if(notes)h=h.replace(/\{([^|{}]+)\|([^{}]+)\}/g,(m,termo,glosa)=>{notes.push([termo,glosa]);return '<span class="glosa">'+termo+'<sup>'+notes.length+'</sup></span>';});return h;}
function fala(h){h=h.replace(/\(([^()]*)\)/g,'<span class="dida">($1)</span>');return h.replace(/^([A-ZÁÉÍÓÚÂÊÔÃÕÇ]{3,})((?:,[^:<]{1,60})?):\s*/,(m,quem,como)=>'<span class="fala-quem">'+quem+'</span>'+(como?'<span class="fala-como">'+como+'</span>':'')+': ');}
function passage(p){const notes=[];let corpo='',n=0;
 if(p.form==='verso')corpo='<div class="pass-verso">'+p.stanzas.map(st=>st.length===1&&st[0]==='[…]'?'<p class="pass-omissao"><span aria-hidden="true">[…]</span><span class="of-so-leitor">Versos omitidos.</span></p>':'<p class="estrofe">'+st.map(l=>{n++;return '<span class="vl">'+(n%5===0?'<span class="vn" aria-hidden="true">'+n+'</span>':'')+inline(l,notes)+'</span>';}).join('')+'</p>').join('')+'</div>';
 else corpo='<div class="pass-prosa'+(p.form==='cena'?' pass-cena':'')+'">'+p.paragraphs.map(q=>{const h=inline(q.text,notes);return '<p class="par">'+(q.n?'<span class="par-n">['+e(q.n)+']</span> ':'')+(p.form==='cena'?fala(h):h)+'</p>';}).join('')+'</div>';
 return '<article class="passagem" data-forma="'+e(p.form)+'"><header class="pass-cab">'+(p.label?'<span class="pass-letra">Texto '+e(p.label)+'</span>':'')+'<h4 class="pass-nome">'+inline(p.head)+'</h4></header>'+corpo+(notes.length?'<ol class="notas" aria-label="Vocabulário">'+notes.map(x=>'<li><span class="nota-t">'+x[0]+'</span> '+x[1]+'</li>').join('')+'</ol>':'')+'<p class="pass-credito">'+inline(p.credit)+(p.provenance?.url?' '+link(p.provenance):'')+'</p>'+(p.note?'<p class="pass-nota">'+e(p.note)+(p.link?' '+link({label:'Abrir a lição ↗',url:p.link}):'')+'</p>':'')+'</article>';}
/* 29/10/2026: no aquecimento, o texto de apoio aparece sem as notas de vocabulário; várias perguntas de aquecimento perguntam o sentido de uma palavra pelo contexto, e a nota dava a resposta. As notas voltam na fase Ler. */
const semGlosa=t=>String(t).replace(/\{([^|{}]+)\|[^{}]+\}/g,'$1');
function passageSemNotas(p){return passage(Object.assign({},p,Array.isArray(p.stanzas)?{stanzas:p.stanzas.map(st=>st.map(semGlosa))}:{},Array.isArray(p.paragraphs)?{paragraphs:p.paragraphs.map(q=>Object.assign({},q,{text:semGlosa(q.text)}))}:{}));}
function source(s,aquecer){const ps=Array.isArray(s.source.passages)?s.source.passages:null;return '<section class="source'+(ps?' source-textos':'')+'"><h3>'+f(s.source.title)+'</h3><p class="context">'+e(s.source.context)+'</p>'+(ps?'<div class="passagens">'+ps.map(aquecer?passageSemNotas:passage).join('')+'</div>'+(aquecer?'<p class="small">As notas de vocabulário aparecem na fase Ler.</p>':''):s.source.excerpt?'<blockquote>'+e(s.source.excerpt)+'</blockquote>':'')+'<cite>'+e(s.source.author)+'</cite><p class="note">'+e(s.source.note)+'</p><div class="source-links">'+(s.source.original?'':link({label:'Abrir a lição ↗',url:s.source.url}))+(s.resources||[]).map(link).join('')+'</div></section>';}
function question(q, displayedOrder) {
 const saved=entry?.answers?.[q.id];
 const answered=Number.isInteger(saved?.choice) && saved.choice>=0 && saved.choice<q.options.length;
 const retry=answered && saved.awaitingRetry===true && !!q.retryHints?.[saved.choice];
 const finished=answered && !retry;
 const order=Array.isArray(displayedOrder) ? displayedOrder : random(q.options.map((_,index)=>index));
 const choices=order.map(index=>{
   const chosen=answered && index===saved.choice;
   const style=finished && index===q.answer ? ' correct' : chosen ? ' incorrect' : '';
   const disabled=finished || (retry && chosen);
   return '<button type="button" class="choice'+style+'" data-choice="'+index+'"'+(disabled?' disabled':'')+'>'+f(q.options[index])+'</button>';
 }).join('');
 let feedback='';
 if(retry) {
   feedback='<div class="feedback ex-tentar" tabindex="-1"><strong>Pista para a segunda tentativa</strong><p>'+
     f(q.retryHints[saved.choice])+'</p><p class="ex-voltar-escolha">Relê as opções e escolhe de novo.</p></div>';
 } else if(finished) {
   const second=Array.isArray(saved.attempts) && saved.attempts.length===2;
   const success=saved.choice===q.answer;
   const title=success ? (second?'Certo na segunda tentativa.':'Certo.') : 'Revê esta escolha.';
   const expected=!success && second ? '<p><b>Resposta esperada</b> · '+f(q.options[q.answer])+'</p>' : '';
   feedback='<div class="feedback" tabindex="-1"><b>'+title+'</b> '+f(q.feedback)+expected+'</div>';
 }
 return '<section class="question" data-question="'+e(q.id)+'"><h3>'+f(q.q)+'</h3>'+(retry?feedback:'')+'<div class="choices">'+choices+'</div>'+(finished?feedback:'')+'</section>';
}
function notes(){if(projected)return '';return '<section data-private><label class="field-label" for="notes">O que preciso de rever?</label><textarea id="notes" data-note="notes" maxlength="20000" placeholder="Regista uma dúvida, uma descoberta ou uma indicação do docente.">'+e(entry.notes)+'</textarea><label class="field-label" for="revised">A minha versão revista · opcional</label><textarea id="revised" data-note="revisedText" maxlength="60000" placeholder="Podes escrever ou colar aqui a tua revisão. Também podes juntar uma fotografia da resposta.">'+e(entry.revisedText)+'</textarea><div class="save-row"><button type="button" data-action="save">Guardar no dossiê</button><span class="save-status" data-save-status>As notas e fotografias ficam neste dispositivo.</span></div></section>';}
function checklist(){return '<div class="checklist">'+session.writing.criteria.map((text,i)=>'<label><input type="checkbox" data-check="'+i+'"'+(entry.checklist['c'+i]?' checked':'')+'>'+f(text)+'</label>').join('')+'</div>';}
function corrections(){const c=session.correction;return '<p class="small">Proposta comentada para estudar e discutir. Outras respostas fundamentadas podem ser válidas.</p><h3>'+e(c.kind||'Orientação de correção')+'</h3><blockquote class="model">'+f(c.model)+'</blockquote><h3>Uma prova no texto</h3><p>'+f(c.evidence)+'</p><ol class="correction-steps">'+c.steps.map(x=>'<li><b>'+e(x.label)+'</b>'+e(x.detail)+'</li>').join('')+'</ol><h3>O que evitar</h3>'+list(c.pitfalls)+'<h3>Revê a tua resposta</h3>'+checklist();}
function videoLesson(){const v=session.video;return '<h2 class="phase-title">Vê, pausa, põe à prova.</h2><p>'+e(v.intro)+'</p><p class="small">'+e(v.title)+' · '+e(v.author)+' · '+link({label:'Abrir vídeo completo ↗',url:v.url})+'</p><div class="video-clips">'+v.clips.map((c,i)=>'<section class="video-clip"><h3>'+e(c.label)+'</h3><p>'+e(c.observe)+'</p>'+(v.embeddable===false?'<p>'+link({label:'Abrir este trecho no YouTube ↗',url:v.url+'&t='+c.start+'s'})+'</p>':'<div class="video-player" data-video-slot="'+i+'"><button type="button" data-video="'+i+'">Carregar este trecho</button></div>')+'</section>').join('')+'</div>'+(v.playbackNote?'<p class="small">'+e(v.playbackNote)+'</p>':'')+'<details class="video-fallback"'+(v.embeddable===false?' open':'')+'><summary>Sem vídeo? Trabalhar a mesma ideia em texto</summary><p>'+e(v.fallback)+'</p></details><p class="small">'+e(v.note)+'</p><h3>Compreender e aplicar</h3>'+v.questions.map(question).join('')+'<h3>Dois casos para experimentar</h3>'+source(session);}
/* 07/11/2026 (achados 10, 40, 47 e 1): a ação principal vem logo a seguir ao título; resolvido a 390×844 (o botão fica
   no primeiro ecrã), mas a 320×568 o cabeçalho da sessão ocupa o primeiro ecrã e o botão fica abaixo (achado 10 parcial,
   levado ao docente); o parágrafo não promete textos nem tipos que a sessão não tem; o recomeço diz o que faz; na projeção,
   a ligação leva «projetar=1» e marca-se como tratada, para assets/projection-launcher.js não a trocar por «Projetar». */
function planoDeResposta(writing, imprimir = false) {
 const plan = writing.plan;
 if (!Array.isArray(plan?.passos) || !plan.passos.length) return '';
 const steps = plan.passos.map(([label, hint]) =>
   '<li><strong>'+e(label)+'</strong><p>'+f(hint)+'</p></li>').join('');
 const reference = plan.manual ? '<p class="plano-fonte">'+e(plan.manual)+'</p>' : '';
 const content = '<div class="plano-conteudo"><p class="plano-origem">Apoio de escrita · Português EPI</p>'+
   '<ol>'+steps+'</ol>'+reference+'</div>';
 if (imprimir) return '<section class="plano-impresso"><h3>Planear a resposta</h3>'+content+'</section>';
 return '<details class="plano-resposta"><summary>Planear a resposta</summary>'+content+'</details>';
}
function ajudasDeEscrita(s){
 const origem=s.id+'/escrever';
 const parametros=new URLSearchParams({sessao:origem});
 if(projected) parametros.set('projetar','1');
 const verbos='<a href="'+e(url('exame/verbos-de-comando/?'+parametros))+'">O que pede o verbo do enunciado?</a>';
 // As oficinas em torno de Reis não correspondem às sessões de Caeiro e de Campos.
 const referencia=window.PTExamePercurso?.oficinas?.[s.id]?.[0] || '';
 const unidade=/^\.\.\/(m[1-9])\/estudo\/#(u[1-3])-/.exec(referencia);
 if(s.order>19 || s.id==='s13' || s.id==='s15' || !unidade) return '<p>'+verbos+'</p>';
 const uid=s.id==='s03' || s.id==='s19' ? 'u1' : unidade[2];
 const oficina=url(unidade[1]+'/estudo/?'+parametros+'#'+uid+'-oficina-de-leitura');
 return '<p>'+verbos+' · <a href="'+e(oficina)+'">Discutir o excerto e escrever no caderno</a></p>';
}
function consultaDeLeitura(s) {
 const comTexto = s.source.passages?.length || s.source.excerpt;
 const legenda = comTexto ? 'Reler o texto da sessão' : 'Consultar a leitura de apoio';
 return '<details class="entry-details" data-consulta-texto><summary>'+legenda+'</summary>'+source(s)+'</details>';
}
function textoDaCorrecao(s) {
 const fonte = s.source;
 if (fonte.passages?.length) {
   const selecao = s.writing.textLabels;
   const passagens = selecao ? fonte.passages.filter(p => selecao.includes(p.label)) : fonte.passages;
   const leituras = (s.resources || []).length ? '<details class="ex-fontes-texto"><summary>Fontes e leituras</summary><div class="source-links">'+s.resources.map(link).join('')+'</div></details>' : '';
   return '<div class="passagens">'+passagens.map(passage).join('')+'</div>'+leituras;
 }
 if (fonte.excerpt) {
   return '<blockquote class="ex-texto-breve">'+e(fonte.excerpt)+'</blockquote><p class="pass-credito">'+e(fonte.author)+'</p>';
 }
 return '<p>'+e(s.writing.reviewMaterial)+'</p>';
}
function paginaDeCorrecao(s) {
 const modelo='<button type="button" class="button" data-action="reveal" aria-expanded="false" aria-controls="correction">Mostrar proposta de correção</button>';
 const anotar=projected?'':'<details class="ex-anotar"><summary>Guardar uma nota ou reescrever a resposta</summary>'+notes()+'</details>';
 const orientacoes=s.writing.plan?.passos;
 const ajuda=orientacoes?.length ? '<details><summary>Como aplicar estes critérios</summary><ul>'+orientacoes.map(([titulo,detalhe])=>'<li><strong>'+e(titulo)+'</strong> '+f(detalhe)+'</li>').join('')+'</ul></details>' : '';
 const tituloTexto = s.writing.reviewCaption || (s.source.passages?.length || s.source.excerpt ? 'Texto de apoio' : 'A tua resposta');
 return '<header class="ex-enunciado" data-enunciado-revisao><h2 class="phase-title">A pergunta</h2><p>'+f(s.writing.prompt)+'</p></header>'+
   '<section class="ex-texto-correcao" aria-labelledby="ex-texto-correcao-titulo"><div class="ex-titulo-texto"><h3 id="ex-texto-correcao-titulo">'+tituloTexto+'</h3>'+
   '<button class="button" type="button" data-criterios aria-expanded="false" aria-controls="ex-criterios">Ver critérios</button></div>'+
   '<div id="ex-criterios" hidden><h3>Critérios deste exercício</h3>'+list(s.writing.criteria)+ajuda+'<div class="ex-modelo">'+modelo+'<div id="correction" hidden>'+corrections()+'</div></div></div>'+
   textoDaCorrecao(s)+'</section>'+
   '<details class="ex-verificacao"><summary>Experimentar uma pergunta de verificação</summary>'+question(s.correction.check)+'</details>'+anotar;
}
function leituraDaVoz(s) {
 const guia=s.source.readingVoice;
 if(!guia)return '';
 return '<section class="ex-voz" aria-labelledby="ex-voz-titulo"><h3 id="ex-voz-titulo">Situa a voz no texto</h3><p>'+e(guia.pergunta)+'</p><details><summary>Conferir a leitura</summary><p>'+e(guia.leitura)+'</p></details></section>';
}
function phaseContent(){if(phase===0)return '<h2 class="phase-title">Ativa o que sabes.</h2><p><a class="button primary" data-aquecimento data-epi-projection-ready href="'+e(warmupURL(false))+'">Abrir o aquecimento</a></p><p>Doze cartões, dez minutos. Lê a explicação, mesmo quando acertas.</p><details><summary>Consultar o texto</summary>'+source(session,true)+'</details><button type="button" class="text-button" data-action="another">Fazer os cartões de novo</button>';
 if(phase===1&&session.video)return videoLesson();
 if(phase===1)return '<h2 class="phase-title">Lê com uma pergunta em mente.</h2><p>'+f(session.focus)+'</p>'+leituraDaVoz(session)+source(session)+'<p class="callout">Sublinha no texto duas pistas que poderão sustentar a tua resposta. Na projeção, abre a lição quando precisares do texto completo.</p>'+alternatives();
 if(phase===2)return '<h2 class="phase-title">'+e(session.writing.title)+'</h2><p class="writing-target">'+session.writing.minutes+' minutos. Meta da sessão: '+e(session.writing.target)+'.</p><p class="writing-task">'+f(session.writing.prompt)+'</p>'+consultaDeLeitura(session)+planoDeResposta(session.writing)+list(session.writing.instructions)+'<h3>Antes de entregar</h3>'+list(session.writing.criteria)+'<p class="callout">Escreve em papel, nas notas do telemóvel ou noutro suporte à tua escolha. Identifica a sessão para poderes rever a resposta.</p>'+ajudasDeEscrita(session);
 if(phase===3)return paginaDeCorrecao(session);
 return '<h2 class="phase-title">Leva uma melhoria contigo.</h2><p class="writing-task">'+e(session.exit)+'</p>'+checklist()+(!projected?'<details class="ex-anotar"><summary>Guardar notas ou fotografias no meu dossiê</summary>'+notes()+'<h3>Fotografias da resposta</h3><p class="small">Podes juntar até quatro imagens deste exercício, em JPEG, PNG ou WebP, até 8 MiB cada.</p><button type="button" data-action="photos">Adicionar fotografias</button><input type="file" id="photo-input" accept="image/jpeg,image/png,image/webp" multiple hidden><div id="session-photos" class="photos"></div><p><a href="#dossie">Abrir o meu dossiê</a></p></details>':'');}
function alternatives(){if(!session.alternatives||!session.alternatives.length)return '';return '<details class="alternatives"><summary>Outra obra no teu percurso?</summary><p class="small">Escolhe a obra que estudaste. A tarefa mantém a competência, com as adaptações indicadas.</p><ul>'+session.alternatives.map(x=>'<li><b>'+e(x.label)+'</b><p>'+e(x.instruction)+'</p>'+link({label:'Referência e leitura ↗',url:x.url})+'</li>').join('')+'</ul></details>';}
function modoDaSessao() {
 const destino=new URL(location.href);
 if (projected) destino.searchParams.delete('projetar');
 else destino.searchParams.set('projetar','1');
 return destino.href;
}
function renderSession(){
 document.title=session.title+' · Preparação de exame';
 document.body.dataset.fase=phaseKeys[phase];
 if(!projected){try{localStorage.setItem('pt-exame-retomar',session.id+'/'+phaseKeys[phase]);}catch{}}
 const etapas=phaseKeys.map((chave,i)=>{
   if(i!==phase&&(i===0||i===4))return '';
   return '<li><a data-fase="'+chave+'" href="#'+session.id+'/'+chave+'"'+(i===phase?' aria-current="step"':'')+'>'+e(phaseLabel(i))+'</a></li>';
 }).join('');
 const ferramentas='<details class="ex-recursos"><summary>Imprimir e consultar</summary><div class="tool-links"><button type="button" data-action="print">Imprimir enunciado</button><button type="button" data-action="print-correction">Imprimir correção</button>'+(!projected?'<a href="#dossie">O meu dossiê</a>':'')+'<a href="#cobertura">Programa e fontes</a></div></details>';
 const rotulosAnteriores=['','Experimentar o aquecimento',session.video?'Rever o vídeo':'Reler o texto','Voltar à escrita','Voltar à correção'];
 const rotulosSeguintes=[session.video?'Ver o vídeo':'Começar a leitura','Escrever a resposta','Conferir a resposta','Concluir a revisão'];
 const anterior=phase?'<a class="ex-passo-anterior" href="#'+session.id+'/'+phaseKeys[phase-1]+'">'+rotulosAnteriores[phase]+'</a>':'';
 const seguinte=phase<4?'<a class="button primary" href="#'+session.id+'/'+phaseKeys[phase+1]+'">'+rotulosSeguintes[phase]+' <span aria-hidden="true">→</span></a>':'';
 app.innerHTML='<header class="session-heading"><div class="ex-sessao-barra"><p class="eyebrow">'+e(session.group)+' · Exercício '+String(session.order).padStart(2,'0')+' · '+lugarNoExercicio(phase)+'</p>'+
   '<nav aria-label="Opções do exercício"><a href="#sessoes">Mudar de exercício</a><a href="'+e(modoDaSessao())+'" data-modo-sessao data-epi-projection-ready>'+ (projected?'Sair da projeção':'Projetar este passo')+'</a></nav></div><h1>'+e(session.title)+'</h1></header>'+
   '<ol class="phase-nav" aria-label="Passos do exercício">'+etapas+'</ol><div class="session-layout"><section class="phase-content">'+phaseContent()+
   (phase===1?apoioDGE(session.id):'')+(phase===4?continuarDepois(session):'')+
   '<nav class="phase-actions" aria-label="Avançar na sessão">'+seguinte+anterior+'</nav></section><aside class="session-tools" aria-label="Materiais da sessão">'+ferramentas+'</aside></div>';
 bindSession();
 if(phase===4&&!projected)renderPhotos().catch(error);
}
function bindSession(){
 bindQuestionButtons();
 const criterios=app.querySelector('[data-criterios]');
 if (criterios) criterios.addEventListener('click',()=>{
   const painel=app.querySelector('#ex-criterios');
   painel.hidden=!painel.hidden;
   criterios.setAttribute('aria-expanded',String(!painel.hidden));
   criterios.textContent=painel.hidden?'Ver critérios':'Recolher critérios';
 });
 app.querySelector('[data-modo-sessao]').addEventListener('click',async evento=>{
   if(evento.button!==0||evento.ctrlKey||evento.metaKey||evento.shiftKey||evento.altKey)return;
   evento.preventDefault();
   const destino=evento.currentTarget.href;
   try{await flush();location.assign(destino);}catch(err){error(err);}
 });
 app.querySelectorAll('[data-video]').forEach(b=>b.addEventListener('click',()=>{const c=session.video&&session.video.clips[Number(b.dataset.video)];if(!c||!/^[A-Za-z0-9_-]{11}$/.test(c.id)||!Number.isInteger(c.start)||!Number.isInteger(c.end)||c.start<0||c.end<=c.start)return;const f=document.createElement('iframe');f.src='https://www.youtube-nocookie.com/embed/'+c.id+'?start='+c.start+'&end='+c.end+'&rel=0';f.title=c.label+' · '+session.video.author;f.allow='encrypted-media; picture-in-picture; fullscreen';f.allowFullscreen=true;f.referrerPolicy='strict-origin-when-cross-origin';b.parentElement.replaceChildren(f);}));
 app.querySelectorAll('[data-action]').forEach(b=>b.addEventListener('click',()=>act(b.dataset.action).catch(error)));
 app.querySelectorAll('[data-note]').forEach(el=>el.addEventListener('input',()=>{entry[el.dataset.note]=el.value;scheduleSave();}));
 app.querySelectorAll('[data-check]').forEach(el=>el.addEventListener('change',()=>{entry.checklist['c'+el.dataset.check]=el.checked;queueSave();}));const file=document.getElementById('photo-input');if(file)file.addEventListener('change',async()=>{const id=session.id,snapshot=structuredClone(session),token=viewToken,files=Array.from(file.files);try{await flush();const saved=await D.addPhotos(id,files,snapshot);if(token===viewToken){entry=saved;await renderPhotos();}message('Fotografias guardadas com esta sessão.');}catch(err){error(err);}finally{file.value='';}});}
function bindQuestionButtons() {
 app.querySelectorAll('[data-choice]:not(:disabled)').forEach(button=>{
   if(button.dataset.bound) return;
   button.dataset.bound='1';
   button.addEventListener('click',()=>{
     if(!entry || !session || entry.sessionId!==session.id) return;
     const panel=button.closest('[data-question]');
     const q=currentQuestions().find(item=>item.id===panel.dataset.question);
     if(!q) return;
     const saved=entry.answers[q.id];
     const choice=Number(button.dataset.choice);
     if(saved && (!saved.awaitingRetry || saved.choice===choice)) return;
     const correct=choice===q.answer;
     const result={choice,correct};
     if(Array.isArray(q.retryHints)) {
       result.attempts=saved ? [saved.choice,choice] : [choice];
       result.awaitingRetry=!saved && !correct && !!q.retryHints[choice];
     }
     entry.answers[q.id]=result;
     const order=Array.from(panel.querySelectorAll('[data-choice]'), option=>Number(option.dataset.choice));
     panel.outerHTML=question(q,order);
     bindQuestionButtons();
     app.querySelector('[data-question="'+CSS.escape(q.id)+'"] .feedback')?.focus({preventScroll:false});
     queueSave();
   });
 });
}
async function act(action){if(action==='reveal'){
 revealed = !revealed;
 const botao=app.querySelector('[data-action="reveal"]');
 app.querySelector('#correction').hidden=!revealed;
 botao.setAttribute('aria-expanded',String(revealed));
 botao.textContent=revealed?'Recolher proposta de correção':'Mostrar proposta de correção';
}
 else if(action==='another'){await flush();location.href=warmupURL(true);}
 else if(action==='save'){await queueSave();message('Registo guardado neste dispositivo.');}
 else if(action==='photos')document.getElementById('photo-input').click();
 else if(action==='print'||action==='print-correction')printSession(action==='print-correction');}
function printSession(correction){const s=session;document.getElementById('print-sheet').innerHTML='<p class="print-meta">Português · Preparação de exame · Sessão '+s.order+' · 50 minutos</p><h1>'+e(s.title)+'</h1><p>'+f(s.focus)+'</p>'+source(s)+'<h2>'+e(s.writing.title)+'</h2><p>'+f(s.writing.prompt)+'</p><p>Meta da sessão: '+e(s.writing.target)+'.</p>'+(document.querySelector('.plano-resposta[open]')?planoDeResposta(s.writing,true):'')+list(s.writing.instructions)+'<h2>Critérios de revisão</h2>'+list(s.writing.criteria)+(correction?'<h2>Proposta de correção</h2><blockquote>'+f(s.correction.model)+'</blockquote>'+list(s.correction.steps.map(x=>x.label+': '+x.detail)):'<div class="answer-lines" aria-hidden="true"></div>');window.print();}
async function renderPhotos(){const el=document.getElementById('session-photos');if(!el||projected)return;const token=viewToken,id=session.id;const record=await D.getEntry(id);if(token!==viewToken||!entry||entry.sessionId!==id)return;revoke();entry.photos=record?record.photos:[];el.innerHTML=(entry.photos||[]).map(p=>photoCard(p,session.id,true)).join('');el.querySelectorAll('[data-remove-photo]').forEach(b=>b.addEventListener('click',async()=>{try{if(!confirm('Remover esta fotografia do dossiê deste dispositivo?'))return;await D.removePhoto(session.id,b.dataset.removePhoto);await renderPhotos();message('Fotografia removida.');}catch(err){error(err);}}));}
function photoCard(p,id,editable){const u=D.photoURL(p);objectURLs.push(u);return '<figure class="photo"><a href="'+e(u)+'" target="_blank" rel="noopener"><img src="'+e(u)+'" alt="Fotografia da resposta: '+e(p.name)+'" loading="lazy"></a><figcaption>'+e(p.name)+' · '+(p.size/1024/1024).toFixed(1)+' MiB</figcaption>'+(editable?'<button type="button" class="text-button danger" data-remove-photo="'+e(p.id)+'">Remover fotografia</button>':'')+'</figure>';}
function apoioDGE(id) {
 const percurso = window.PTExamePercurso;
 const fonte = percurso.fontes[percurso.sessoes[id]];
 if (!fonte) return '';
 const oficina = percurso.oficinas && percurso.oficinas[id];
 const modulo = /^M([1-9])$/.exec(session.module);
 let caderno = '';
 const regresso = id + '/' + phaseKeys[phase];
 const destinoCaderno = href => {
   const destino = new URL(href, location.href);
   destino.searchParams.set('sessao', regresso);
   if (projected) destino.searchParams.set('projetar', '1');
   return destino.href;
 };
 if (oficina) {
   caderno = '<li><a href="'+e(destinoCaderno(oficina[0]))+'">'+e(oficina[1])+'</a> · exercício comentado no caderno</li>';
 } else if (modulo) {
   caderno = '<li><a href="'+e(destinoCaderno('../m'+modulo[1]+'/estudo/'))+'">Reler o caderno do módulo '+modulo[1]+'</a></li>';
 }
 return '<details class="pe-apoio"><summary>Preciso de reler antes de responder</summary><ul>'+caderno+'<li><a href="https://estudoautonomo.dge.mec.pt/'+e(fonte[1])+'">DGE · '+e(fonte[0])+'</a></li></ul></details>';
}
function abrirGuia(diagnostico){
 document.title=(diagnostico?'Diagnóstico':'Preparação de exame')+' · Exame de Português';
 if (diagnostico) app.innerHTML=window.PTExamePercurso.diagnostico;
 else if (viewToken!==1 || !app.querySelector('#entrada-exame')) app.innerHTML=window.PTExamePercurso.inicio;
 if (!diagnostico) {
   const caderno = new URLSearchParams(location.search).get('caderno');
   app.querySelectorAll('.ex-portas a:not([href^="#"]), .ex-ferramentas a:not([href^="#"])').forEach(ligacao => {
     const destino = new URL(ligacao.href);
     if (projected) destino.searchParams.set('projetar', '1');
     if (/^m[1-9]$/.test(caderno)) destino.searchParams.set('caderno', caderno);
     if (destino.search) ligacao.href = destino.href;
   });
 }
 if (!diagnostico) {
   ativarPesquisaDaEntrada();
    const inicio=app.querySelector('.ex-inicio-pratica');
    const principal=inicio.querySelector('.primary');
   let ultimo='';
    if(!projected){
      try{ultimo=localStorage.getItem('pt-exame-retomar')||'';}catch{}
    }
   const [id,etapa]=ultimo.split('/');
   const anterior=data.sessions.find(item=>item.id===id);
    const passo=phaseKeys.indexOf(etapa);
    if(anterior&&passo>=0){
      inicio.querySelector('h2').textContent=anterior.title;
      inicio.querySelector('[data-ex-resumo]').textContent=lugarNoExercicio(passo)+' · '+phaseLabel(passo,anterior);
      principal.href='#'+id+'/'+etapa;
      principal.textContent=['Retomar o aquecimento',anterior.video?'Continuar a ver o vídeo':'Continuar a leitura','Continuar a escrever','Continuar a correção','Retomar a revisão final'][passo];
   }
    const proiecao=inicio.querySelector('[data-epi-projection-ready]');
    const destino=new URL(principal.href);
    destino.searchParams.set('projetar','1');
    proiecao.href=destino.href;
    proiecao.hidden=projected;
 }
 window.scrollTo({top:0,behavior:'auto'});
 if (viewToken > 1 || location.hash) app.focus({preventScroll:true});
}
function continuarDepois(s){
 const literatura=s.order<=19,gramatica=s.id==='s21'||s.id==='s22'||s.id==='s20';
 const destino=literatura?'grupo-i':gramatica?'grupo-ii':'grupo-iii';
 const texto=literatura?'Interpretar outro texto':gramatica?'Resolver um item de leitura ou gramática':'Escrever a partir de um novo enunciado';
 const seguinte=data.sessions.find(item=>item.order===s.order+1);
 const continuar=seguinte?'<a class="button primary" href="#'+seguinte.id+'/ler">Próximo exercício · '+e(seguinte.title)+'</a>':'<a class="button primary" href="#sessoes/todas">Escolher um exercício para repetir</a>';
 const prova=new URL('provas/2026-2f/'+destino+'/',location.href);
 if(projected)prova.searchParams.set('projetar','1');
 return '<section class="pe-depois"><h3>Continuar a prática</h3>'+continuar+'<details><summary>Aplicar numa prova oficial</summary><p>Escolhe um item, escreve a resposta e depois confere os critérios.</p><a href="'+e(prova.href)+'">'+texto+'</a></details></section>';
}
const gruposEntrada = {'10':'10.º ano','11':'11.º ano','12':'12.º ano',literatura:'Educação literária',todas:''};
function sessoesComTermos(termos) {
 const palavras=normalize(termos.trim()).split(/\s+/).filter(Boolean);
 return data.sessions.filter(s=>{
   const termosDaSessao=normalize([s.title,s.focus,s.module,s.group,...s.tags].join(' '));
   return palavras.every(p=>termosDaSessao.includes(p));
 });
}
function ativarPesquisaDaEntrada() {
 const campo=app.querySelector('#ex-pesquisa');
 const resultados=app.querySelector('#ex-resultados');
 campo.closest('.ex-busca').hidden=false;
 campo.addEventListener('input',()=>{
   const pesquisa=campo.value.trim();
   resultados.hidden=!pesquisa;
   if (!pesquisa) return;
   const sessoes=sessoesComTermos(pesquisa);
   resultados.querySelector('[role="status"]').textContent=sessoes.length===0
     ? 'Sem resultados. Experimenta outro título, nome ou tema.'
     : sessoes.length===1 ? 'Uma sessão encontrada.' : sessoes.length+' sessões encontradas.';
   resultados.querySelector('ul').innerHTML=sessoes.map(s=>'<li><a href="#'+s.id+'/ler">'+e(s.title)+'</a></li>').join('');
 });
}
function catalogue(grupo){
 if (Object.hasOwn(gruposEntrada,grupo)) filters={text:'',group:gruposEntrada[grupo]};
document.title='Sessões de estudo · Exame de Português';app.innerHTML='<header class="pe-indice-intro"><a href="#inicio">Voltar ao percurso</a><h1>Escolher uma sessão</h1><p>Procura uma obra ou uma dificuldade. Em cada sessão, passa da leitura à escrita e revê a tua resposta.</p></header><form class="filters" id="filters"><label>Procurar matéria ou competência<input id="search" type="search" placeholder="Camões, inferência, gramática…" value="'+e(filters.text)+'"></label><label>Escolher um conjunto<select id="group"><option value="">Todos os conjuntos</option>'+['Educação literária','10.º ano','11.º ano','12.º ano','Competências'].map(g=>'<option'+(filters.group===g?' selected':'')+'>'+g+'</option>').join('')+'</select></label></form><p class="small" id="count" role="status"></p><div id="catalogue"></div>';app.querySelector('#filters').addEventListener('submit',ev=>ev.preventDefault());app.querySelector('#search').addEventListener('input',ev=>{filters.text=ev.target.value;cards();});app.querySelector('#group').addEventListener('change',ev=>{filters.group=ev.target.value;cards();});cards();}
function normalize(v){return v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();}
function cards(){
 const sessions=sessoesComTermos(filters.text).filter(s=>!filters.group ||
   (filters.group==='Educação literária' ? s.order<=19 : s.group===filters.group));
 document.getElementById('count').textContent=sessions.length+' de '+data.sessions.length+' sessões';
 const grupos=['10.º ano','11.º ano','12.º ano','Competências'];
 document.getElementById('catalogue').innerHTML=grupos.map((grupo,i)=>{
   const linhas=sessions.filter(s=>s.group===grupo);
   if(!linhas.length)return '';
   const fichas=linhas.map(s=>'<article class="session-card"><span class="number">Exercício '+String(s.order).padStart(2,'0')+'</span>'+
     '<h3><a href="#'+s.id+'/ler">'+e(s.title)+'</a></h3><p>'+f(s.focus)+'</p>'+
     '<p class="card-meta">'+s.writing.minutes+' min de escrita · '+e(s.module)+'</p></article>');
   return '<section class="catalogue-group" data-grupo="'+i+'"><h2>'+grupo+'</h2><div class="session-grid">'+fichas.join('')+'</div></section>';
 }).join('') || '<p class="empty">Não encontrei sessões com essa pesquisa. Experimenta o nome de um autor ou uma competência.</p>';
}
function coverage(){document.title='Programa e fontes · Preparação de exame';app.innerHTML='<article class="coverage"><p class="eyebrow">Mapa de estudo</p><h1>O programa.<br>As ligações.</h1><p>Este percurso trabalha leitura, educação literária, gramática e escrita, recorrendo aos materiais dos nove módulos. Escolhe as obras e os textos que estudaste: as alternativas curriculares não são tarefas obrigatórias adicionais.</p><p class="callout">Referencial de partida: Informação-Prova 639 de 2026 e Aprendizagens Essenciais indicadas pela DGE. A Informação-Prova de 2027 ainda não está disponível. Consulta as orientações da época em que vais realizar o exame. Estas sessões são treino autoral; não reproduzem uma prova nem constituem critérios oficiais de classificação.</p><section><h2>Fontes oficiais e materiais de apoio</h2>'+list(data.sources.map(s=>s.label))+'<div class="source-links">'+data.sources.map(link).join('')+'</div></section><section><h2>Mapa das sessões</h2><table><thead><tr><th>Sessão</th><th>Foco</th><th>Apoio</th></tr></thead><tbody>'+data.sessions.map(s=>'<tr><td><a href="#'+s.id+'/aquecer">'+String(s.order).padStart(2,'0')+' · '+e(s.title)+'</a></td><td>'+f(s.focus)+'</td><td>'+link({label:s.module,url:s.source.url})+'</td></tr>').join('')+'</tbody></table></section><section><h2>Como cabe em 50 minutos?</h2><table class="apoio-tabela" role="table"><thead role="rowgroup"><tr role="row"><th scope="col" role="columnheader">Fase</th><th scope="col" role="columnheader">Tempo</th></tr></thead><tbody role="rowgroup"><tr role="row"><th scope="row" role="rowheader">Aquecer</th><td role="cell" data-label="Tempo">10 min</td></tr><tr role="row"><th scope="row" role="rowheader">Ler e planear</th><td role="cell" data-label="Tempo">8 min</td></tr><tr role="row"><th scope="row" role="rowheader">Escrever</th><td role="cell" data-label="Tempo">10–⁠20 min</td></tr><tr role="row"><th scope="row" role="rowheader">Corrigir</th><td role="cell" data-label="Tempo">7–⁠17 min</td></tr><tr role="row"><th scope="row" role="rowheader">Fechar</th><td role="cell" data-label="Tempo">5 min</td></tr></tbody></table><p>A duração prevista é de 50 minutos. Avança para a fase seguinte quando terminares.</p><p>A escrita extensa pode ser retomada no estudo autónomo. O dossiê permite conservar a primeira versão, a revisão e as indicações do docente.</p></section></article>';}
async function dossier(token){document.title='O meu dossiê · Português';if(projected){app.innerHTML='<h1>O dossiê fica no teu dispositivo.</h1><p>As fotografias e as notas pessoais não aparecem nesta projeção.</p><a href="#inicio">Voltar às sessões →</a>';return;}
 app.innerHTML='<div class="dossier-heading"><p class="eyebrow">O meu percurso</p><h1>Primeira versão.<br>Nova leitura.</h1><p>Guarda enunciados, respostas, correções e fotografias. Exporta uma cópia HTML para estudar fora do site, imprimir ou recuperar o dossiê noutro dispositivo.</p><p class="small">Máximo de 64 MiB de dados. O ficheiro exportado pode ser maior, por incluir as fotografias. Guardar no navegador não substitui a tua cópia exportada.</p><div class="dossier-actions"><button type="button" class="primary" id="export">Exportar dossiê</button><button type="button" id="import">Recuperar dossiê</button><input type="file" id="import-file" accept=".html,text/html" hidden><a class="button" href="#inicio">Escolher uma sessão</a></div></div><div id="entries"><p>A abrir os registos…</p></div>';
 app.querySelector('#export').addEventListener('click',async ev=>{const b=ev.currentTarget;b.disabled=true;try{await flush();const blob=await D.exportHTML();download(blob,'portugues-dossie-'+new Date().toISOString().slice(0,10)+'.html');message('Cópia preparada. Guarda o ficheiro HTML para estudar e recuperar o dossiê.');}catch(err){error(err);}finally{b.disabled=false;}});
 app.querySelector('#import').addEventListener('click',()=>app.querySelector('#import-file').click());app.querySelector('#import-file').addEventListener('change',async ev=>{const file=ev.target.files[0];if(!file)return;try{const n=await D.importHTML(file);message(n+' registo(s) recuperado(s). Os registos mais recentes foram conservados.');await renderEntries(token);}catch(err){error(err);}finally{ev.target.value='';}});await renderEntries(token);}
async function renderEntries(token){const rows=await D.listEntries();if(token!==viewToken)return;revoke();const holder=document.getElementById('entries');if(!holder)return;holder.innerHTML=rows.length?rows.map(r=>'<article class="dossier-entry"><p class="eyebrow">'+e(new Date(r.updatedAt).toLocaleDateString('pt-PT'))+' · '+(r.photos||[]).length+' fotografia(s)</p><h2>'+e(r.title)+'</h2><a href="#'+e(r.sessionId)+'/fechar">Retomar sessão e editar →</a><details class="entry-details"><summary>Enunciado e proposta de correção guardados</summary><p>'+f(r.session.writing&&r.session.writing.prompt)+'</p>'+list(r.session.writing&&r.session.writing.criteria)+'<blockquote class="model">'+f(r.session.correction&&r.session.correction.model)+'</blockquote></details>'+(r.notes?'<h3>Notas</h3><p>'+e(r.notes)+'</p>':'')+(r.revisedText?'<h3>Versão revista</h3><p>'+e(r.revisedText)+'</p>':'')+'<div class="photos">'+(r.photos||[]).map(p=>photoCard(p,r.sessionId,false)).join('')+'</div><button type="button" class="text-button danger" data-delete="'+e(r.sessionId)+'">Eliminar este registo</button></article>').join(''):'<p class="empty">O dossiê começa na primeira sessão que guardares. Podes juntar as fotografias na fase «Fechar».</p>';holder.querySelectorAll('[data-delete]').forEach(b=>b.addEventListener('click',async()=>{if(!confirm('Eliminar este registo e as fotografias deste dispositivo? Exporta uma cópia se quiseres conservá-los.'))return;try{await D.deleteEntry(b.dataset.delete);await renderEntries(token);}catch(err){error(err);}}));}
function download(blob,name){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000);}
async function route() {
 const token=++viewToken;
 try {
   await flush();
   if(token!==viewToken) return;
   delete document.body.dataset.fase;
   revoke(); session=null; entry=null; revealed=false;
   const [page,step]=location.hash.slice(1).split('/');
   if(page==='dossie') { await dossier(token); return; }
   if(page==='cobertura') { coverage(); return; }
   const next=data.sessions.find(s=>s.id===page);
   if(!next) {
     if(page==='sessoes') {
       catalogue(step);
       window.scrollTo({top:0,behavior:'auto'});
       app.focus({preventScroll:true});
     } else abrirGuia(page==='diagnostico');
     return;
   }
   let record;
   try {
     record=projected ? blank(next) : (await D.getEntry(next.id) || blank(next));
   } catch(err) {
     record=blank(next);
     if(token===viewToken) error(err);
   }
   if(token!==viewToken) return;
   session=next; entry=record;
   phase=Math.max(0,phaseKeys.indexOf(step));
   renderSession();
   app.focus({preventScroll:true});
   window.scrollTo({top:0,behavior:'auto'});
 } catch(err) { error(err); }
}
const dataURL=new URL('sessoes.json',asset);dataURL.search=new URL(asset).search;fetch(dataURL).then(r=>{if(!r.ok)throw Error('Não foi possível carregar as sessões. Recarrega a página.');return r.json();}).then(value=>{data=value;if(!Array.isArray(data.sessions)||!data.sessions.length)throw Error('As sessões não estão disponíveis.');window.addEventListener('hashchange',route);window.addEventListener('pagehide',()=>{if(saveTimeout)queueSave();});route();}).catch(err=>{message(err.message,true);});
}());
