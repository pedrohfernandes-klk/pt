/* Preparação formativa; não escreve progresso, classificação ou dados pessoais. */
(function(){'use strict';
 var explored=new Set(),status=document.querySelector('[data-task-status]'),groups=Array.from(document.querySelectorAll('[data-task-question]'));
 groups.forEach(function(group){
  var feedback=group.querySelector('[data-task-feedback]');
  group.querySelectorAll('button[data-response]').forEach(function(button){
   button.addEventListener('click',function(){
    group.querySelectorAll('button[data-response]').forEach(function(other){other.setAttribute('aria-pressed',String(other===button))});
    feedback.textContent=button.getAttribute('data-response');
    feedback.dataset.answer=button.getAttribute('data-correct')==='true'?'supported':'retry';
    feedback.hidden=false;explored.add(group.getAttribute('data-task-question'));
    if(status)status.textContent='Respostas exploradas: '+explored.size+' de '+groups.length+'. Podes rever qualquer escolha.';
   });
  });
 });
})();

/* 04/12/2026 (manual contínuo): quem chega à tarefa por uma ligação do Teams tem, num salto, a matéria da
   unidade no caderno do módulo. Entra na barra «Onde estás», numa linha própria (o leitor em cartões leva a barra
   para o primeiro cartão e lê a unidade em «a:last-of-type», que continua a ser a ligação da unidade). */
(function(){
 var nav=document.querySelector('nav.task-nav');
 if(!nav||typeof nav.querySelector!=='function'||document.querySelector('[data-estudo-tarefa]'))return;
 var unit=nav.querySelector('a[href*="#unidade-pedagogica-"]');
 var m=unit&&unit.getAttribute('href').match(/^(\.\.\/\.\.\/m([1-9])\/)#unidade-pedagogica-(\d)$/);
 if(!m)return;
 var p=document.createElement('p');p.setAttribute('data-estudo-tarefa','');
 p.style.cssText='flex-basis:100%;margin:0;font-size:1rem';
 var a=document.createElement('a');
 a.href=m[1]+'estudo/#u'+m[3];a.textContent='Rever a matéria no caderno \u2192';a.setAttribute('aria-label','Rever a matéria da unidade no caderno do módulo '+m[2]);
 a.style.cssText='display:inline-flex;align-items:center;min-height:44px;font-weight:700';
 p.appendChild(a);nav.appendChild(p);
})();
