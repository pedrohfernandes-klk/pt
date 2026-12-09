(function(){'use strict';
var site=document.documentElement.dataset.site,ORIGIN='https://pedrohfernandes-klk.github.io',script=document.currentScript;
var assetRoot=new URL('./',script.src),siteRoot=new URL('../',script.src),mount=siteRoot.pathname.slice(0,-(site.length+1));
var shell=document.querySelector('.projection-shell'),frame=document.getElementById('lesson-frame'),form=document.getElementById('page-form'),input=document.getElementById('page-url'),qrBox=document.getElementById('page-qr'),pageLink=document.getElementById('student-link'),message=document.getElementById('projection-message'),qrToggle=document.getElementById('qr-toggle'),fullscreen=document.getElementById('fullscreen'),selected=null,loading=false;
var textSizes={small:18,medium:22,large:28},textSize='medium',sizeButtons=Array.prototype.slice.call(document.querySelectorAll('[data-projection-size]'));
try{var storedSize=localStorage.getItem('epi-projection-text-size');if(Object.prototype.hasOwnProperty.call(textSizes,storedSize))textSize=storedSize;}catch(e){/* Keep the in-memory preference if storage is unavailable. */}
function applyTextSize(){sizeButtons.forEach(function(button){button.setAttribute('aria-pressed',String(button.dataset.projectionSize===textSize));});try{var doc=frame.contentDocument;if(!doc)return;doc.documentElement.dataset.projectionSize=textSize;doc.documentElement.style.setProperty('--epi-projection-font-size',textSizes[textSize]+'px');doc.documentElement.style.setProperty('--epi-projection-scale',String(textSizes[textSize]/22));}catch(e){/* Apply the preference when a same-origin page next loads. */}}
sizeButtons.forEach(function(button){button.addEventListener('click',function(){var choice=button.dataset.projectionSize;if(!Object.prototype.hasOwnProperty.call(textSizes,choice))return;textSize=choice;try{localStorage.setItem('epi-projection-text-size',textSize);}catch(e){/* In-memory changes remain immediate. */}applyTextSize();});});
applyTextSize();
function canonical(value){var u=new URL(value,ORIGIN+'/'+site+'/');if(/^\/(pt|lente)$/.test(u.pathname))u.pathname+='/';if(u.origin!==ORIGIN||u.username||u.password||!/^\/(pt|lente)\//.test(u.pathname))throw Error('Escolhe uma página de Português ou do Lente.');if(/\/projetar\/?$/.test(u.pathname))throw Error('Escolhe a página da aula, em vez da vista de projeção.');Array.from(u.searchParams.keys()).forEach(function(k){if(['licao','prova','sessao','leitura','passo','unidade','cartao'].indexOf(k)<0)u.searchParams.delete(k);});if(/^#(?:respostas|professor|docente)(?:$|[-/])/i.test(u.hash))u.hash='';return u;}
function fromFrame(u){if(u.origin!==location.origin)throw Error('A página abriu fora do site.');var path=u.pathname;if(mount!=='/'&&path.indexOf(mount)===0)path=path.slice(mount.length);else if(mount==='/')path=path.slice(1);return canonical('/'+path+u.search+u.hash);}
function localURL(u){var target=new URL(mount+u.pathname.slice(1),location.origin);target.search=u.search;target.searchParams.set('projetar','1');target.hash=u.hash;return target;}
function error(text){message.textContent=text;message.hidden=!text;}
function renderQR(url){qrBox.replaceChildren();try{var q=qrcodegen.QrCode.encodeText(url,qrcodegen.QrCode.Ecc.MEDIUM),border=4,size=q.size+border*2,ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 '+size+' '+size);svg.setAttribute('role','img');svg.setAttribute('aria-label','Código QR para abrir esta página no telemóvel');var title=document.createElementNS(ns,'title');title.textContent='Abrir a página da aula';svg.appendChild(title);var white=document.createElementNS(ns,'rect');white.setAttribute('width',size);white.setAttribute('height',size);white.setAttribute('fill','#fff');svg.appendChild(white);var parts=[];for(var y=0;y<q.size;y++)for(var x=0;x<q.size;x++)if(q.getModule(x,y))parts.push('M'+(x+border)+','+(y+border)+'h1v1h-1z');var path=document.createElementNS(ns,'path');path.setAttribute('d',parts.join(''));path.setAttribute('fill','#000');svg.appendChild(path);qrBox.appendChild(svg);}catch(e){var p=document.createElement('p');p.textContent='Não foi possível gerar o QR. Usa a ligação abaixo.';qrBox.appendChild(p);}}
function notebookSlide(u){
  var match=u.pathname.match(/^\/pt\/(m[1-9])\/estudo\/(aula\/)?$/);
  if(!match)return null;
  var mapa=u.hash.match(/^#mapa-m[1-9]-(u[1-3])-estudo$/);
  var situacao=u.hash.match(/^#m[1-9]-(u[1-3])-situacao$/);
  var pergunta=u.hash.match(/^#m[1-9]-(u[1-3])-pergunta-exame$/);
  var romeiro=match[1]==='m4' && u.hash==='#romeiro-cena-estudo';
  var uid=(u.hash.match(/^#(u[1-3])(?:-|$)/)||[])[1]||(mapa&&mapa[1])||(situacao&&situacao[1])||(pergunta&&pergunta[1])||(romeiro?'u2':'u1');
  var base='/pt/'+match[1]+'/estudo/';
  var modo=u.hash.slice(1).split('-')[1]||'texto';
  var unidade=match[1]+'-'+uid;
  var regressos={texto:unidade+'-situacao',esquema:'mapa-'+unidade+'-estudo',
    focar:uid+'-introducao',comparar:uid+'-dialogo',pergunta:unidade+'-pergunta-exame',
    video:uid+'-videos',oficina:uid+'-oficina-de-leitura'};
  if(unidade==='m4-u2')regressos.romeiro='romeiro-cena-estudo';
  var learner=base+'#'+(regressos[modo]||uid+'-ler');
  if(match[2] && frame.contentDocument && frame.contentDocument.body?.dataset.module===match[1]){
    var pane=frame.contentDocument.getElementById(u.hash.slice(1)||uid+'-texto');
    if(pane && pane.matches('.vista-aula[data-regresso]'))learner=base+'#'+pane.dataset.regresso;
  }
  var fase=mapa||u.hash.endsWith('-quadro-aula')?'-esquema':'-texto';
  if(u.hash.endsWith('-oficina-de-leitura'))fase='-oficina';
  if(u.hash.endsWith('-videos'))fase='-video';
  if(romeiro)fase='-romeiro';
  if(u.hash.endsWith('-dialogo'))fase='-comparar';
  if(u.hash.endsWith('-introducao'))fase='-focar';
  if(u.hash.endsWith('-pergunta-exame'))fase='-pergunta';
  return {inClass:Boolean(match[2]),learner:learner,screen:base+'aula/#'+uid+fase};
}
var ultimaLigacaoQR=null,cartaoObra=null;
function studentPage(u){if(cartaoObra&&cartaoObra.vista===u.href)return cartaoObra.leitura;var book=notebookSlide(u);if(book&&book.inClass)return canonical(book.learner);var learner=new URL(u.href),m=learner.pathname.match(/^\/pt\/(m[1-9])\/painel-(m[1-9]-f\d+)\/?$/);if(m&&m[2].split('-')[0]===m[1])learner.pathname='/pt/'+m[1]+'/licao-'+m[2]+'/';return learner;}
function slideAction(u){var link=document.getElementById('projection-slides'),match=u.pathname.match(/^\/pt\/(m[1-9])\//),target=null,label='Diapositivos';var book=notebookSlide(u);if(book){target=book.inClass?book.learner:book.screen;label=book.inClass?'Caderno de estudo':'Projetar aula';}else if(match){target=/\/diapositivos\/$/.test(u.pathname)?'/pt/'+match[1]+'/':'/pt/'+match[1]+'/diapositivos/';if(/\/diapositivos\/$/.test(u.pathname))label='Percurso do módulo';}else if(u.pathname.indexOf('/pt/')===0){target='/pt/diapositivos/';label='Escolher diapositivos';}else{var module=u.pathname.match(/^\/lente\/cidadania\/(?:ferramentas\/)?m([12])(?:\/|-)/);if(module){target=/diapositivos\/$/.test(u.pathname)?'/lente/cidadania/m'+module[1]+'/':'/lente/cidadania/ferramentas/m'+module[1]+'-aula-01-diapositivos/';if(/diapositivos\/$/.test(u.pathname))label='Percurso do módulo';}}link.hidden=!target;if(target){link.href=localURL(canonical(target)).href;link.textContent=label;link.dataset.page=target;}}
function update(u,title){slideAction(u);selected=u;var learner=studentPage(u);input.value=u.href;pageLink.href=learner.href;pageLink.textContent=learner.hostname+learner.pathname+learner.search+learner.hash;document.getElementById('page-title').textContent=title||'Página da aula';frame.title='Projeção: '+(title||'Página da aula');document.title='Projetar · '+(title||'Aula');document.getElementById('exit-projection').href=u.href;if(ultimaLigacaoQR!==learner.href){ultimaLigacaoQR=learner.href;renderQR(learner.href);}var own=new URL(location.href);own.search='';own.searchParams.set('pagina',u.pathname+u.search+u.hash);history.replaceState(null,'',own);}
function navigate(value){try{var u=canonical(value);error('');loading=true;frame.setAttribute('aria-busy','true');update(u,'A abrir a página…');frame.src=localURL(u).href;}catch(e){error(e.message);}}
function enhance(){try{var win=frame.contentWindow,doc=frame.contentDocument,u=fromFrame(new URL(win.location.href));loading=false;frame.removeAttribute('aria-busy');doc.documentElement.classList.add('epi-projection');applyTextSize();if(!doc.getElementById('epi-projection-frame-style')){var style=doc.createElement('link');style.id='epi-projection-frame-style';style.rel='stylesheet';style.href=new URL('projection-frame.css?v=20261019.4',assetRoot).href;style.addEventListener('load',function(){if(u.hash){var target=doc.getElementById(decodeURIComponent(u.hash.slice(1)));if(target)target.scrollIntoView({block:'start'});}});doc.head.appendChild(style);}update(u,doc.title||'Página da aula');function refreshAfterAction(){win.requestAnimationFrame(function(){if(doc!==frame.contentDocument||frame.getAttribute('aria-busy')==='true')return;try{var current=fromFrame(new URL(win.location.href));if(!selected||current.href!==selected.href)update(current,doc.title);}catch(e){/* Keep the existing error handling for external pages. */}});}['click','keydown','change'].forEach(function(name){doc.addEventListener(name,refreshAfterAction,true);});win.addEventListener('hashchange',function(){try{update(fromFrame(new URL(win.location.href)),doc.title);}catch(e){error(e.message);}});doc.addEventListener('click',function(ev){var a=ev.target.closest&&ev.target.closest('a[href]');if(!a||ev.defaultPrevented||ev.button!==0||ev.ctrlKey||ev.metaKey||ev.shiftKey||ev.altKey||a.hasAttribute('download')||a.target==='_blank')return;var raw=a.getAttribute('href');if(!raw||raw==='#'||/^(?:mailto:|tel:|javascript:)/i.test(raw))return;var next=new URL(a.href);if(next.origin===location.origin){try{var dest=fromFrame(next);if(dest.pathname===selected.pathname&&dest.search===selected.search&&dest.hash){return;}ev.preventDefault();navigate(dest.href);}catch(e){/* Preserve unrelated local controls and links. */}}else if(next.origin===ORIGIN){try{var publicDest=canonical(next.href);ev.preventDefault();navigate(publicDest.href);}catch(e){/* External resources keep their existing destination. */}}},true);}catch(e){loading=false;frame.removeAttribute('aria-busy');error('Não foi possível preparar esta página para projeção. A ligação continua disponível para abrir fora desta vista.');}}
document.getElementById('projection-slides').addEventListener('click',function(ev){ev.preventDefault();navigate(this.dataset.page);});
document.addEventListener('pt:vista-caderno',function(event){
  if(event.detail!==frame.contentDocument)return;
  var current=fromFrame(new URL(frame.contentWindow.location.href));
  if(/^\/pt\/m[1-9]\/estudo\/aula\/$/.test(current.pathname))update(current,frame.contentDocument.title);
});
document.addEventListener('pt:cartao-obra',function(event){
  try{
    var part=event.detail;if(!part||!part.urlLeitura||!part.urlProjecao)return;
    var doc=frame.contentDocument,viewer=fromFrame(new URL(frame.contentWindow.location.href));
    if(!/^\/pt\/obras\/ler\//.test(viewer.pathname))return;
    var reported=new URL(part.urlProjecao,frame.contentWindow.location.href);
    var screen=reported.origin===location.origin?fromFrame(reported):canonical(reported.href);
    var target=new URL(part.urlLeitura,frame.contentWindow.location.href);
    var learner=target.origin===location.origin?fromFrame(target):canonical(target.href);
    if(learner.pathname!==viewer.pathname||screen.pathname!==viewer.pathname)return;
    cartaoObra={vista:screen.href,leitura:learner};update(screen,doc.title);
  }catch(e){/* Keep the current QR when a book does not supply a public passage. */}
});
form.addEventListener('submit',function(ev){ev.preventDefault();navigate(input.value.trim());});frame.addEventListener('load',enhance);
qrToggle.addEventListener('click',function(){var hidden=shell.classList.toggle('qr-hidden');qrToggle.setAttribute('aria-expanded',String(!hidden));qrToggle.textContent=hidden?'Mostrar QR':'Ocultar QR';});
fullscreen.addEventListener('click',function(){var p=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();if(p&&p.catch)p.catch(function(){error('O navegador não permitiu o ecrã inteiro. A projeção continua disponível.');});});document.addEventListener('fullscreenchange',function(){fullscreen.setAttribute('aria-pressed',String(!!document.fullscreenElement));fullscreen.textContent=document.fullscreenElement?'Sair do ecrã inteiro':'Ecrã inteiro';});
if(matchMedia('(max-width:800px)').matches){shell.classList.add('qr-hidden');qrToggle.setAttribute('aria-expanded','false');qrToggle.textContent='Mostrar QR';}
if(!document.documentElement.requestFullscreen)fullscreen.hidden=true;
if(window.ResizeObserver)new ResizeObserver(function(){shell.style.setProperty('--toolbar-height',document.querySelector('.projection-toolbar').getBoundingClientRect().height+'px');}).observe(document.querySelector('.projection-toolbar'));
var wanted=new URL(location.href).searchParams.get('pagina')||'/'+site+'/';navigate(wanted);
/* 23/10/2026: as setas, PageUp, PageDown e R chegam à lição mesmo com o foco na barra da projeção (depois de mudar a letra ou o ecrã inteiro). */
document.addEventListener('keydown',function(ev){if(ev.altKey||ev.ctrlKey||ev.metaKey||!/^(ArrowRight|ArrowLeft|PageDown|PageUp|r|R)$/.test(ev.key))return;var tag=ev.target&&ev.target.tagName;if(tag==='INPUT'||tag==='TEXTAREA'||tag==='SELECT')return;try{var doc=frame.contentDocument;if(!doc||!doc.documentElement.classList.contains('com-casca'))return;ev.preventDefault();doc.dispatchEvent(new KeyboardEvent('keydown',{key:ev.key,bubbles:true}));}catch(e){/* Another origin: the lesson keeps its own keys. */}});
}());
